import { AlertCircle, MessageCircleMore, Quote, UsersRound } from "lucide-react";
import type { Analysis } from "../types";
import { Card, SectionHeading } from "./ui";

export function NeedsPanel({ needs, compact = false }: { needs: NonNullable<Analysis["needs"]>; compact?: boolean }) {
  const max = Math.max(1, ...needs.items.map((item) => item.percentage));
  return (
    <Card className={compact ? "p-5" : "p-6"}>
      <div className="flex items-start justify-between">
        <div><p className="text-sm font-semibold">核心诉求排序</p><p className="mt-1 text-[10px] text-slate-400">按访谈提及频率与情绪强度综合计算</p></div>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-700"><MessageCircleMore size={17} /></span>
      </div>
      <div className={compact ? "mt-5 space-y-4" : "mt-7 space-y-5"}>
        {needs.items.map((item, index) => (
          <div key={item.name}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2"><span className="text-[10px] font-bold text-slate-300">0{index + 1}</span><span className="truncate text-xs font-semibold text-slate-700">{item.name}</span></div>
              <span className="text-xs font-bold text-ink">{item.percentage}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-pine-600 to-pine-400" style={{ width: `${(item.percentage / max) * 100}%` }} /></div>
            {!compact && <p className="mt-2 text-[10px] text-slate-400">{item.mentions} 次有效提及 · {item.groups.join("、")}</p>}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function NeedsPage({ needs }: { needs: NonNullable<Analysis["needs"]> }) {
  return (
    <div className="animate-in space-y-6">
      <SectionHeading eyebrow="Resident insights" title="居民需求洞察" description="从访谈文本中识别高频诉求、群体差异和潜在冲突，为方案权重提供依据。" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat value={needs.sample_size} unit="人次" label="有效样本" />
        <Stat value={needs.interview_count} unit="人" label="深度访谈" />
        <Stat value={needs.items.length} unit="项" label="核心诉求" />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <NeedsPanel needs={needs} />
        <Card className="relative overflow-hidden bg-ink p-6 text-white">
          <Quote className="absolute right-5 top-5 text-white/10" size={52} />
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-pine-300">Representative voice</p>
          <blockquote className="mt-7 text-xl font-medium leading-9 tracking-tight">“{needs.quote}”</blockquote>
          <div className="mt-8 flex items-center gap-3 border-t border-white/10 pt-5"><span className="grid h-9 w-9 place-items-center rounded-full bg-white/10"><UsersRound size={16} /></span><div><p className="text-xs font-semibold">居民共同意见摘要</p><p className="mt-1 text-[10px] text-white/50">基于匿名访谈聚合，不对应具体个人</p></div></div>
        </Card>
      </div>
      <div>
        <h3 className="mb-3 text-sm font-semibold">需求冲突与协商议题</h3>
        <div className="grid gap-3 lg:grid-cols-2">
          {needs.conflicts.map((conflict, index) => (
            <Card key={conflict.title} className="flex gap-4 p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><AlertCircle size={18} /></span>
              <div><p className="text-xs font-semibold">议题 {index + 1} · {conflict.title}</p><p className="mt-2 text-[11px] leading-5 text-slate-500">{conflict.description}</p></div>
            </Card>
          ))}
        </div>
      </div>
      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4"><h3 className="text-sm font-semibold">群体诉求矩阵</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400"><tr><th className="px-5 py-3 font-semibold">核心诉求</th><th className="px-5 py-3 font-semibold">主要群体</th><th className="px-5 py-3 font-semibold">提及次数</th><th className="px-5 py-3 font-semibold">优先权重</th><th className="px-5 py-3 font-semibold">响应方式</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{needs.items.map((item, index) => <tr key={item.name}><td className="px-5 py-4 font-semibold text-slate-700">{item.name}</td><td className="px-5 py-4 text-slate-500">{item.groups.join("、")}</td><td className="px-5 py-4 text-slate-500">{item.mentions}</td><td className="px-5 py-4"><span className="font-semibold text-pine-700">{item.percentage}%</span></td><td className="px-5 py-4 text-slate-500">{index < 2 ? "近期优先实施" : "纳入分期方案"}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Stat({ value, unit, label }: { value: number; unit: string; label: string }) {
  return <Card className="p-5"><p className="text-2xl font-semibold tracking-tight">{value}<span className="ml-1 text-xs font-medium text-slate-400">{unit}</span></p><p className="mt-2 text-xs text-slate-500">{label}</p></Card>;
}
