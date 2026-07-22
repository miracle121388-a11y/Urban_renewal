from __future__ import annotations

from html import escape
from pathlib import Path
from typing import Any
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.cidfonts import UnicodeCIDFont
from reportlab.platypus import (
    PageBreak,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from .config import GENERATED_DIR


def build_markdown_report(project: dict[str, Any], analysis: dict[str, Any]) -> str:
    summary = analysis["summary"]
    metrics = analysis["metrics"]
    issues = analysis["issues"]
    needs = analysis["needs"]
    strategies = analysis["strategies"]
    priorities = analysis["priorities"]
    expert = analysis.get("expert") or {}
    mode_label = "DeepSeek 专家研判" if summary.get("ai_mode") == "deepseek" else "规则预评估"

    lines = [
        f"# {project['name']}城市更新诊断报告",
        "",
        f"> 项目位置：{project['location']}  ",
        f"> 综合评分：{summary['overall_score']}/100（{summary['level']}）  ",
        f"> 分析模式：{mode_label}  ",
        f"> 诊断时间：{_display_time(project.get('analyzed_at') or project.get('created_at', ''))}",
        "",
        "## 一、执行摘要",
        "",
        f"**核心判断：{summary['headline']}**",
        "",
        summary["narrative"],
        "",
        "## 二、街区现状分析",
        "",
        "| 评价维度 | 得分 | 主要判断 |",
        "| --- | ---: | --- |",
    ]
    lines.extend(f"| {item['name']} | {item['score']} | {item['change']} |" for item in metrics)
    if expert:
        lines.extend(["", f"> 研判边界：{expert.get('evidence_boundary', '结论需经现场复核。')}"])
        for note in expert.get("notes", []):
            lines.append(f"> - {note}")
    lines.extend(["", "## 三、主要问题", ""])
    for index, issue in enumerate(issues, 1):
        severity = {"high": "高", "medium": "中", "low": "低"}.get(issue["severity"], issue["severity"])
        lines.extend(
            [
                f"### {index}. {issue['title']}（{severity}优先级）",
                "",
                issue["description"],
                "",
                f"- 证据：{issue['evidence']}",
                f"- 建议：{issue['recommendation']}",
                *( [f"- 引用依据：{'；'.join(issue['citations'])}"] if issue.get("citations") else [] ),
                "",
            ]
        )
    lines.extend(["## 四、居民需求分析", "", f"本次样本覆盖 {needs['sample_size']} 人次，其中深度访谈 {needs['interview_count']} 人。", ""])
    for item in needs["items"]:
        lines.append(f"- **{item['name']}：{item['percentage']}%**（{item['mentions']} 次提及，重点群体：{'、'.join(item['groups'])}）")
    lines.extend(["", f"> “{needs['quote']}”", "", "## 五、更新方案建议", ""])
    for strategy in strategies:
        marker = "（推荐）" if strategy.get("recommended") else ""
        lines.extend(
            [
                f"### 方案 {strategy['id']}：{strategy['name']}{marker}",
                "",
                strategy["description"],
                "",
                f"- 估算投资：{strategy['cost']}",
                f"- 实施周期：{strategy['duration']}",
                f"- 综合评分：{strategy['total']}/100",
                f"- 关键行动：{'；'.join(strategy['actions'])}",
                "",
            ]
        )
    lines.extend(["## 六、实施优先级", ""])
    for phase in priorities:
        lines.extend(
            [
                f"### {phase['phase']} · {phase['title']}（{phase['period']}）",
                "",
                f"- 工作包：{'；'.join(phase['items'])}",
                f"- 参考投资：{phase['budget']}",
                "",
            ]
        )
    lines.extend(
        [
            "---",
            "",
            "本报告由 UrbanTwin 城市更新诊断系统生成。AI 结果用于前期研判，不替代结构安全鉴定、工程勘察、法定规划及造价咨询。",
        ]
    )
    return "\n".join(lines)


def create_pdf_report(project: dict[str, Any], analysis: dict[str, Any], project_id: int) -> Path:
    output_path = GENERATED_DIR / f"urbantwin-report-{project_id}.pdf"
    pdfmetrics.registerFont(UnicodeCIDFont("STSong-Light"))

    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=f"{project['name']}城市更新诊断报告",
        author="UrbanTwin",
    )
    styles = getSampleStyleSheet()
    body = ParagraphStyle("CNBody", parent=styles["BodyText"], fontName="STSong-Light", fontSize=9.5, leading=16, textColor=colors.HexColor("#334155"), spaceAfter=6)
    title = ParagraphStyle("CNTitle", parent=body, fontSize=24, leading=32, alignment=TA_CENTER, textColor=colors.HexColor("#0f172a"), spaceAfter=12)
    subtitle = ParagraphStyle("CNSubtitle", parent=body, fontSize=10, alignment=TA_CENTER, textColor=colors.HexColor("#64748b"), spaceAfter=20)
    h1 = ParagraphStyle("CNH1", parent=body, fontSize=16, leading=22, textColor=colors.HexColor("#0f766e"), spaceBefore=14, spaceAfter=10)
    h2 = ParagraphStyle("CNH2", parent=body, fontSize=11, leading=17, textColor=colors.HexColor("#0f172a"), spaceBefore=8, spaceAfter=4)
    callout = ParagraphStyle("CNCallout", parent=body, fontSize=12, leading=20, leftIndent=10, rightIndent=10, borderColor=colors.HexColor("#99f6e4"), borderWidth=1, borderPadding=10, backColor=colors.HexColor("#f0fdfa"), spaceAfter=12)
    cell = ParagraphStyle("CNCell", parent=body, fontSize=8.5, leading=12, spaceAfter=0)
    header_cell = ParagraphStyle("CNHeaderCell", parent=cell, textColor=colors.white)
    as_cell = lambda value: Paragraph(escape(str(value)), cell)
    as_header = lambda value: Paragraph(escape(str(value)), header_cell)

    story: list[Any] = [
        Spacer(1, 22 * mm),
        Paragraph("URBANTWIN / 城市更新智能诊断", subtitle),
        Paragraph(escape(project["name"]) + "<br/>城市更新诊断报告", title),
        Paragraph(f"项目位置：{escape(project['location'])}<br/>综合评分：{analysis['summary']['overall_score']} / 100<br/>分析模式：{'DeepSeek 专家研判' if analysis['summary'].get('ai_mode') == 'deepseek' else '规则预评估'}<br/>生成时间：{escape(_display_time(project.get('analyzed_at') or project.get('created_at', '')))}", subtitle),
        Spacer(1, 25 * mm),
        Paragraph("本报告结合可提取文本、规则线索与规范知识生成；现场影像仅作证据归档，内容须另行复核。", callout),
        PageBreak(),
        Paragraph("一、执行摘要", h1),
        Paragraph(escape(analysis["summary"]["headline"]), callout),
        Paragraph(escape(analysis["summary"]["narrative"]), body),
        Paragraph("二、街区现状分析", h1),
    ]
    metric_data = [[as_header("评价维度"), as_header("得分"), as_header("主要判断")]] + [[as_cell(m["name"]), as_cell(m["score"]), as_cell(m["change"])] for m in analysis["metrics"]]
    metric_table = Table(metric_data, colWidths=[38 * mm, 24 * mm, 90 * mm], repeatRows=1)
    metric_table.setStyle(_table_style())
    story.append(metric_table)
    story.append(Paragraph("三、主要问题", h1))
    for idx, issue in enumerate(analysis["issues"], 1):
        priority = {"high": "高", "medium": "中", "low": "低"}.get(issue["severity"], issue["severity"])
        story.append(KeepTogether([
            Paragraph(f"{idx}. {escape(issue['title'])} · {priority}优先级", h2),
            Paragraph(escape(issue["description"]), body),
            Paragraph(f"证据：{escape(issue['evidence'])}<br/>行动建议：{escape(issue['recommendation'])}" + (f"<br/>引用依据：{escape('；'.join(issue['citations']))}" if issue.get("citations") else ""), body),
        ]))
    story.append(Paragraph("四、居民需求分析", h1))
    story.append(Paragraph(f"样本覆盖 {analysis['needs']['sample_size']} 人次，深度访谈 {analysis['needs']['interview_count']} 人。", body))
    need_data = [[as_header("核心诉求"), as_header("占比"), as_header("提及次数"), as_header("重点群体")]] + [[as_cell(n["name"]), as_cell(f"{n['percentage']}%"), as_cell(n["mentions"]), as_cell("、".join(n["groups"]))] for n in analysis["needs"]["items"]]
    need_table = Table(need_data, colWidths=[58 * mm, 23 * mm, 28 * mm, 43 * mm], repeatRows=1)
    need_table.setStyle(_table_style())
    story.extend([need_table, Paragraph("五、更新方案建议", h1)])
    for strategy in analysis["strategies"]:
        suffix = " · 推荐方案" if strategy.get("recommended") else ""
        story.extend([
            Paragraph(f"方案 {strategy['id']}：{escape(strategy['name'])}{suffix}", h2),
            Paragraph(escape(strategy["description"]), body),
            Paragraph(f"估算投资：{escape(strategy['cost'])}　实施周期：{escape(strategy['duration'])}　综合评分：{strategy['total']}/100<br/>关键行动：{escape('；'.join(strategy['actions']))}", body),
        ])
    story.append(Paragraph("六、实施优先级", h1))
    phase_data = [[as_header("阶段"), as_header("周期"), as_header("目标"), as_header("工作包"), as_header("参考投资")]] + [[as_cell(p["phase"]), as_cell(p["period"]), as_cell(p["title"]), as_cell("；".join(p["items"])), as_cell(p["budget"])] for p in analysis["priorities"]]
    phase_table = Table(phase_data, colWidths=[14 * mm, 24 * mm, 27 * mm, 66 * mm, 27 * mm], repeatRows=1)
    phase_table.setStyle(_table_style())
    story.append(phase_table)
    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return output_path


def _table_style() -> TableStyle:
    return TableStyle([
        ("FONTNAME", (0, 0), (-1, -1), "STSong-Light"),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("LEADING", (0, 0), (-1, -1), 13),
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f766e")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
        ("TEXTCOLOR", (0, 1), (-1, -1), colors.HexColor("#334155")),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ])


def _footer(canvas: Any, doc: Any) -> None:
    canvas.saveState()
    canvas.setFont("STSong-Light", 8)
    canvas.setFillColor(colors.HexColor("#94a3b8"))
    canvas.setFont("STSong-Light", 6.5)
    canvas.drawCentredString(105 * mm, 14 * mm, "AI 结果仅用于前期研判，不替代专项鉴定、工程勘察、法定规划及造价咨询")
    canvas.setFont("STSong-Light", 8)
    canvas.drawString(18 * mm, 10 * mm, "UrbanTwin · 多模态城市更新诊断系统")
    canvas.drawRightString(192 * mm, 10 * mm, f"第 {doc.page} 页")
    canvas.restoreState()


def _display_time(value: str) -> str:
    try:
        parsed = datetime.fromisoformat(value)
        return parsed.strftime("%Y年%m月%d日 %H:%M")
    except (TypeError, ValueError):
        return value
