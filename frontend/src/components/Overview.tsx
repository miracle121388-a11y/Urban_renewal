import {
  ArrowRight,
  Bot,
  Building2,
  Check,
  CircleDot,
  Clock3,
  FileSearch,
  Footprints,
  Landmark,
  Leaf,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { Analysis, Project, UploadFileItem, ViewKey } from "../types";
import { cn } from "../lib/cn";
import { Badge, Button, Card, SectionHeading } from "./ui";
import { EvidenceGallery } from "./Evidence";
import { IssueMap } from "./Diagnosis";
import { NeedsPanel } from "./Needs";
import { StrategyCards } from "./Strategies";

const metricIcons = { building: Building2, space: Landmark, mobility: Footprints, ecology: Leaf, culture: Users };
const toneStyles: Record<string, string> = { amber: "bg-amber-50 text-amber-700", orange: "bg-orange-50 text-orange-700", red: "bg-red-50 text-red-700", green: "bg-emerald-50 text-emerald-700", blue: "bg-blue-50 text-blue-700" };

export function Overview({ project, files, analysis, onView }: { project: Project; files: UploadFileItem[]; analysis: Analysis; onView: (view: ViewKey) => void }) {
  const summary = analysis.summary!;
  const metrics = analysis.metrics!;
  const issues = analysis.issues!;
  const pipeline = analysis.pipeline!;
  const date = formatDate(project.analyzed_at || project.created_at);
  const resultLabel = summary.ai_mode === "deepseek" ? "DeepSeek 专家研判完成" : summary.ai_mode === "demo" ? "完整示例已载入" : summary.ai_mode === "rules-fallback" ? "AI 调用失败 · 已安全回退" : "规则预评估完成";

  return (
    <div className="animate-in space-y-7">
      <section className="relative overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-soft sm:p-7">
        <div className="absolute -right-24 -top-28 h-72 w-72 rounded-full border border-white/[.06]" /><div className="absolute -right-10 -top-12 h-44 w-44 rounded-full border border-pine-400/10" />
        <div className="relative grid items-center gap-7 lg:grid-cols-[1fr_190px]">
          <div>
            <div className="flex flex-wrap items-center gap-2"><Badge tone={summary.ai_mode === "deepseek" || summary.ai_mode === "demo" ? "green" : "amber"}><Sparkles size={11} className="mr-1" /> {resultLabel}</Badge><span className="text-[10px] text-white/40">{date} · {summary.evidence_count} 项有效证据</span></div>
            <h2 className="mt-5 max-w-3xl text-2xl font-semibold leading-9 tracking-tight sm:text-[28px]">{summary.headline}</h2>
            <p className="mt-3 max-w-3xl text-xs leading-6 text-white/55">{summary.narrative}</p>
            <div className="mt-6 flex flex-wrap gap-3"><Button className="bg-white text-ink hover:bg-pine-50" onClick={() => onView("strategies")}>查看推荐方案 <ArrowRight size={14} /></Button><Button className="border-white/15 bg-white/5 text-white hover:bg-white/10" variant="secondary" onClick={() => onView("report")}>打开诊断报告</Button></div>
          </div>
          <div className="mx-auto">
            <ScoreRing score={summary.overall_score} />
            <p className="mt-2 text-center text-[10px] text-white/40">街区综合健康度 · {summary.level}</p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold text-slate-700">五维现状评估</p><p className="text-[10px] text-slate-400">满分 100 · 分数越高基础越好</p></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {metrics.map((metric) => {
            const Icon = metricIcons[metric.key as keyof typeof metricIcons] || CircleDot;
            return <Card key={metric.key} className="group p-4 transition hover:-translate-y-0.5 hover:shadow-lift"><div className="flex items-center justify-between"><span className={cn("grid h-8 w-8 place-items-center rounded-lg", toneStyles[metric.tone])}><Icon size={15} /></span><span className="text-xl font-semibold tracking-tight text-ink">{metric.score}</span></div><p className="mt-4 text-xs font-semibold text-slate-700">{metric.name}</p><p className="mt-1 truncate text-[9px] text-slate-400">{metric.change}</p><div className="mt-3 h-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-500 transition-all group-hover:bg-pine-600" style={{ width: `${metric.score}%` }} /></div></Card>;
          })}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between"><div><p className="text-sm font-semibold">现场影像证据</p><p className="mt-1 text-[10px] text-slate-400">影像已归档并关联项目；内容识别需人工或独立视觉服务复核</p></div><button onClick={() => onView("evidence")} className="text-[10px] font-semibold text-pine-700 hover:text-pine-900">查看证据库 →</button></div>
          <EvidenceGallery files={files} compact />
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between"><div><p className="text-sm font-semibold">Agent 诊断流水线</p><p className="mt-1 text-[10px] text-slate-400">六个专业节点自动协同</p></div><span className="grid h-9 w-9 place-items-center rounded-xl bg-pine-50 text-pine-700"><Bot size={17} /></span></div>
          <div className="mt-5">{pipeline.map((stage, index) => <div key={stage.key} className="relative flex gap-3 pb-4 last:pb-0">{index < pipeline.length - 1 && <span className="absolute left-[13px] top-7 h-full w-px bg-pine-100" />}<span className="relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-pine-700 text-white ring-4 ring-white"><Check size={12} strokeWidth={2.5} /></span><div className="min-w-0 flex-1 pt-0.5"><div className="flex justify-between gap-3"><p className="text-[11px] font-semibold text-slate-700">{stage.name}</p><span className="truncate text-[9px] text-slate-400">{stage.detail}</span></div></div></div>)}</div>
          <div className="mt-5 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-[10px] text-slate-500"><ShieldCheck size={14} className="text-pine-600" />置信度 {(summary.confidence * 100).toFixed(0)}% · 关键判断建议现场复核</div>
        </Card>
      </div>

      <section>
        <SectionHeading eyebrow="Issue atlas" title="关键问题空间分布" description={`共识别 ${issues.length} 个重点问题，其中 ${issues.filter((issue) => issue.severity === "high").length} 个需优先处置。`} action={<Button variant="ghost" size="sm" onClick={() => onView("diagnosis")}>进入空间诊断 <ArrowRight size={13} /></Button>} />
        <IssueMap project={project} issues={issues} compact />
      </section>

      <section className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <div><SectionHeading eyebrow="Resident voice" title="居民诉求洞察" description={`${analysis.needs!.sample_size} 人次样本 · ${analysis.needs!.items.length} 项核心诉求`} /><NeedsPanel needs={analysis.needs!} compact /></div>
        <div><SectionHeading eyebrow="Planning scenarios" title="更新策略建议" description="综合问题紧迫度、居民满意度和实施可行性形成。" action={<Button variant="ghost" size="sm" onClick={() => onView("strategies")}>完整比选 <ArrowRight size={13} /></Button>} /><StrategyCards strategies={analysis.strategies!} compact /></div>
      </section>

      <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex items-start gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-pine-50 text-pine-700"><FileSearch size={19} /></span><div><p className="text-sm font-semibold">《{project.name}城市更新诊断报告》已生成</p><p className="mt-1 text-[10px] leading-5 text-slate-400">包含六大章节、问题清单、方案比选及分期投资建议，支持 PDF 与 Markdown。</p></div></div>
        <Button onClick={() => onView("report")}>查看报告 <ArrowRight size={14} /></Button>
      </section>
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  return <div className="relative h-36 w-36"><svg viewBox="0 0 140 140" className="h-full w-full -rotate-90"><circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="9" /><circle cx="70" cy="70" r={radius} fill="none" stroke="#6ee7b7" strokeWidth="9" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - score / 100)} /></svg><div className="absolute inset-0 grid place-items-center text-center"><div><span className="text-4xl font-semibold tracking-tight">{score}</span><span className="ml-1 text-xs text-white/40">/100</span><p className="mt-1 text-[9px] uppercase tracking-wider text-pine-300">Overall</p></div></div></div>;
}

function formatDate(value: string) {
  try { return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value)); }
  catch { return value; }
}
