from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

from .config import (
    DEEPSEEK_API_KEY,
    DEEPSEEK_BASE_URL,
    DEEPSEEK_MODEL,
    DEEPSEEK_REASONING_EFFORT,
    STATIC_DIR,
    live_ai_enabled,
)
from .db import connection, utc_now
from .demo_data import demo_analysis
from .reporting import build_markdown_report, create_pdf_report


STAGES = [
    ("input", "资料校验", 10),
    ("vision", "影像证据归档", 32),
    ("needs", "需求洞察", 50),
    ("planning", "策略生成", 70),
    ("evaluation", "多维评价", 85),
    ("report", "报告生成", 96),
]


def run_analysis(project_id: int, job_id: int) -> None:
    try:
        _set_progress(project_id, job_id, status="running", progress=2, current_stage="准备分析环境")
        with connection() as conn:
            project_row = conn.execute("SELECT is_demo FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not project_row:
            raise RuntimeError("项目不存在")
        analysis = demo_analysis(project_id) if project_row["is_demo"] else _rules_analysis(project_id)
        for stage_key, stage_name, progress in STAGES:
            _set_progress(project_id, job_id, status="running", progress=progress, current_stage=stage_name)
            _save_partial_pipeline(project_id, analysis["pipeline"], stage_key)
            if stage_key == "needs":
                analysis = _apply_local_interview_signals(project_id, analysis)
            elif stage_key == "planning" and live_ai_enabled() and not project_row["is_demo"]:
                analysis = _apply_deepseek_expert(project_id, analysis)
            time.sleep(0.18)

        now = utc_now()
        if project_row["is_demo"]:
            analysis["summary"]["ai_mode"] = "demo"
        analysis["pipeline"] = [dict(item, status="completed") for item in analysis["pipeline"]]
        with connection() as conn:
            for category, data in analysis.items():
                conn.execute(
                    """
                    INSERT INTO analysis_results (project_id, category, data_json, created_at)
                    VALUES (?, ?, ?, ?)
                    ON CONFLICT(project_id, category)
                    DO UPDATE SET data_json = excluded.data_json, created_at = excluded.created_at
                    """,
                    (project_id, category, json.dumps(data, ensure_ascii=False), now),
                )
            project_row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            if not project_row:
                return
            project = dict(project_row)
            project["analyzed_at"] = now
            markdown = build_markdown_report(project, analysis)
            pdf_path = create_pdf_report(project, analysis, project_id)
            conn.execute(
                """
                INSERT INTO generated_reports (project_id, markdown_content, pdf_path, created_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(project_id)
                DO UPDATE SET markdown_content = excluded.markdown_content,
                              pdf_path = excluded.pdf_path,
                              created_at = excluded.created_at
                """,
                (project_id, markdown, str(pdf_path), now),
            )
            conn.execute(
                """
                UPDATE projects SET status = 'completed', progress = 100,
                    current_stage = '诊断完成', overall_score = ?, analyzed_at = ?
                WHERE id = ?
                """,
                (analysis["summary"]["overall_score"], now, project_id),
            )
            conn.execute(
                """
                UPDATE analysis_jobs SET status = 'completed', progress = 100,
                    current_stage = '诊断完成', ai_mode = ?, completed_at = ?
                WHERE id = ? AND project_id = ?
                """,
                (analysis["summary"]["ai_mode"], now, job_id, project_id),
            )
        from .twin import ensure_project_twin

        ensure_project_twin(project_id, analysis)
    except Exception as exc:
        error = str(exc)[:300]
        _set_progress(project_id, job_id, status="failed", progress=0, current_stage=f"分析失败：{error}", error=error)


def _set_progress(
    project_id: int,
    job_id: int,
    *,
    status: str,
    progress: int,
    current_stage: str,
    error: str | None = None,
) -> None:
    project_status = "analyzing" if status == "running" else status
    now = utc_now()
    with connection() as conn:
        conn.execute(
            "UPDATE projects SET status = ?, progress = ?, current_stage = ? WHERE id = ?",
            (project_status, progress, current_stage, project_id),
        )
        conn.execute(
            """
            UPDATE analysis_jobs SET status = ?, progress = ?, current_stage = ?,
                error = ?, started_at = COALESCE(started_at, ?),
                completed_at = CASE WHEN ? = 'failed' THEN ? ELSE completed_at END
            WHERE id = ? AND project_id = ?
            """,
            (status, progress, current_stage, error, now, status, now, job_id, project_id),
        )


def _save_partial_pipeline(project_id: int, pipeline: list[dict[str, Any]], active_key: str) -> None:
    keys = [item[0] for item in STAGES]
    active_index = keys.index(active_key)
    staged = []
    for index, item in enumerate(pipeline):
        status = "completed" if index < active_index else "running" if index == active_index else "pending"
        staged.append(dict(item, status=status))
    with connection() as conn:
        conn.execute(
            """
            INSERT INTO analysis_results (project_id, category, data_json, created_at)
            VALUES (?, 'pipeline', ?, ?)
            ON CONFLICT(project_id, category)
            DO UPDATE SET data_json = excluded.data_json, created_at = excluded.created_at
            """,
            (project_id, json.dumps(staged, ensure_ascii=False), utc_now()),
        )


def _rules_analysis(project_id: int) -> dict[str, Any]:
    """Build an honest text/metadata pre-assessment without claiming vision AI."""
    analysis = demo_analysis(project_id)
    text = _read_text_uploads(project_id).lower()
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    with connection() as conn:
        project = conn.execute(
            "SELECT latitude, longitude FROM projects WHERE id = ?", (project_id,)
        ).fetchone()
        file_rows = conn.execute(
            "SELECT file_type FROM upload_files WHERE project_id = ?", (project_id,)
        ).fetchall()
    base_lat = float(project["latitude"]) if project else 32.0603
    base_lng = float(project["longitude"]) if project else 118.7969
    image_count = sum(1 for row in file_rows if row["file_type"].startswith("image/"))

    rules = [
        {
            "title": "停车与消防秩序受到居民关注",
            "category": "安全韧性",
            "keywords": ["停车", "车位", "消防", "通道"],
            "severity": "high",
            "recommendation": "开展高峰时段停车普查并现场复核消防通道净宽。",
        },
        {
            "title": "适老休憩与无障碍需求突出",
            "category": "适老无障碍",
            "keywords": ["老人", "座椅", "无障碍", "坡道", "轮椅"],
            "severity": "medium",
            "recommendation": "组织连续无障碍路径踏勘，并与老年居民共同确认休息节点。",
        },
        {
            "title": "照明与环境品质需要现场核查",
            "category": "公共设施",
            "keywords": ["照明", "路灯", "环境", "绿化", "垃圾"],
            "severity": "medium",
            "recommendation": "补充昼夜两次现场踏勘，形成照度和环境问题清单。",
        },
        {
            "title": "儿童活动空间存在明确诉求",
            "category": "公共空间",
            "keywords": ["儿童", "孩子", "游乐", "活动空间"],
            "severity": "low",
            "recommendation": "核查可利用边角地、安全边界和全龄共享的时段安排。",
        },
        {
            "title": "建筑维护问题需要专业查勘",
            "category": "建筑维护",
            "keywords": ["外墙", "墙体", "渗漏", "门窗", "立面"],
            "severity": "medium",
            "recommendation": "由专业人员完成建筑巡查；涉及安全的事项另行开展专项鉴定。",
        },
    ]
    issues: list[dict[str, Any]] = []
    for rule in rules:
        hits = sum(text.count(keyword) for keyword in rule["keywords"])
        if not hits:
            continue
        index = len(issues)
        issues.append(
            {
                "id": f"RULE-{index + 1:03d}",
                "title": rule["title"],
                "category": rule["category"],
                "severity": rule["severity"],
                "score": min(85, 45 + hits * 8),
                "lat": base_lat + (index - 1) * 0.00018,
                "lng": base_lng + ((index % 2) - 0.5) * 0.00028,
                "description": f"上传文本中检测到 {hits} 次相关表述。该结论来自关键词规则，不代表现场视觉识别。",
                "evidence": f"居民文本规则匹配 {hits} 次",
                "recommendation": rule["recommendation"],
            }
        )
    if not issues:
        issues.append(
            {
                "id": "RULE-001",
                "title": "现场影像等待模型或人工复核",
                "category": "证据完整性",
                "severity": "low",
                "score": 35,
                "lat": base_lat,
                "lng": base_lng,
                "description": f"已归档 {image_count} 张现场图片，但规则模式不会推断图片中的物理问题。",
                "evidence": f"现场图片 {image_count} 张 · 可提取文本 0 条",
                "recommendation": "接入独立视觉识别服务，或由规划师通过问题复核功能录入现场结论。",
            }
        )

    need_keywords = {
        "停车与消防秩序": ["停车", "车位", "消防", "通道"],
        "适老休憩与无障碍": ["老人", "座椅", "无障碍", "坡道", "轮椅"],
        "环境与照明改善": ["环境", "照明", "路灯", "绿化", "垃圾"],
        "儿童活动空间": ["儿童", "孩子", "游乐", "活动空间"],
    }
    counts = {
        name: sum(text.count(keyword) for keyword in keywords)
        for name, keywords in need_keywords.items()
    }
    total = sum(counts.values())
    for item in analysis["needs"]["items"]:
        count = counts[item["name"]]
        item["mentions"] = count
        item["percentage"] = round(count / total * 100) if total else 0
    analysis["needs"].update(
        {
            "sample_size": len(lines),
            "interview_count": len(lines),
            "quote": lines[0][:100] if lines else "尚未上传可提取的居民访谈文本。",
            "conflicts": [],
        }
    )
    analysis["issues"] = issues
    analysis["metrics"] = [
        {"key": "building", "name": "建筑健康", "score": 60, "change": "待视觉与现场复核", "tone": "amber"},
        {"key": "space", "name": "公共空间", "score": 60, "change": "待视觉与现场复核", "tone": "amber"},
        {"key": "mobility", "name": "通行安全", "score": 60, "change": "待视觉与现场复核", "tone": "amber"},
        {"key": "ecology", "name": "生态环境", "score": 60, "change": "待视觉与现场复核", "tone": "amber"},
        {"key": "culture", "name": "社区文化", "score": 60, "change": "待补充访谈与档案", "tone": "blue"},
    ]
    analysis["summary"] = {
        "overall_score": 60,
        "level": "待现场复核",
        "headline": "资料预检已完成；图片内容需由独立视觉服务或专业人员复核",
        "narrative": "当前结果只依据文件元数据与可提取文本生成，不对图片中未被模型识别的建筑和空间问题作推断。",
        "confidence": 0.55 if text else 0.35,
        "evidence_count": len(file_rows),
        "ai_mode": "rules",
        "is_preliminary": True,
    }
    analysis["pipeline"][0]["detail"] = f"{len(file_rows)} 份资料通过校验"
    analysis["pipeline"][1]["detail"] = "规则模式不执行图像推断"
    analysis["pipeline"][2]["detail"] = f"提取 {len(lines)} 条文本线索"
    for strategy in analysis["strategies"]:
        strategy["description"] = "预案框架，须在问题点经人工确认后重新校准。" + strategy["description"]
    return analysis


def _apply_local_interview_signals(project_id: int, analysis: dict[str, Any]) -> dict[str, Any]:
    text = _read_text_uploads(project_id).lower()
    if not text:
        return analysis
    keyword_map = {
        "停车与消防秩序": ["停车", "车位", "消防"],
        "适老休憩与无障碍": ["老人", "座椅", "无障碍", "坡道"],
        "环境与照明改善": ["环境", "照明", "路灯", "绿化"],
        "儿童活动空间": ["儿童", "孩子", "活动"],
    }
    for item in analysis["needs"]["items"]:
        hits = sum(text.count(keyword) for keyword in keyword_map[item["name"]])
        if hits:
            item["mentions"] = max(item["mentions"], hits)
    analysis["needs"]["sample_size"] = max(1, len([line for line in text.splitlines() if line.strip()]))
    return analysis


def _apply_deepseek_expert(project_id: int, analysis: dict[str, Any]) -> dict[str, Any]:
    """Use DeepSeek for evidence-grounded expert reasoning, never image inference."""
    try:
        from openai import OpenAI

        text = _read_text_uploads(project_id).strip()
        if not text:
            analysis["summary"]["fallback_reason"] = "DeepSeek 为文本模型；当前项目没有可提取文本，已保留规则预评估。"
            return analysis
        with connection() as conn:
            project = conn.execute("SELECT name, location FROM projects WHERE id = ?", (project_id,)).fetchone()
            file_rows = conn.execute(
                "SELECT file_name, file_type FROM upload_files WHERE project_id = ? ORDER BY id", (project_id,)
            ).fetchall()
            regulation_rows = conn.execute(
                "SELECT title, content, source FROM regulations ORDER BY id LIMIT 10"
            ).fetchall()
        evidence = {
            "project": dict(project) if project else {"name": "城市更新项目", "location": "待确认"},
            "files": [dict(row) for row in file_rows],
            "extractable_text": text[:60000],
            "rule_findings": analysis.get("issues", []),
            "resident_needs": analysis.get("needs", {}),
            "regulations": [dict(row) for row in regulation_rows],
        }
        prompt = (
            "你是一名城市更新规划专家。仅依据下方证据进行研判，不得声称看过图片，不得推断结构安全结论。"
            "规则发现只是待复核线索；规范摘要用于初筛，正式成果需核对现行原文。"
            "请输出 JSON，结构为：headline（一句话）、narrative（120字内）、"
            "issue_advice（数组，每项含 issue_id、impact_scope、priority、recommendation、citation_titles），"
            "expert_notes（3条以内字符串数组）。priority 只能是 high、medium、low。\n"
            f"证据：{json.dumps(evidence, ensure_ascii=False)}"
        )
        client = OpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)
        response = client.chat.completions.create(
            model=DEEPSEEK_MODEL,
            messages=[
                {"role": "system", "content": "你输出可直接解析的中文 JSON，不使用 Markdown，并严格区分证据、推断和建议。"},
                {"role": "user", "content": prompt},
            ],
            response_format={"type": "json_object"},
            max_tokens=2500,
            reasoning_effort=DEEPSEEK_REASONING_EFFORT,
            extra_body={"thinking": {"type": "enabled"}},
        )
        payload = json.loads(response.choices[0].message.content or "{}")
        if payload.get("headline"):
            analysis["summary"]["headline"] = str(payload["headline"])
        if payload.get("narrative"):
            analysis["summary"]["narrative"] = str(payload["narrative"])
        advice_by_id = {
            str(item.get("issue_id")): item
            for item in payload.get("issue_advice", [])
            if isinstance(item, dict) and item.get("issue_id")
        }
        for issue in analysis.get("issues", []):
            advice = advice_by_id.get(str(issue.get("id")))
            if not advice:
                continue
            if advice.get("recommendation"):
                issue["recommendation"] = str(advice["recommendation"])
            issue["impact_scope"] = str(advice.get("impact_scope", "待现场核定"))
            issue["expert_priority"] = advice.get("priority") if advice.get("priority") in {"high", "medium", "low"} else issue.get("severity", "medium")
            issue["citations"] = [str(value) for value in advice.get("citation_titles", [])[:4]]
        analysis["expert"] = {
            "provider": "deepseek",
            "model": DEEPSEEK_MODEL,
            "notes": [str(value) for value in payload.get("expert_notes", [])[:3]],
            "evidence_boundary": "基于可提取文本、规则线索与知识库摘要；未执行图片内容识别。",
        }
        analysis["summary"]["confidence"] = max(float(analysis["summary"].get("confidence", 0.55)), 0.72)
        analysis["summary"]["ai_mode"] = "deepseek"
        analysis["summary"]["is_preliminary"] = True
        analysis["pipeline"][1]["detail"] = "图片归档完成 · DeepSeek 不执行图像识别"
        analysis["pipeline"][3]["detail"] = f"DeepSeek {DEEPSEEK_MODEL} 完成专家研判"
        return analysis
    except Exception as exc:
        analysis["summary"]["ai_mode"] = "rules-fallback"
        analysis["summary"]["fallback_reason"] = f"DeepSeek 调用失败：{str(exc)[:140]}"
        return analysis


def _read_text_uploads(project_id: int) -> str:
    chunks: list[str] = []
    with connection() as conn:
        rows = conn.execute("SELECT storage_path, file_type FROM upload_files WHERE project_id = ?", (project_id,)).fetchall()
    for row in rows:
        path = STATIC_DIR / row["storage_path"]
        if row["file_type"].startswith("text/"):
            if path.exists():
                chunks.append(path.read_text(encoding="utf-8", errors="ignore")[:100_000])
        elif path.suffix.lower() == ".pdf" and path.exists():
            try:
                from pypdf import PdfReader

                pdf_text = "\n".join((page.extract_text() or "") for page in PdfReader(str(path)).pages[:80])
                chunks.append(pdf_text[:200_000])
            except Exception:
                # Scanned PDFs remain valid evidence files and can be handled by
                # a future OCR adapter; a single unreadable PDF must not stop a run.
                continue
    return "\n".join(chunks)
