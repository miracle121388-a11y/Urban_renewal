from __future__ import annotations

import json
from collections import Counter
from typing import Any

from .db import connection, utc_now


REGULATIONS = [
    ("完整社区建设指南（试行）", "社区建设", "以步行可达范围统筹基本公共服务、便民商业和公共活动空间。", "住房和城乡建设部", "完整社区,公共服务,15分钟生活圈"),
    ("城镇老旧小区改造可复制政策机制清单", "老旧小区", "坚持居民参与、因地制宜和基础类改造优先，建立长效管理机制。", "住房和城乡建设部", "老旧小区,居民参与,长效管理"),
    ("建筑与市政工程无障碍通用规范", "无障碍", "公共空间更新应保证连续、可识别且安全的无障碍通行系统。", "GB 55019-2021", "无障碍,坡道,连续通行"),
    ("建筑防火通用规范", "消防安全", "改造不得降低既有消防安全水平，消防车通道与疏散路径应保持畅通。", "GB 55037-2022", "消防,疏散,通道"),
    ("城市居住区规划设计标准", "规划设计", "居住区公共服务设施和公共绿地应与人口规模和步行距离相匹配。", "GB 50180-2018", "居住区,公共服务,绿地"),
    ("城市道路交通工程项目规范", "交通组织", "慢行、机动车与应急交通应协同组织，减少冲突点。", "GB 55011-2021", "慢行,停车,交通"),
    ("既有建筑维护与改造通用规范", "建筑安全", "既有建筑改造前应开展现状调查，并对影响安全的部位进行鉴定。", "GB 55022-2021", "既有建筑,鉴定,维护"),
    ("历史文化名城保护规划标准", "历史保护", "保护历史格局、街巷尺度和有价值的历史环境要素。", "GB/T 50357-2018", "历史文化,风貌,街巷"),
    ("城市绿地规划标准", "生态环境", "通过小微绿地、林荫空间和绿道提升建成区生态服务能力。", "GB/T 51346-2019", "绿地,生态,林荫"),
    ("海绵城市建设评价标准", "生态环境", "更新项目宜采用渗、滞、蓄、净、用、排相结合的雨洪管理措施。", "GB/T 51345-2018", "海绵城市,雨洪,透水"),
    ("城市公共空间设计导则", "公共空间", "公共空间应兼顾全龄使用、日常活动、夜间安全与精细化维护。", "城市更新知识库", "公共空间,全龄,夜间安全"),
    ("适老化社区更新技术要点", "无障碍", "重点完善连续步行、休息座椅、照明、扶手和清晰导视。", "城市更新知识库", "适老化,座椅,照明"),
    ("儿童友好空间建设导则", "公共空间", "儿童活动场地应具备可达、可视、缓冲和自然体验条件。", "城市更新知识库", "儿童友好,游戏,安全"),
    ("社区生活圈规划技术指南", "社区建设", "围绕居民高频需求配置分层级、可步行到达的服务设施。", "自然资源部", "社区生活圈,设施,步行"),
    ("城市停车设施规划导则", "交通组织", "通过共享、错时和微循环组织提高既有停车资源效率。", "城市更新知识库", "停车,共享,微循环"),
    ("绿色建筑评价标准", "低碳更新", "既有建筑更新宜统筹节能、节水、材料循环和健康性能。", "GB/T 50378-2019", "绿色建筑,节能,低碳"),
    ("城市照明建设规划标准", "公共空间", "照明应满足安全、识别和节能要求，并控制眩光与溢出光。", "城市更新知识库", "照明,安全,节能"),
    ("城市综合防灾规划标准", "消防安全", "更新应识别避难、疏散、消防和内涝等复合风险。", "GB/T 51327-2018", "防灾,韧性,避难"),
    ("民用建筑通用规范", "建筑安全", "改造应保障结构、使用、环境与维护等基本性能。", "GB 55031-2022", "建筑安全,使用性能,维护"),
    ("城市更新公众参与工作指引", "社区建设", "建立需求收集、方案共创、反馈公示和实施评价的闭环。", "城市更新知识库", "公众参与,共创,评估"),
]


def init_twin_schema() -> None:
    with connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS blocks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL UNIQUE,
                name TEXT NOT NULL,
                location TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                construction_year INTEGER,
                area REAL,
                population INTEGER,
                historical_value TEXT,
                current_status TEXT,
                created_time TEXT NOT NULL,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS buildings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                block_id INTEGER NOT NULL,
                code TEXT NOT NULL,
                name TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                height REAL NOT NULL,
                age INTEGER NOT NULL,
                structure_type TEXT NOT NULL,
                condition_score INTEGER NOT NULL,
                historical_level TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                photo_url TEXT,
                ai_description TEXT NOT NULL,
                UNIQUE(block_id, code),
                FOREIGN KEY(block_id) REFERENCES blocks(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS urban_issues (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                building_id INTEGER NOT NULL,
                source_issue_id TEXT,
                type TEXT NOT NULL,
                description TEXT NOT NULL,
                severity TEXT NOT NULL,
                confidence REAL NOT NULL,
                evidence TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                FOREIGN KEY(building_id) REFERENCES buildings(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS resident_needs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                block_id INTEGER NOT NULL,
                group_type TEXT NOT NULL,
                need TEXT NOT NULL,
                frequency INTEGER NOT NULL,
                priority INTEGER NOT NULL,
                source TEXT NOT NULL,
                FOREIGN KEY(block_id) REFERENCES blocks(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS regulations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL UNIQUE,
                category TEXT NOT NULL,
                content TEXT NOT NULL,
                source TEXT NOT NULL,
                tags TEXT NOT NULL,
                embedding TEXT,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS renovation_plans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                block_id INTEGER NOT NULL,
                code TEXT NOT NULL,
                name TEXT NOT NULL,
                objective TEXT NOT NULL,
                budget REAL NOT NULL,
                duration TEXT NOT NULL,
                total_score INTEGER NOT NULL,
                resident_score INTEGER NOT NULL,
                economic_score INTEGER NOT NULL,
                culture_score INTEGER NOT NULL,
                feasibility_score INTEGER NOT NULL,
                actions_json TEXT NOT NULL,
                before_label TEXT NOT NULL,
                after_label TEXT NOT NULL,
                UNIQUE(block_id, code),
                FOREIGN KEY(block_id) REFERENCES blocks(id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_buildings_block ON buildings(block_id);
            CREATE INDEX IF NOT EXISTS idx_resident_needs_block ON resident_needs(block_id);
            CREATE INDEX IF NOT EXISTS idx_regulations_category ON regulations(category);
            """
        )
        now = utc_now()
        for item in REGULATIONS:
            conn.execute(
                """
                INSERT INTO regulations (title, category, content, source, tags, embedding, created_at)
                VALUES (?, ?, ?, ?, ?, NULL, ?)
                ON CONFLICT(title) DO UPDATE SET category=excluded.category,
                    content=excluded.content, source=excluded.source, tags=excluded.tags
                """,
                (*item, now),
            )


def ensure_project_twin(project_id: int, analysis: dict[str, Any] | None = None) -> None:
    with connection() as conn:
        project = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if not project or project["status"] != "completed":
            return
        existing = conn.execute("SELECT id FROM blocks WHERE project_id = ?", (project_id,)).fetchone()
        if existing:
            return
        now = utc_now()
        cursor = conn.execute(
            """
            INSERT INTO blocks (project_id, name, location, latitude, longitude,
                construction_year, area, population, historical_value, current_status, created_time)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (project_id, project["name"], project["location"], project["latitude"], project["longitude"],
             1985, 3.2, 1200, "近现代街坊格局", "诊断完成 · 待方案共创", now),
        )
        block_id = int(cursor.lastrowid)
        offsets = [(-3, -2), (-2, 1), (-1, -1), (0, 2), (1, -2), (2, 1), (3, -1), (-2, 3), (1, 3), (3, 3)]
        scores = [65, 72, 58, 81, 69, 76, 62, 84, 71, 67]
        structures = ["砖混", "砖混", "砖木", "框架", "砖混", "框架", "砖木", "框架", "砖混", "砖混"]
        building_ids: list[int] = []
        for index, ((lat_offset, lng_offset), score, structure) in enumerate(zip(offsets, scores, structures), start=1):
            risk = "高" if score < 60 else "中" if score < 72 else "低"
            cursor = conn.execute(
                """
                INSERT INTO buildings (block_id, code, name, latitude, longitude, height, age,
                    structure_type, condition_score, historical_level, risk_level, photo_url, ai_description)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (block_id, f"B-{index:03d}", f"{index}号建筑", project["latitude"] + lat_offset * 0.00013,
                 project["longitude"] + lng_offset * 0.00016, 10 + index % 4 * 3, 34 + index,
                 structure, score, "一般历史环境要素" if index in {3, 7} else "未定级", risk,
                 "/static/demo/nanjing-building.png" if index % 2 else "/static/demo/nanjing-public-space.png",
                 "建筑界面存在局部老化，建议结合现场查勘分级维护。" if score < 72 else "主体使用状态较稳定，可进行节能与公共界面微更新。"),
            )
            building_ids.append(int(cursor.lastrowid))

        if analysis is None:
            rows = conn.execute("SELECT category, data_json FROM analysis_results WHERE project_id = ?", (project_id,)).fetchall()
            analysis = {row["category"]: json.loads(row["data_json"]) for row in rows}
        for index, issue in enumerate((analysis or {}).get("issues") or []):
            conn.execute(
                """
                INSERT INTO urban_issues (building_id, source_issue_id, type, description,
                    severity, confidence, evidence, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (building_ids[index % len(building_ids)], issue.get("id"), issue.get("category", "空间问题"),
                 issue.get("description", "待现场复核"), issue.get("severity", "medium"),
                 min(0.98, max(0.35, float(issue.get("score", 60)) / 100)), issue.get("evidence", "AI分析"), "pending"),
            )

        groups = ["老年居民", "年轻家庭", "儿童照护者", "通勤居民", "沿街商户"]
        needs = ["停车与消防秩序", "适老休憩与无障碍", "环境与照明改善", "儿童活动空间", "历史风貌保护"]
        for index in range(100):
            need = needs[(index * 7 + index // 9) % len(needs)]
            conn.execute(
                "INSERT INTO resident_needs (block_id, group_type, need, frequency, priority, source) VALUES (?, ?, ?, ?, ?, '模拟访谈')",
                (block_id, groups[index % len(groups)], need, 1, 5 - (index % 3)),
            )

        plan_rows = [
            ("A", "安全宜居 · 渐进更新", "提升居民满意度", 1280, "8–12个月", 88, 92, 76, 88, 91,
             ["消防通道与停车微循环", "连续无障碍路径", "适老休憩节点", "外墙风险点修缮"], "通行冲突、设施老化", "安全连续、全龄友好"),
            ("B", "全龄共享 · 活力社区", "激活公共空间", 2450, "14–18个月", 78, 87, 84, 76, 72,
             ["复合型邻里中心", "儿童自然游戏场", "共享停车改造", "雨水花园"], "空间低效、活动不足", "活力共享、蓝绿融合"),
            ("C", "文脉保护 · 风貌复兴", "保护历史文化", 1760, "12–16个月", 82, 83, 79, 95, 79,
             ["建筑界面分类修缮", "社区记忆展示路径", "首层灰空间激活", "店招管线整治"], "界面杂乱、文脉弱化", "风貌协调、记忆可读"),
        ]
        for row in plan_rows:
            code, name, objective, budget, duration, total, resident, economy, culture, feasibility, actions, before, after = row
            conn.execute(
                """
                INSERT INTO renovation_plans (block_id, code, name, objective, budget, duration,
                    total_score, resident_score, economic_score, culture_score, feasibility_score,
                    actions_json, before_label, after_label)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (block_id, code, name, objective, budget, duration, total, resident, economy, culture,
                 feasibility, json.dumps(actions, ensure_ascii=False), before, after),
            )


def twin_payload(project_id: int) -> dict[str, Any]:
    ensure_project_twin(project_id)
    with connection() as conn:
        block = conn.execute("SELECT * FROM blocks WHERE project_id = ?", (project_id,)).fetchone()
        if not block:
            return {"ready": False, "buildings": [], "needs": [], "plans": []}
        buildings = [dict(row) for row in conn.execute("SELECT * FROM buildings WHERE block_id = ? ORDER BY code", (block["id"],)).fetchall()]
        issue_rows = conn.execute(
            """SELECT i.*, b.code AS building_code FROM urban_issues i
               JOIN buildings b ON b.id = i.building_id WHERE b.block_id = ?""",
            (block["id"],),
        ).fetchall()
        need_rows = conn.execute("SELECT need, COUNT(*) count, ROUND(AVG(priority), 1) priority FROM resident_needs WHERE block_id = ? GROUP BY need ORDER BY count DESC", (block["id"],)).fetchall()
        plan_rows = conn.execute("SELECT * FROM renovation_plans WHERE block_id = ? ORDER BY code", (block["id"],)).fetchall()
    issues_by_building: dict[str, list[dict[str, Any]]] = {}
    for row in issue_rows:
        item = dict(row)
        issues_by_building.setdefault(item.pop("building_code"), []).append(item)
    for building in buildings:
        building["issues"] = issues_by_building.get(building["code"], [])
    plans = []
    for row in plan_rows:
        item = dict(row)
        item["actions"] = json.loads(item.pop("actions_json"))
        plans.append(item)
    return {
        "ready": True,
        "block": dict(block),
        "buildings": buildings,
        "issues": [dict(row) for row in issue_rows],
        "needs": [dict(row) for row in need_rows],
        "plans": plans,
        "stats": {"building_count": len(buildings), "issue_count": len(issue_rows), "interview_count": sum(row["count"] for row in need_rows), "archive_completeness": 92},
    }


def knowledge_payload(query: str = "", category: str = "") -> dict[str, Any]:
    clauses: list[str] = []
    params: list[Any] = []
    if query.strip():
        clauses.append("(title LIKE ? OR content LIKE ? OR tags LIKE ?)")
        pattern = f"%{query.strip()}%"
        params.extend([pattern, pattern, pattern])
    if category.strip():
        clauses.append("category = ?")
        params.append(category.strip())
    where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with connection() as conn:
        rows = conn.execute(f"SELECT * FROM regulations {where} ORDER BY category, id", params).fetchall()
        all_categories = [row["category"] for row in conn.execute("SELECT category FROM regulations").fetchall()]
    categories = Counter(all_categories)
    return {
        "items": [dict(row) for row in rows],
        "categories": [{"name": name, "count": count} for name, count in sorted(categories.items())],
        "stats": {"documents": len(REGULATIONS), "categories": len(categories), "indexed": len(REGULATIONS), "last_updated": utc_now()[:10]},
        "retrieval_note": "当前使用可解释的标题、正文与标签检索；生产环境可替换为 pgvector 语义召回。",
    }


def simulate_payload(project_id: int, budget: float, objective: str) -> dict[str, Any]:
    twin = twin_payload(project_id)
    if not twin.get("ready"):
        return {"items": [], "recommended": None}
    objective_bonus = {"提升居民满意度": "resident_score", "激活公共空间": "economic_score", "保护历史文化": "culture_score"}.get(objective, "feasibility_score")
    items = []
    for plan in twin["plans"]:
        feasible = plan["budget"] <= budget
        fit = round(plan[objective_bonus] * 0.65 + plan["feasibility_score"] * 0.2 + min(100, budget / plan["budget"] * 100) * 0.15)
        items.append({**plan, "feasible": feasible, "fit_score": fit if feasible else max(0, fit - 24), "budget_gap": max(0, plan["budget"] - budget)})
    items.sort(key=lambda item: (item["feasible"], item["fit_score"]), reverse=True)
    return {"items": items, "recommended": items[0]["code"] if items else None, "budget": budget, "objective": objective, "assumption": "演示测算基于方案估算投资与四维评分，不替代工程造价咨询。"}
