import { useState } from "react";
import { ArrowUpRight, Check, Clock3, Coins, Crown, Gauge, Layers3, LoaderCircle, Play, SlidersHorizontal } from "lucide-react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import type { Priority, SimulationResult, Strategy } from "../types";
import { api } from "../lib/api";
import { cn } from "../lib/cn";
import { Badge, Card, SectionHeading } from "./ui";

const theme: Record<string, { accent: string; soft: string; line: string }> = {
  A: { accent: "text-pine-700", soft: "bg-pine-50", line: "border-pine-400" },
  B: { accent: "text-blue-700", soft: "bg-blue-50", line: "border-blue-400" },
  C: { accent: "text-amber-700", soft: "bg-amber-50", line: "border-amber-400" },
};

export function StrategyCards({ strategies, compact = false }: { strategies: Strategy[]; compact?: boolean }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {strategies.map((strategy) => (
        <Card key={strategy.id} className={cn("relative overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-lift", strategy.recommended && "border-pine-300 ring-2 ring-pine-100")}>
          {strategy.recommended && <div className="absolute right-0 top-0 rounded-bl-xl bg-pine-700 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white"><Crown size={10} className="mr-1 inline" />推荐</div>}
          <div className={cn("grid h-9 w-9 place-items-center rounded-xl text-xs font-bold", theme[strategy.id]?.soft, theme[strategy.id]?.accent)}>{strategy.id}</div>
          <h3 className="mt-4 text-base font-semibold tracking-tight">{strategy.name}</h3>
          <p className="mt-1 text-[10px] font-medium text-slate-400">{strategy.tagline}</p>
          {!compact && <p className="mt-4 min-h-[52px] text-[11px] leading-5 text-slate-500">{strategy.description}</p>}
          <div className="mt-5 flex items-end justify-between border-t border-slate-100 pt-4">
            <div><p className="text-[9px] text-slate-400">估算投资</p><p className="mt-1 text-xs font-semibold">{strategy.cost}</p></div>
            <div className="text-right"><p className="text-[9px] text-slate-400">综合评分</p><p className={cn("mt-1 text-xl font-bold", theme[strategy.id]?.accent)}>{strategy.total}</p></div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function StrategiesPage({ projectId, strategies, priorities }: { projectId: number; strategies: Strategy[]; priorities: Priority[] }) {
  const [activeId, setActiveId] = useState(strategies.find((item) => item.recommended)?.id || strategies[0]?.id);
  const [budget, setBudget] = useState(1800);
  const [objective, setObjective] = useState("提升居民满意度");
  const [results, setResults] = useState<SimulationResult[]>([]);
  const [simulating, setSimulating] = useState(false);
  const active = strategies.find((item) => item.id === activeId) || strategies[0];
  const radarData = Object.entries(active.scores).map(([dimension, score]) => ({ dimension, score, fullMark: 100 }));
  const simulate = async () => {
    setSimulating(true);
    try {
      const response = await api.simulate(projectId, budget, objective);
      setResults(response.items);
      if (response.recommended) setActiveId(response.recommended);
    } finally { setSimulating(false); }
  };

  return (
    <div className="animate-in space-y-7">
      <SectionHeading eyebrow="Scenario planning" title="更新策略与方案比选" description="针对不同发展取向形成三套可执行方案，并通过五维模型进行综合评价。" />
      <Card className="overflow-hidden border-pine-200 bg-gradient-to-r from-pine-50/80 via-white to-white">
        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <label><span className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500"><Coins size={12} />可用预算</span><div className="flex items-center gap-3"><input type="range" min="500" max="3000" step="100" value={budget} onChange={(event) => setBudget(Number(event.target.value))} className="h-1.5 flex-1 accent-pine-700" /><span className="min-w-[84px] rounded-xl bg-white px-3 py-2 text-center text-xs font-semibold ring-1 ring-slate-200">{budget.toLocaleString()} 万</span></div></label>
          <label><span className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500"><SlidersHorizontal size={12} />更新目标</span><select value={objective} onChange={(event) => setObjective(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium outline-none focus:border-pine-400"><option>提升居民满意度</option><option>激活公共空间</option><option>保护历史文化</option><option>综合平衡</option></select></label>
          <button onClick={() => void simulate()} disabled={simulating} className="flex h-10 items-center justify-center gap-2 rounded-xl bg-ink px-5 text-xs font-semibold text-white transition hover:bg-pine-800 disabled:opacity-60">{simulating ? <LoaderCircle size={14} className="animate-spin" /> : <Play size={14} />}运行 AI 推演</button>
        </div>
        {results.length > 0 && <div className="grid border-t border-pine-100 bg-white/70 sm:grid-cols-3">{results.map((result, index) => <button key={result.code} onClick={() => setActiveId(result.code)} className={cn("flex items-center justify-between border-b border-slate-100 px-5 py-4 text-left last:border-0 sm:border-b-0 sm:border-r", index === 0 && "bg-pine-50/60")}><div><p className="text-[10px] text-slate-400">方案 {result.code} · {result.feasible ? "预算内可实施" : `资金缺口 ${result.budget_gap} 万`}</p><p className="mt-1 text-xs font-semibold">{result.name}</p></div><span className={cn("text-xl font-bold", result.feasible ? "text-pine-700" : "text-slate-400")}>{result.fit_score}</span></button>)}</div>}
      </Card>
      <StrategyCards strategies={strategies} />
      <div className="grid gap-5 lg:grid-cols-[.82fr_1.18fr]">
        <Card className="p-5">
          <div className="flex items-center justify-between"><div><p className="text-sm font-semibold">多维评价雷达</p><p className="mt-1 text-[10px] text-slate-400">分值越高表示相对表现越优</p></div><Gauge size={18} className="text-pine-600" /></div>
          <div className="mt-3 flex gap-2">{strategies.map((strategy) => <button key={strategy.id} onClick={() => setActiveId(strategy.id)} className={cn("rounded-lg px-3 py-1.5 text-[10px] font-semibold transition", active.id === strategy.id ? "bg-ink text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200")}>方案 {strategy.id}</button>)}</div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="68%"><PolarGrid stroke="#dbe3df" /><PolarAngleAxis dataKey="dimension" tick={{ fontSize: 10, fill: "#64748b" }} /><Radar dataKey="score" stroke="#217963" fill="#4cb397" fillOpacity={0.22} strokeWidth={2} /></RadarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-start justify-between gap-4"><div><Badge tone={active.recommended ? "green" : "slate"}>方案 {active.id}{active.recommended ? " · 首选" : " · 备选"}</Badge><h3 className="mt-3 text-xl font-semibold">{active.name}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{active.description}</p></div><span className={cn("text-4xl font-bold", theme[active.id]?.accent)}>{active.total}</span></div>
          <div className="mt-6 grid grid-cols-2 gap-3"><Info icon={Coins} label="估算投资" value={active.cost} /><Info icon={Clock3} label="建设周期" value={active.duration} /></div>
          <p className="mt-6 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">关键行动包</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">{active.actions.map((action) => <div key={action} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-[11px] font-medium text-slate-700"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-pine-100 text-pine-700"><Check size={11} strokeWidth={2.5} /></span>{action}</div>)}</div>
        </Card>
      </div>
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4"><Layers3 size={16} className="text-pine-600" /><h3 className="text-sm font-semibold">方案评分矩阵</h3></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-[10px] text-slate-400"><tr><th className="px-5 py-3">方案</th>{Object.keys(strategies[0].scores).map((key) => <th key={key} className="px-4 py-3 font-semibold">{key}</th>)}<th className="px-4 py-3 font-semibold">综合分</th><th className="px-4 py-3 font-semibold">结论</th></tr></thead><tbody className="divide-y divide-slate-100">{strategies.map((strategy) => <tr key={strategy.id} className={strategy.recommended ? "bg-pine-50/40" : ""}><td className="px-5 py-4 font-semibold">{strategy.id} · {strategy.name}</td>{Object.values(strategy.scores).map((score, index) => <td key={index} className="px-4 py-4 text-slate-600">{score}</td>)}<td className="px-4 py-4 text-base font-bold text-ink">{strategy.total}</td><td className="px-4 py-4">{strategy.recommended ? <Badge tone="green">推荐</Badge> : <Badge>备选</Badge>}</td></tr>)}</tbody></table></div>
      </Card>
      <div>
        <SectionHeading title="分期实施路径" description="以风险清零为起点，将投资与施工扰动控制在可承受范围内。" />
        <div className="relative grid gap-4 lg:grid-cols-3 before:absolute before:left-[16%] before:right-[16%] before:top-5 before:hidden before:border-t before:border-dashed before:border-slate-300 lg:before:block">
          {priorities.map((priority, index) => <Card key={priority.phase} className="relative p-5"><div className="relative z-10 flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-full bg-ink text-xs font-bold text-white ring-4 ring-canvas">{priority.phase}</span><span className="text-[10px] font-semibold text-slate-400">{priority.period}</span></div><h3 className="mt-5 text-sm font-semibold">{priority.title}</h3><ul className="mt-3 space-y-2">{priority.items.map((item) => <li key={item} className="flex gap-2 text-[11px] text-slate-500"><ArrowUpRight size={12} className="mt-0.5 shrink-0 text-pine-600" />{item}</li>)}</ul><p className="mt-4 border-t border-slate-100 pt-3 text-[10px] text-slate-400">参考投资 <span className="float-right font-semibold text-slate-700">{priority.budget}</span></p></Card>)}
        </div>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Coins; label: string; value: string }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-50 text-slate-500"><Icon size={15} /></span><div><p className="text-[9px] text-slate-400">{label}</p><p className="mt-1 text-xs font-semibold">{value}</p></div></div>;
}
