from __future__ import annotations

import base64
import json
import mimetypes
import time
from pathlib import Path
from typing import Any

from .config import OPENAI_API_KEY, OPENAI_MODEL, STATIC_DIR, live_ai_enabled
from .db import connection, utc_now
from .demo_data import demo_analysis
from .reporting import build_markdown_report, create_pdf_report


STAGES = [
    ("input", "资料校验", 10),
    ("vision", "视觉诊断", 32),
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
            if stage_key == "vision" and live_ai_enabled() and not project_row["is_demo"]:
                analysis = _apply_live_vision(project_id, analysis)
            elif stage_key == "needs":
                analysis = _apply_local_interview_signals(project_id, analysis)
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
                "recommendation": "配置多模态模型后重新分析，或由规划师在问题复核接口中人工录入结论。",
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
        "headline": "资料预检已完成；视觉诊断需配置多模态模型或由专业人员复核",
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


def _apply_live_vision(project_id: int, analysis: dict[str, Any]) -> dict[str, Any]:
    try:
        from openai import OpenAI

        images = _image_payloads(project_id)[:4]
        if not images:
            return analysis
        content: list[dict[str, Any]] = [{
            "type": "text",
            "text": (
                "你是资深城市更新规划师。分析这些街区现场照片，只输出 JSON。"
                "字段：headline(一句核心判断)、narrative(80字内)、building_score、space_score、"
                "mobility_score、ecology_score、issues。issues为最多5项，每项含title、category、"
                "severity(high/medium/low)、score(0-100)、description、evidence、recommendation。"
                "不得推断照片无法支持的结构安全结论。"
            ),
        }]
        content.extend({"type": "image_url", "image_url": {"url": payload}} for payload in images)
        client = OpenAI(api_key=OPENAI_API_KEY)
        response = client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=[
                {"role": "system", "content": "你输出可直接解析的中文 JSON，不使用 Markdown。"},
                {"role": "user", "content": content},
            ],
            response_format={"type": "json_object"},
            temperature=0.2,
        )
        payload = json.loads(response.choices[0].message.content or "{}")
        if payload.get("headline"):
            analysis["summary"]["headline"] = str(payload["headline"])
        if payload.get("narrative"):
            analysis["summary"]["narrative"] = str(payload["narrative"])
        score_keys = ["building_score", "space_score", "mobility_score", "ecology_score"]
        for metric, key in zip(analysis["metrics"][:4], score_keys):
            if isinstance(payload.get(key), (int, float)):
                metric["score"] = max(0, min(100, int(payload[key])))
        if isinstance(payload.get("issues"), list) and payload["issues"]:
            base_lat, base_lng = _project_center(project_id)
            normalized = []
            for index, issue in enumerate(payload["issues"][:5]):
                normalized.append({
                    "id": f"AI-{index + 1:03d}",
                    "title": str(issue.get("title", "现场问题")),
                    "category": str(issue.get("category", "现场诊断")),
                    "severity": issue.get("severity") if issue.get("severity") in {"high", "medium", "low"} else "medium",
                    "score": max(0, min(100, int(issue.get("score", 60)))),
                    "lat": base_lat + (index - 2) * 0.00022,
                    "lng": base_lng + ((index % 2) - 0.5) * 0.00036,
                    "description": str(issue.get("description", "")),
                    "evidence": str(issue.get("evidence", "AI影像识别")),
                    "recommendation": str(issue.get("recommendation", "建议现场复核后纳入更新计划。")),
                })
            analysis["issues"] = normalized
        scores = [metric["score"] for metric in analysis["metrics"]]
        analysis["summary"]["overall_score"] = round(sum(scores) / len(scores))
        analysis["summary"]["level"] = _score_level(analysis["summary"]["overall_score"])
        analysis["summary"]["confidence"] = 0.86
        analysis["summary"]["ai_mode"] = "openai"
        analysis["summary"]["is_preliminary"] = False
        return analysis
    except Exception as exc:
        analysis["summary"]["ai_mode"] = "rules-fallback"
        analysis["summary"]["fallback_reason"] = str(exc)[:160]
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


def _image_payloads(project_id: int) -> list[str]:
    payloads: list[str] = []
    with connection() as conn:
        rows = conn.execute("SELECT storage_path, file_type FROM upload_files WHERE project_id = ? AND file_type LIKE 'image/%'", (project_id,)).fetchall()
    for row in rows:
        path = STATIC_DIR / row["storage_path"]
        if path.exists() and path.stat().st_size <= 15 * 1024 * 1024:
            mime = row["file_type"] or mimetypes.guess_type(path.name)[0] or "image/jpeg"
            payloads.append(f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}")
    return payloads


def _project_center(project_id: int) -> tuple[float, float]:
    with connection() as conn:
        row = conn.execute("SELECT latitude, longitude FROM projects WHERE id = ?", (project_id,)).fetchone()
    return (float(row["latitude"]), float(row["longitude"])) if row else (32.0603, 118.7969)


def _score_level(score: int) -> str:
    if score >= 80:
        return "基础良好"
    if score >= 60:
        return "需重点改善"
    return "亟需系统更新"
