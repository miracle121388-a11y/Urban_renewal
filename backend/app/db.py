from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Iterator

from .config import DATABASE_PATH, DEMO_DIR


def utc_now() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


@contextmanager
def connection() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(DATABASE_PATH, timeout=30, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                location TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'draft',
                progress INTEGER NOT NULL DEFAULT 0,
                current_stage TEXT NOT NULL DEFAULT '等待资料',
                overall_score INTEGER,
                is_demo INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                analyzed_at TEXT
            );

            CREATE TABLE IF NOT EXISTS upload_files (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL,
                file_name TEXT NOT NULL,
                file_type TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                storage_path TEXT NOT NULL,
                uploaded_at TEXT NOT NULL,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS analysis_results (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL,
                category TEXT NOT NULL,
                data_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(project_id, category),
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS generated_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL UNIQUE,
                markdown_content TEXT NOT NULL,
                pdf_path TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS analysis_jobs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL,
                status TEXT NOT NULL CHECK(status IN ('queued', 'running', 'completed', 'failed')),
                progress INTEGER NOT NULL DEFAULT 0,
                current_stage TEXT NOT NULL,
                ai_mode TEXT NOT NULL,
                error TEXT,
                created_at TEXT NOT NULL,
                started_at TEXT,
                completed_at TEXT,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_analysis_jobs_project
                ON analysis_jobs(project_id, created_at DESC);

            CREATE TABLE IF NOT EXISTS issue_reviews (
                project_id INTEGER NOT NULL,
                issue_id TEXT NOT NULL,
                status TEXT NOT NULL CHECK(status IN ('pending', 'confirmed', 'rejected')),
                note TEXT NOT NULL DEFAULT '',
                reviewer TEXT NOT NULL DEFAULT '',
                latitude REAL,
                longitude REAL,
                severity TEXT CHECK(severity IS NULL OR severity IN ('high', 'medium', 'low')),
                updated_at TEXT NOT NULL,
                PRIMARY KEY(project_id, issue_id),
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );
            """
        )
        # In-process background work cannot survive a service restart. Mark
        # interrupted jobs explicitly instead of leaving them permanently active.
        interrupted_at = utc_now()
        conn.execute(
            """
            UPDATE analysis_jobs SET status = 'failed', error = '服务重启，任务已中断',
                completed_at = ? WHERE status IN ('queued', 'running')
            """,
            (interrupted_at,),
        )
        conn.execute(
            """
            UPDATE projects SET status = 'failed', progress = 0,
                current_stage = '服务重启导致任务中断，可重新发起分析'
            WHERE status IN ('queued', 'analyzing')
            """
        )
    seed_demo_project()
    ensure_demo_job()
    # The digital-twin store is kept in its own module so it can later be
    # swapped for PostgreSQL/PostGIS without coupling the core project tables.
    from .twin import ensure_project_twin, init_twin_schema

    init_twin_schema()
    with connection() as conn:
        demo = conn.execute("SELECT id FROM projects WHERE is_demo = 1 LIMIT 1").fetchone()
    if demo:
        ensure_project_twin(int(demo["id"]))


def seed_demo_project() -> None:
    from .demo_data import demo_analysis
    from .reporting import build_markdown_report, create_pdf_report

    with connection() as conn:
        existing = conn.execute(
            "SELECT id FROM projects WHERE is_demo = 1 LIMIT 1"
        ).fetchone()
        if existing:
            return

        now = utc_now()
        cursor = conn.execute(
            """
            INSERT INTO projects
                (name, location, latitude, longitude, status, progress,
                 current_stage, overall_score, is_demo, created_at, analyzed_at)
            VALUES (?, ?, ?, ?, 'completed', 100, '诊断完成', 64, 1, ?, ?)
            """,
            ("南京市鼓楼区颐和路示范街区", "江苏省南京市鼓楼区", 32.0664, 118.7728, now, now),
        )
        project_id = int(cursor.lastrowid)
        demo_files = [
            ("nanjing-building.png", "image/png", DEMO_DIR / "nanjing-building.png"),
            ("nanjing-public-space.png", "image/png", DEMO_DIR / "nanjing-public-space.png"),
        ]
        for name, file_type, path in demo_files:
            if path.exists():
                conn.execute(
                    """
                    INSERT INTO upload_files
                        (project_id, file_name, file_type, file_size, storage_path, uploaded_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (project_id, name, file_type, path.stat().st_size, f"demo/{name}", now),
                )
        interview = (
            "老人希望楼下能增加有靠背的休息座椅，晚上路灯也亮一些。\n"
            "年轻家庭希望有安全的儿童活动区域。\n"
            "多位居民反映晚间停车困难，消防通道偶尔被占用。\n"
            "大家希望保留熟悉的街坊尺度，不要大拆大建。"
        )
        interview_path = DEMO_DIR / "resident-interviews.txt"
        if not interview_path.exists():
            interview_path.write_text(interview, encoding="utf-8")
        conn.execute(
            """
            INSERT INTO upload_files
                (project_id, file_name, file_type, file_size, storage_path, uploaded_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (project_id, "居民访谈摘录.txt", "text/plain", len(interview.encode("utf-8")), "demo/resident-interviews.txt", now),
        )

        analysis = demo_analysis(project_id)
        for category, data in analysis.items():
            conn.execute(
                """
                INSERT INTO analysis_results (project_id, category, data_json, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (project_id, category, json.dumps(data, ensure_ascii=False), now),
            )

        project = dict(
            conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        )
        markdown = build_markdown_report(project, analysis)
        pdf_path = create_pdf_report(project, analysis, project_id)
        conn.execute(
            """
            INSERT INTO generated_reports
                (project_id, markdown_content, pdf_path, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (project_id, markdown, str(pdf_path), now),
        )


def row_to_dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
    return dict(row) if row else None


def ensure_demo_job() -> None:
    with connection() as conn:
        project = conn.execute("SELECT id, analyzed_at FROM projects WHERE is_demo = 1 LIMIT 1").fetchone()
        if not project:
            return
        existing = conn.execute(
            "SELECT id FROM analysis_jobs WHERE project_id = ? LIMIT 1", (project["id"],)
        ).fetchone()
        if existing:
            return
        completed_at = project["analyzed_at"] or utc_now()
        conn.execute(
            """
            INSERT INTO analysis_jobs
                (project_id, status, progress, current_stage, ai_mode,
                 created_at, started_at, completed_at)
            VALUES (?, 'completed', 100, '诊断完成', 'demo', ?, ?, ?)
            """,
            (project["id"], completed_at, completed_at, completed_at),
        )
