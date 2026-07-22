from __future__ import annotations

from typing import Any


def demo_analysis(project_id: int | None = None) -> dict[str, Any]:
    return {
        "summary": {
            "overall_score": 64,
            "level": "需重点改善",
            "headline": "空间基础尚可，但适老安全、停车秩序与楼体维护存在叠加短板",
            "narrative": "街区生活氛围稳定、社区认同感较强，建议以小尺度、渐进式更新替代大拆大建，优先消除安全与无障碍问题，再补足全龄公共空间。",
            "confidence": 0.91,
            "evidence_count": 19,
            "ai_mode": "demo",
        },
        "metrics": [
            {"key": "building", "name": "建筑健康", "score": 62, "change": "外立面维护滞后", "tone": "amber"},
            {"key": "space", "name": "公共空间", "score": 58, "change": "活动场地不足", "tone": "orange"},
            {"key": "mobility", "name": "通行安全", "score": 55, "change": "人车混行明显", "tone": "red"},
            {"key": "ecology", "name": "生态环境", "score": 71, "change": "乔木基础较好", "tone": "green"},
            {"key": "culture", "name": "社区文化", "score": 78, "change": "邻里网络稳定", "tone": "blue"},
        ],
        "issues": [
            {
                "id": "ISS-001", "title": "消防通道受停车挤占", "category": "安全韧性",
                "severity": "high", "score": 91, "lat": 32.06672, "lng": 118.77231,
                "description": "主要内部道路净宽局部不足4米，晚间停车后应急通行受限。",
                "evidence": "影像证据 4 处 · 居民提及 11 次", "recommendation": "施划分时停车与消防禁停区，增设物理隔离和夜间巡查。",
            },
            {
                "id": "ISS-002", "title": "主要出入口缺少连续无障碍路径", "category": "适老无障碍",
                "severity": "high", "score": 87, "lat": 32.06612, "lng": 118.77304,
                "description": "台阶、坡道坡度与高差处理不连续，轮椅和助行器通行困难。",
                "evidence": "影像证据 5 处 · 老年群体高频诉求", "recommendation": "按连续路径校核坡度、扶手、缘石坡道和休息节点。",
            },
            {
                "id": "ISS-003", "title": "楼体外立面与附属构件老化", "category": "建筑维护",
                "severity": "medium", "score": 74, "lat": 32.06649, "lng": 118.77342,
                "description": "墙面污染、空调机位和线缆缺乏统一治理，存在局部脱落隐患。",
                "evidence": "影像证据 7 处", "recommendation": "先行完成安全排查，再实施外墙修缮与管线规整。",
            },
            {
                "id": "ISS-004", "title": "全龄活动空间供给不足", "category": "公共空间",
                "severity": "medium", "score": 69, "lat": 32.06591, "lng": 118.77248,
                "description": "现有空地以通行和停车为主，缺少儿童游戏及有遮阴的老人休憩空间。",
                "evidence": "居民提及 17 次 · 空间核查 3 处", "recommendation": "利用边角地布置复合型微花园和可转换活动场地。",
            },
            {
                "id": "ISS-005", "title": "夜间照明存在暗区", "category": "公共设施",
                "severity": "low", "score": 52, "lat": 32.06604, "lng": 118.77195,
                "description": "次要步行支路灯具间距偏大，树冠遮挡进一步降低照度。",
                "evidence": "居民提及 8 次", "recommendation": "补充低位照明并优化灯具朝向，避免对低层住户眩光。",
            },
        ],
        "needs": {
            "sample_size": 36,
            "interview_count": 24,
            "items": [
                {"name": "停车与消防秩序", "percentage": 42, "mentions": 21, "groups": ["全年龄"], "sentiment": "urgent"},
                {"name": "适老休憩与无障碍", "percentage": 31, "mentions": 16, "groups": ["老年居民"], "sentiment": "urgent"},
                {"name": "环境与照明改善", "percentage": 27, "mentions": 14, "groups": ["女性", "老年居民"], "sentiment": "expected"},
                {"name": "儿童活动空间", "percentage": 22, "mentions": 11, "groups": ["年轻家庭"], "sentiment": "expected"},
            ],
            "conflicts": [
                {"title": "停车供给与公共活动空间", "description": "地面停车扩容会进一步压缩稀缺公共空间，需通过错时共享和边界整治释放空间。"},
                {"title": "环境提升与低成本诉求", "description": "居民支持改善，但对长期施工和高额分摊较敏感，宜分期实施。"},
            ],
            "quote": "不是要把这里变得多新，而是希望老人走得稳、孩子有地方玩、消防车进得来。",
        },
        "strategies": [
            {
                "id": "A", "name": "安全适老 · 微更新", "recommended": True,
                "tagline": "以安全底线为先，用最小干预改善日常生活",
                "description": "优先贯通无障碍路径、治理消防通道与补足休憩照明，适合近期启动。",
                "cost": "约 1,280 万元", "duration": "8–12 个月", "level": "中等投入",
                "actions": ["消防通道与停车微循环", "850米连续无障碍路径", "12处适老休憩节点", "外墙风险点修缮"],
                "scores": {"满意度": 92, "经济价值": 76, "文化保护": 88, "实施可行": 91, "成本可控": 86},
                "total": 88,
            },
            {
                "id": "B", "name": "全龄共享 · 活力社区", "recommended": False,
                "tagline": "释放低效空间，补齐儿童与邻里交往场景",
                "description": "结合停车立体化，重构中心活动场地，公共效益高但建设协调量较大。",
                "cost": "约 2,450 万元", "duration": "14–18 个月", "level": "较高投入",
                "actions": ["复合型邻里中心", "儿童自然游戏场", "共享停车改造", "雨水花园与林下空间"],
                "scores": {"满意度": 87, "经济价值": 84, "文化保护": 76, "实施可行": 72, "成本可控": 64},
                "total": 78,
            },
            {
                "id": "C", "name": "文脉保护 · 风貌复兴", "recommended": False,
                "tagline": "延续街坊尺度，形成可感知的社区文化路径",
                "description": "系统整治建筑界面与社区文化节点，形象提升明显，建议与方案A分期组合。",
                "cost": "约 1,760 万元", "duration": "12–16 个月", "level": "中等投入",
                "actions": ["建筑界面分类修缮", "社区记忆展示路径", "首层灰空间激活", "店招与管线一体化整治"],
                "scores": {"满意度": 83, "经济价值": 79, "文化保护": 95, "实施可行": 79, "成本可控": 74},
                "total": 82,
            },
        ],
        "priorities": [
            {"phase": "P0", "period": "0–3个月", "title": "风险清零", "items": ["消防通道清障", "外墙脱落风险排查", "夜间暗区临时补光"], "budget": "80–120万元"},
            {"phase": "P1", "period": "3–12个月", "title": "基础补短板", "items": ["连续无障碍路径", "停车微循环", "适老休憩节点"], "budget": "800–1,200万元"},
            {"phase": "P2", "period": "12–24个月", "title": "品质与活力提升", "items": ["全龄活动场地", "雨水花园", "建筑风貌分区修缮"], "budget": "1,200–2,000万元"},
        ],
        "pipeline": [
            {"key": "input", "name": "资料校验", "status": "completed", "detail": "3类资料 · 19项有效证据"},
            {"key": "vision", "name": "演示问题映射", "status": "completed", "detail": "载入5类预设空间问题"},
            {"key": "needs", "name": "需求洞察", "status": "completed", "detail": "提取4项核心诉求"},
            {"key": "planning", "name": "策略生成", "status": "completed", "detail": "形成3套更新策略"},
            {"key": "evaluation", "name": "多维评价", "status": "completed", "detail": "完成5维综合比选"},
            {"key": "report", "name": "报告生成", "status": "completed", "detail": "PDF 与 Markdown 已就绪"},
        ],
    }
