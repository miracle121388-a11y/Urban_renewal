import { Braces, Download, FileCheck2, FileCode2, FileText, LockKeyhole, Printer } from "lucide-react";
import type { Analysis, Project } from "../types";
import { api } from "../lib/api";
import { Badge, Button, Card, SectionHeading } from "./ui";

export function ReportPage({ project, analysis, available }: { project: Project; analysis: Analysis; available: boolean }) {
  const summary = analysis.summary!;
  const issues = analysis.issues!;
  const strategies = analysis.strategies!;
  return (
    <div className="animate-in space-y-6">
      <SectionHeading eyebrow="Deliverables" title="城市更新诊断报告" description="报告已汇总项目背景、现状诊断、居民需求、方案建议与实施优先级。" action={available && <div className="flex flex-wrap gap-2"><a href={api.exportUrl(project.id)}><Button variant="secondary"><Braces size={14} /> JSON</Button></a><a href={api.reportUrl(project.id, "md")}><Button variant="secondary"><FileCode2 size={14} /> Markdown</Button></a><a href={api.reportUrl(project.id, "pdf")}><Button><Download size={14} /> 下载 PDF</Button></a></div>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Status icon={FileCheck2} label="内容完整性" value="6 / 6 章节" note="结构化诊断内容已齐备" />
        <Status icon={LockKeyhole} label="证据可追溯" value={`${summary.evidence_count} 项证据`} note="问题与原始资料建立关联" />
        <Status icon={FileText} label="交付格式" value="PDF + MD" note="支持归档与二次编辑" />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="sticky top-[94px] hidden p-4 xl:block">
          <p className="px-2 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">报告目录</p>
          <ol className="mt-3 space-y-1 text-xs text-slate-600">{["项目介绍与执行摘要", "街区现状分析", "主要问题", "居民需求分析", "更新方案建议", "实施优先级"].map((item, index) => <li key={item}><a href={`#report-${index + 1}`} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50 hover:text-pine-700"><span className="text-[10px] font-bold text-slate-300">0{index + 1}</span>{item}</a></li>)}</ol>
          <div className="mt-4 rounded-xl bg-slate-50 p-3"><p className="text-[10px] leading-5 text-slate-500">报告可用于前期汇报与方案沟通。工程决策前请补充专项检测结论。</p></div>
        </Card>
        <div className="mx-auto w-full max-w-[850px] overflow-hidden rounded-[3px] bg-white shadow-[0_8px_40px_rgba(15,23,42,.09)] ring-1 ring-slate-200">
          <div className="relative flex min-h-[580px] flex-col justify-between overflow-hidden bg-ink p-10 text-white sm:p-16">
            <div className="absolute -right-40 -top-44 h-96 w-96 rounded-full border border-white/10" /><div className="absolute -right-24 -top-28 h-64 w-64 rounded-full border border-pine-400/20" />
            <div><p className="text-[10px] font-bold uppercase tracking-[.26em] text-pine-300">URBANTWIN / URBAN RENEWAL</p><div className="mt-5 h-px w-12 bg-pine-400" /></div>
            <div className="relative">
              <p className="mb-4 text-sm text-white/55">DeepSeek 专家研判与证据辅助成果</p>
              <h1 className="max-w-xl text-3xl font-semibold leading-[1.35] tracking-tight sm:text-4xl">{project.name}<br />城市更新诊断报告</h1>
              <div className="mt-8 grid max-w-lg grid-cols-2 gap-x-8 gap-y-3 border-t border-white/10 pt-6 text-[10px] text-white/55">
                <p>项目位置<br/><span className="mt-1 block text-xs text-white/90">{project.location}</span></p>
                <p>综合评分<br/><span className="mt-1 block text-xs text-white/90">{summary.overall_score} / 100 · {summary.level}</span></p>
                <p>诊断模型<br/><span className="mt-1 block text-xs text-white/90">UrbanTwin Agent v2.0 · {summary.ai_mode === "deepseek" ? "DeepSeek" : "规则模式"}</span></p>
                <p>报告日期<br/><span className="mt-1 block text-xs text-white/90">{formatDate(project.analyzed_at || project.created_at)}</span></p>
              </div>
            </div>
            <p className="text-[9px] tracking-wider text-white/30">城市更新前期研判 · 内部工作成果</p>
          </div>
          <div className="px-8 py-12 sm:px-14">
            <ReportSection id="report-1" index="01" title="项目介绍与执行摘要">
              <div className="rounded-xl border-l-4 border-pine-500 bg-pine-50 p-5"><p className="text-base font-semibold leading-7 text-pine-900">{summary.headline}</p></div><p>{summary.narrative}</p>
            </ReportSection>
            <ReportSection id="report-2" index="02" title="街区现状分析">
              <div className="grid gap-2 sm:grid-cols-5">{analysis.metrics!.map((metric) => <div key={metric.key} className="rounded-xl bg-slate-50 p-3 text-center"><p className="text-xl font-bold text-ink">{metric.score}</p><p className="mt-1 text-[9px] text-slate-500">{metric.name}</p></div>)}</div>
            </ReportSection>
            <ReportSection id="report-3" index="03" title="主要问题">
              <div className="divide-y divide-slate-100 border-y border-slate-100">{issues.map((issue, index) => <div key={issue.id} className="grid gap-3 py-4 sm:grid-cols-[34px_1fr_90px]"><span className="text-xs font-bold text-slate-300">0{index + 1}</span><div><p className="text-xs font-semibold text-slate-800">{issue.title}</p><p className="mt-1 text-[10px] leading-5 text-slate-500">{issue.description}</p></div><Badge tone={issue.severity === "high" ? "red" : issue.severity === "medium" ? "amber" : "green"} className="h-fit justify-center">风险 {issue.score}</Badge></div>)}</div>
            </ReportSection>
            <ReportSection id="report-4" index="04" title="居民需求分析">
              <p>本次分析覆盖 {analysis.needs!.sample_size} 人次有效样本、{analysis.needs!.interview_count} 位深度访谈对象。停车与消防秩序、适老无障碍是最紧迫的共同诉求。</p><blockquote className="my-4 border-l-2 border-slate-300 pl-4 italic text-slate-600">“{analysis.needs!.quote}”</blockquote>
            </ReportSection>
            <ReportSection id="report-5" index="05" title="更新方案建议">
              <div className="space-y-3">{strategies.map((strategy) => <div key={strategy.id} className={`rounded-xl border p-4 ${strategy.recommended ? "border-pine-300 bg-pine-50/50" : "border-slate-200"}`}><div className="flex justify-between"><p className="text-xs font-semibold">方案 {strategy.id} · {strategy.name}</p><strong className="text-pine-700">{strategy.total}</strong></div><p className="mt-2 text-[10px] leading-5 text-slate-500">{strategy.description}</p></div>)}</div>
            </ReportSection>
            <ReportSection id="report-6" index="06" title="实施优先级">
              <div className="grid gap-3 sm:grid-cols-3">{analysis.priorities!.map((item) => <div key={item.phase} className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold text-pine-700">{item.phase} · {item.period}</p><p className="mt-2 text-xs font-semibold">{item.title}</p><p className="mt-2 text-[9px] text-slate-400">{item.budget}</p></div>)}</div>
            </ReportSection>
            <div className="mt-12 border-t border-slate-200 pt-5 text-[9px] leading-5 text-slate-400">免责声明：AI 结果用于城市更新前期研判，不替代结构安全鉴定、工程勘察、法定规划及造价咨询。报告中的坐标、投资估算和技术措施须经现场复核与专业论证。</div>
          </div>
        </div>
      </div>
      {available && <div className="flex justify-center gap-3 pb-5"><a href={api.reportUrl(project.id, "pdf")}><Button size="lg"><Download size={16} /> 下载正式 PDF</Button></a><Button size="lg" variant="secondary" onClick={() => window.print()}><Printer size={16} /> 打印预览</Button></div>}
    </div>
  );
}

function ReportSection({ id, index, title, children }: { id: string; index: string; title: string; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-24 border-b border-slate-100 py-9 first:pt-0"><div className="mb-5 flex items-baseline gap-3"><span className="text-[10px] font-bold text-pine-600">{index}</span><h2 className="text-lg font-semibold tracking-tight">{title}</h2></div><div className="space-y-4 text-xs leading-6 text-slate-600">{children}</div></section>;
}

function Status({ icon: Icon, label, value, note }: { icon: typeof FileText; label: string; value: string; note: string }) {
  return <Card className="flex items-center gap-4 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700"><Icon size={17} /></span><div><p className="text-[10px] text-slate-400">{label}</p><p className="mt-0.5 text-sm font-semibold">{value}</p><p className="mt-0.5 text-[9px] text-slate-400">{note}</p></div></Card>;
}

function formatDate(value: string) {
  try { return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value)); }
  catch { return value; }
}
