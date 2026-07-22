from __future__ import annotations

import json
import mimetypes
import re
import shutil
import unicodedata
import uuid
from pathlib import Path
from typing import Any
from urllib.parse import quote

from fastapi import APIRouter, BackgroundTasks, File, HTTPException, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

from .agent import run_analysis
from .config import AI_PROVIDER, DEEPSEEK_MODEL, MAX_UPLOAD_MB, STATIC_DIR, UPLOAD_DIR, active_ai_mode
from .db import connection, row_to_dict, utc_now
from .reporting import build_markdown_report, create_pdf_report

router = APIRouter(prefix="/api")

ALLOWED_SUFFIXES = {
    ".jpg", ".jpeg", ".png", ".webp",
    ".txt", ".md", ".pdf",
}


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    location: str = Field(min_length=2, max_length=120)
    latitude: float = Field(default=32.0603, ge=-90, le=90)
    longitude: float = Field(default=118.7969, ge=-180, le=180)


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    location: str | None = Field(default=None, min_length=2, max_length=120)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class IssueReviewUpdate(BaseModel):
    status: str = Field(pattern="^(pending|confirmed|rejected)$")
    note: str = Field(default="", max_length=1000)
    reviewer: str = Field(default="", max_length=80)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    severity: str | None = Field(default=None, pattern="^(high|medium|low)$")


class SimulationRequest(BaseModel):
    budget: float = Field(default=1800, ge=100, le=100000)
    objective: str = Field(default="提升居民满意度", max_length=40)


@router.get("/health")
def health() -> dict[str, Any]:
    with connection() as conn:
        conn.execute("SELECT 1").fetchone()
    return {
        "status": "ok",
        "service": "UrbanTwin API",
        "ai_mode": active_ai_mode(),
        "configured_provider": AI_PROVIDER,
        "configured_model": DEEPSEEK_MODEL if AI_PROVIDER == "deepseek" else None,
        "vision_analysis": False,
        "database": "ok",
        "max_upload_mb": MAX_UPLOAD_MB,
    }


@router.get("/capabilities")
def capabilities() -> dict[str, Any]:
    return {
        "version": "2.0.0",
        "analysis_mode": active_ai_mode(),
        "provider": AI_PROVIDER,
        "model": DEEPSEEK_MODEL if AI_PROVIDER == "deepseek" else None,
        "supported_inputs": [
            {"kind": "image", "extensions": ["jpg", "jpeg", "png", "webp"], "note": "作为证据归档；DeepSeek 不执行图片内容识别"},
            {"kind": "text", "extensions": ["txt", "md"]},
            {"kind": "pdf", "extensions": ["pdf"], "note": "支持可提取文字的 PDF，扫描件需外接 OCR"},
        ],
        "workflows": ["analysis_jobs", "issue_review", "digital_twin", "knowledge_retrieval", "scenario_simulation", "pdf_report", "markdown_report", "json_export"],
        "limits": {"max_upload_mb": MAX_UPLOAD_MB, "max_files_per_request": 20, "deepseek_text_chars_per_run": 60000, "vision_images_per_run": 0},
        "disclaimer": "DeepSeek 仅基于可提取文本、规则线索和知识库摘要研判；结果用于前期分析，必须经过专业人员复核。",
    }


@router.get("/projects")
def list_projects() -> dict[str, Any]:
    with connection() as conn:
        rows = conn.execute(
            """
            SELECT p.*,
                (SELECT COUNT(*) FROM upload_files u WHERE u.project_id = p.id) AS file_count,
                (SELECT COUNT(*) FROM analysis_results a WHERE a.project_id = p.id) AS result_count
            FROM projects p ORDER BY p.is_demo DESC, p.created_at DESC
            """
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@router.post("/projects", status_code=201)
def create_project(payload: ProjectCreate) -> dict[str, Any]:
    name = payload.name.strip()
    location = payload.location.strip()
    if len(name) < 2 or len(location) < 2:
        raise HTTPException(422, "项目名称和位置至少需要 2 个有效字符")
    now = utc_now()
    with connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO projects
                (name, location, latitude, longitude, status, progress,
                 current_stage, is_demo, created_at)
            VALUES (?, ?, ?, ?, 'draft', 0, '等待上传资料', 0, ?)
            """,
            (name, location, payload.latitude, payload.longitude, now),
        )
        project_id = int(cursor.lastrowid)
    return get_project(project_id)


@router.patch("/projects/{project_id}")
def update_project(project_id: int, payload: ProjectUpdate) -> dict[str, Any]:
    project = _require_mutable_project(project_id)
    if project["status"] in {"queued", "analyzing"}:
        raise HTTPException(409, "分析运行期间不能修改项目信息")
    values = payload.model_dump(exclude_none=True)
    if not values:
        return get_project(project_id)
    values = {key: value.strip() if isinstance(value, str) else value for key, value in values.items()}
    if any(key in values and len(values[key]) < 2 for key in ("name", "location")):
        raise HTTPException(422, "项目名称和位置至少需要 2 个有效字符")
    assignments = ", ".join(f"{key} = ?" for key in values)
    with connection() as conn:
        conn.execute(
            f"UPDATE projects SET {assignments} WHERE id = ?",
            (*values.values(), project_id),
        )
    if project["status"] == "completed":
        _regenerate_report(project_id)
    return get_project(project_id)


@router.get("/demo")
def get_demo() -> dict[str, Any]:
    with connection() as conn:
        row = conn.execute("SELECT id FROM projects WHERE is_demo = 1 LIMIT 1").fetchone()
    if not row:
        raise HTTPException(503, "示例项目尚未初始化")
    return get_project(int(row["id"]))


@router.get("/projects/{project_id}")
def get_project(project_id: int) -> dict[str, Any]:
    with connection() as conn:
        project = row_to_dict(conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone())
        if not project:
            raise HTTPException(404, "项目不存在")
        file_rows = conn.execute("SELECT * FROM upload_files WHERE project_id = ? ORDER BY uploaded_at, id", (project_id,)).fetchall()
        result_rows = conn.execute("SELECT category, data_json FROM analysis_results WHERE project_id = ?", (project_id,)).fetchall()
        report = conn.execute("SELECT id, created_at FROM generated_reports WHERE project_id = ?", (project_id,)).fetchone()
        review_rows = conn.execute("SELECT * FROM issue_reviews WHERE project_id = ?", (project_id,)).fetchall()
        latest_job = conn.execute(
            "SELECT * FROM analysis_jobs WHERE project_id = ? ORDER BY id DESC LIMIT 1", (project_id,)
        ).fetchone()

    files = []
    for row in file_rows:
        item = dict(row)
        item["url"] = f"/static/{quote(item['storage_path'].replace(chr(92), '/'))}"
        item["kind"] = _file_kind(item["file_type"], item["file_name"])
        files.append(item)

    analysis: dict[str, Any] = {}
    for row in result_rows:
        try:
            analysis[row["category"]] = json.loads(row["data_json"])
        except json.JSONDecodeError:
            analysis[row["category"]] = None
    reviews = {row["issue_id"]: dict(row) for row in review_rows}
    if project["is_demo"] and analysis.get("summary"):
        analysis["summary"]["ai_mode"] = "demo"
    for issue in analysis.get("issues") or []:
        review = reviews.get(issue["id"])
        if review:
            issue["review"] = {
                "status": review["status"],
                "note": review["note"],
                "reviewer": review["reviewer"],
                "updated_at": review["updated_at"],
            }
            if review["latitude"] is not None:
                issue["lat"] = review["latitude"]
            if review["longitude"] is not None:
                issue["lng"] = review["longitude"]
            if review["severity"] is not None:
                issue["severity"] = review["severity"]
        else:
            issue["review"] = {"status": "pending", "note": "", "reviewer": "", "updated_at": None}
    return {
        "project": project,
        "files": files,
        "analysis": analysis,
        "report_available": bool(report),
        "ai_mode": analysis.get("summary", {}).get("ai_mode", active_ai_mode()),
        "latest_job": dict(latest_job) if latest_job else None,
    }


@router.get("/projects/{project_id}/twin")
def get_project_twin(project_id: int) -> dict[str, Any]:
    project = _require_project(project_id)
    if project["status"] != "completed":
        raise HTTPException(409, "项目诊断完成后才能生成数字孪生档案")
    from .twin import twin_payload

    return twin_payload(project_id)


@router.get("/knowledge")
def get_knowledge(q: str = "", category: str = "") -> dict[str, Any]:
    from .twin import knowledge_payload

    return knowledge_payload(q, category)


@router.post("/projects/{project_id}/simulations")
def simulate_project(project_id: int, payload: SimulationRequest) -> dict[str, Any]:
    project = _require_project(project_id)
    if project["status"] != "completed":
        raise HTTPException(409, "项目诊断完成后才能进行方案推演")
    from .twin import simulate_payload

    return simulate_payload(project_id, payload.budget, payload.objective.strip() or "综合平衡")


@router.post("/projects/{project_id}/uploads", status_code=201)
async def upload_project_files(project_id: int, files: list[UploadFile] = File(...)) -> dict[str, Any]:
    project = _require_mutable_project(project_id)
    if project["status"] in {"queued", "analyzing"}:
        raise HTTPException(409, "分析运行期间不能修改资料")
    if not files:
        raise HTTPException(400, "请至少选择一个文件")
    if len(files) > 20:
        raise HTTPException(400, "单次最多上传 20 个文件")

    normalized: list[tuple[UploadFile, str]] = []
    for upload in files:
        original_name = _safe_name(upload.filename or "unnamed")
        if Path(original_name).suffix.lower() not in ALLOWED_SUFFIXES:
            raise HTTPException(415, f"不支持的文件类型：{original_name}")
        normalized.append((upload, original_name))

    project_dir = UPLOAD_DIR / str(project_id)
    project_dir.mkdir(parents=True, exist_ok=True)
    max_bytes = MAX_UPLOAD_MB * 1024 * 1024
    staged: list[dict[str, Any]] = []
    created_paths: list[Path] = []
    try:
        for upload, original_name in normalized:
            destination = project_dir / f"{uuid.uuid4().hex[:12]}-{original_name}"
            total = 0
            created_paths.append(destination)
            with destination.open("wb") as target:
                while chunk := await upload.read(1024 * 1024):
                    total += len(chunk)
                    if total > max_bytes:
                        raise HTTPException(413, f"{original_name} 超过 {MAX_UPLOAD_MB}MB 限制")
                    target.write(chunk)
            await upload.close()
            staged.append(
                {
                    "file_name": original_name,
                    "file_type": mimetypes.guess_type(original_name)[0] or upload.content_type or "application/octet-stream",
                    "file_size": total,
                    "storage_path": destination.relative_to(STATIC_DIR).as_posix(),
                }
            )

        now = utc_now()
        saved: list[dict[str, Any]] = []
        with connection() as conn:
            stale_report_path = _invalidate_analysis(conn, project_id)
            for item in staged:
                cursor = conn.execute(
                    """
                    INSERT INTO upload_files
                        (project_id, file_name, file_type, file_size, storage_path, uploaded_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (project_id, item["file_name"], item["file_type"], item["file_size"], item["storage_path"], now),
                )
                saved.append({"id": int(cursor.lastrowid), "file_name": item["file_name"], "file_size": item["file_size"]})
        if stale_report_path:
            Path(stale_report_path).unlink(missing_ok=True)
    except Exception:
        for path in created_paths:
            path.unlink(missing_ok=True)
        for upload, _ in normalized:
            await upload.close()
        raise
    return {"uploaded": saved, "project": get_project(project_id)}


@router.delete("/projects/{project_id}/uploads/{file_id}", status_code=204, response_class=Response)
def delete_upload(project_id: int, file_id: int) -> Response:
    project = _require_mutable_project(project_id)
    if project["status"] in {"queued", "analyzing"}:
        raise HTTPException(409, "分析运行期间不能修改资料")
    with connection() as conn:
        row = conn.execute("SELECT storage_path FROM upload_files WHERE id = ? AND project_id = ?", (file_id, project_id)).fetchone()
        if not row:
            raise HTTPException(404, "文件不存在")
        if row["storage_path"].startswith("uploads/"):
            path = STATIC_DIR / row["storage_path"]
            path.unlink(missing_ok=True)
        conn.execute("DELETE FROM upload_files WHERE id = ? AND project_id = ?", (file_id, project_id))
        stale_report_path = _invalidate_analysis(conn, project_id)
    if stale_report_path:
        Path(stale_report_path).unlink(missing_ok=True)
    return Response(status_code=204)


@router.post("/projects/{project_id}/analyze", status_code=202)
def analyze_project(project_id: int, background_tasks: BackgroundTasks) -> dict[str, Any]:
    project = _require_project(project_id)
    if project["is_demo"]:
        raise HTTPException(400, "示例项目已经包含固定诊断结果")
    with connection() as conn:
        active_job = conn.execute(
            """
            SELECT * FROM analysis_jobs
            WHERE project_id = ? AND status IN ('queued', 'running')
            ORDER BY id DESC LIMIT 1
            """,
            (project_id,),
        ).fetchone()
        if active_job:
            return {"message": "分析任务正在运行", "project_id": project_id, "job": dict(active_job)}
        file_count = conn.execute("SELECT COUNT(*) AS count FROM upload_files WHERE project_id = ?", (project_id,)).fetchone()["count"]
        if file_count == 0:
            raise HTTPException(400, "请先上传至少一份现场资料")
        mode = active_ai_mode()
        now = utc_now()
        cursor = conn.execute(
            """
            INSERT INTO analysis_jobs
                (project_id, status, progress, current_stage, ai_mode, created_at)
            VALUES (?, 'queued', 1, '任务已排队', ?, ?)
            """,
            (project_id, mode, now),
        )
        job_id = int(cursor.lastrowid)
        conn.execute("UPDATE projects SET status = 'queued', progress = 1, current_stage = '任务已排队' WHERE id = ?", (project_id,))
    background_tasks.add_task(run_analysis, project_id, job_id)
    return {
        "message": "诊断任务已启动",
        "project_id": project_id,
        "job": get_job(job_id),
    }


@router.get("/jobs/{job_id}")
def get_job(job_id: int) -> dict[str, Any]:
    with connection() as conn:
        row = conn.execute("SELECT * FROM analysis_jobs WHERE id = ?", (job_id,)).fetchone()
    if not row:
        raise HTTPException(404, "分析任务不存在")
    return dict(row)


@router.get("/projects/{project_id}/jobs")
def list_project_jobs(project_id: int, limit: int = 20) -> dict[str, Any]:
    _require_project(project_id)
    safe_limit = max(1, min(limit, 100))
    with connection() as conn:
        rows = conn.execute(
            "SELECT * FROM analysis_jobs WHERE project_id = ? ORDER BY id DESC LIMIT ?",
            (project_id, safe_limit),
        ).fetchall()
    return {"items": [dict(row) for row in rows]}


@router.get("/projects/{project_id}/issues")
def list_project_issues(project_id: int) -> dict[str, Any]:
    detail = get_project(project_id)
    issues = detail["analysis"].get("issues") or []
    counts = {"pending": 0, "confirmed": 0, "rejected": 0}
    for issue in issues:
        counts[issue["review"]["status"]] += 1
    return {"items": issues, "review_summary": counts}


@router.patch("/projects/{project_id}/issues/{issue_id}")
def review_issue(project_id: int, issue_id: str, payload: IssueReviewUpdate) -> dict[str, Any]:
    project = _require_project(project_id)
    if project["status"] != "completed":
        raise HTTPException(409, "项目诊断完成后才能复核问题")
    _require_issue(project_id, issue_id)
    reviewer = payload.reviewer.strip()
    if payload.status != "pending" and len(reviewer) < 2:
        raise HTTPException(422, "确认或排除问题时必须填写复核人")
    now = utc_now()
    with connection() as conn:
        conn.execute(
            """
            INSERT INTO issue_reviews
                (project_id, issue_id, status, note, reviewer, latitude,
                 longitude, severity, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(project_id, issue_id) DO UPDATE SET
                status = excluded.status,
                note = excluded.note,
                reviewer = excluded.reviewer,
                latitude = excluded.latitude,
                longitude = excluded.longitude,
                severity = excluded.severity,
                updated_at = excluded.updated_at
            """,
            (
                project_id,
                issue_id,
                payload.status,
                payload.note.strip(),
                reviewer,
                payload.latitude,
                payload.longitude,
                payload.severity,
                now,
            ),
        )
    _regenerate_report(project_id)
    return list_project_issues(project_id)


@router.get("/projects/{project_id}/export.json")
def export_project_json(project_id: int) -> JSONResponse:
    payload = get_project(project_id)
    encoded = quote(f"{payload['project']['name']}-结构化诊断数据.json")
    return JSONResponse(
        content=payload,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{encoded}"},
    )


@router.get("/projects/{project_id}/report.md")
def download_markdown(project_id: int) -> PlainTextResponse:
    with connection() as conn:
        project = conn.execute("SELECT name FROM projects WHERE id = ?", (project_id,)).fetchone()
        report = conn.execute("SELECT markdown_content FROM generated_reports WHERE project_id = ?", (project_id,)).fetchone()
    if not project or not report:
        raise HTTPException(404, "报告尚未生成")
    encoded = quote(f"{project['name']}-诊断报告.md")
    return PlainTextResponse(
        report["markdown_content"],
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{encoded}"},
    )


@router.get("/projects/{project_id}/report.pdf")
def download_pdf(project_id: int) -> FileResponse:
    with connection() as conn:
        project = conn.execute("SELECT name FROM projects WHERE id = ?", (project_id,)).fetchone()
        report = conn.execute("SELECT pdf_path FROM generated_reports WHERE project_id = ?", (project_id,)).fetchone()
    if not project or not report or not report["pdf_path"] or not Path(report["pdf_path"]).exists():
        raise HTTPException(404, "PDF 报告尚未生成")
    return FileResponse(
        report["pdf_path"],
        media_type="application/pdf",
        filename=f"{project['name']}-诊断报告.pdf",
    )


@router.delete("/projects/{project_id}", status_code=204, response_class=Response)
def delete_project(project_id: int) -> Response:
    project = _require_project(project_id)
    if project["is_demo"]:
        raise HTTPException(400, "内置示例项目不可删除")
    if project["status"] in {"queued", "analyzing"}:
        raise HTTPException(409, "分析运行期间不能删除项目")
    project_dir = UPLOAD_DIR / str(project_id)
    with connection() as conn:
        report = conn.execute("SELECT pdf_path FROM generated_reports WHERE project_id = ?", (project_id,)).fetchone()
        conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    if project_dir.exists():
        shutil.rmtree(project_dir)
    if report and report["pdf_path"]:
        Path(report["pdf_path"]).unlink(missing_ok=True)
    return Response(status_code=204)


def _require_project(project_id: int) -> dict[str, Any]:
    with connection() as conn:
        project = row_to_dict(conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone())
    if not project:
        raise HTTPException(404, "项目不存在")
    return project


def _require_mutable_project(project_id: int) -> dict[str, Any]:
    project = _require_project(project_id)
    if project["is_demo"]:
        raise HTTPException(400, "内置示例项目不可修改")
    return project


def _invalidate_analysis(conn: Any, project_id: int) -> str | None:
    report = conn.execute(
        "SELECT pdf_path FROM generated_reports WHERE project_id = ?", (project_id,)
    ).fetchone()
    conn.execute("DELETE FROM issue_reviews WHERE project_id = ?", (project_id,))
    conn.execute("DELETE FROM analysis_results WHERE project_id = ?", (project_id,))
    conn.execute("DELETE FROM generated_reports WHERE project_id = ?", (project_id,))
    conn.execute(
        """
        UPDATE projects SET status = 'ready', progress = 0, overall_score = NULL,
            current_stage = '资料已变更，请重新分析', analyzed_at = NULL
        WHERE id = ?
        """,
        (project_id,),
    )
    return report["pdf_path"] if report and report["pdf_path"] else None


def _require_issue(project_id: int, issue_id: str) -> None:
    with connection() as conn:
        row = conn.execute(
            "SELECT data_json FROM analysis_results WHERE project_id = ? AND category = 'issues'",
            (project_id,),
        ).fetchone()
    if not row:
        raise HTTPException(404, "项目尚无问题清单")
    try:
        issues = json.loads(row["data_json"])
    except json.JSONDecodeError as exc:
        raise HTTPException(500, "问题清单数据损坏") from exc
    if not any(item.get("id") == issue_id for item in issues):
        raise HTTPException(404, "问题点不存在")


def _regenerate_report(project_id: int) -> None:
    detail = get_project(project_id)
    analysis = detail["analysis"]
    analysis["issues"] = [
        issue
        for issue in analysis.get("issues") or []
        if issue.get("review", {}).get("status") != "rejected"
    ]
    now = utc_now()
    markdown = build_markdown_report(detail["project"], analysis)
    pdf_path = create_pdf_report(detail["project"], analysis, project_id)
    with connection() as conn:
        conn.execute(
            """
            INSERT INTO generated_reports (project_id, markdown_content, pdf_path, created_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(project_id) DO UPDATE SET
                markdown_content = excluded.markdown_content,
                pdf_path = excluded.pdf_path,
                created_at = excluded.created_at
            """,
            (project_id, markdown, str(pdf_path), now),
        )


def _safe_name(name: str) -> str:
    normalized = unicodedata.normalize("NFKC", Path(name).name)
    suffix = re.sub(r"[^a-zA-Z0-9.]", "", Path(normalized).suffix.lower())[:12]
    stem = re.sub(r"[^\w\-\u4e00-\u9fff]+", "-", Path(normalized).stem, flags=re.UNICODE).strip("-_")
    # Some multipart clients cannot preserve non-ASCII filenames. Keep the
    # validated extension even if the original Chinese stem becomes empty.
    return f"{(stem[:86] or 'upload')}{suffix}"


def _file_kind(content_type: str, file_name: str) -> str:
    if content_type.startswith("image/"):
        return "image"
    if file_name.lower().endswith(".pdf"):
        return "pdf"
    return "text"
