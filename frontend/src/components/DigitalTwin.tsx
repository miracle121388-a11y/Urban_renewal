import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowRight, Building2, CheckCircle2, Database, Eye, Layers3, LoaderCircle, MapPin, Ruler, Users, X } from "lucide-react";
import { api } from "../lib/api";
import type { DigitalTwin as DigitalTwinData, Project, TwinBuilding, ViewKey } from "../types";
import { cn } from "../lib/cn";
import { Badge, Button, Card, SectionHeading } from "./ui";

const footprintPositions = [
  [12, 18], [34, 10], [59, 18], [78, 12], [20, 48],
  [46, 43], [70, 49], [10, 73], [40, 72], [73, 75],
];

const planAfterImages: Record<string, string> = {
  A: "/static/demo/nanjing-public-space-after-a.png",
  B: "/static/demo/nanjing-public-space-after-b.png",
  C: "/static/demo/nanjing-public-space-after-c.png",
};

export function DigitalTwinPage({ project, onView }: { project: Project; onView: (view: ViewKey) => void }) {
  const [data, setData] = useState<DigitalTwinData | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activePlan, setActivePlan] = useState("A");
  const [layer, setLayer] = useState<"health" | "issues">("health");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    api.getTwin(project.id)
      .then((response) => {
        setData(response);
        setSelectedId(response.buildings[0]?.id ?? null);
        setError("");
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "数字孪生档案加载失败"))
      .finally(() => setLoading(false));
  }, [project.id]);

  const selected = useMemo(() => data?.buildings.find((building) => building.id === selectedId) || data?.buildings[0], [data, selectedId]);
  const plan = data?.plans.find((item) => item.code === activePlan) || data?.plans[0];

  const chooseBuilding = (building: TwinBuilding) => {
    setSelectedId(building.id);
    window.history.replaceState({}, "", `/building/${building.id}`);
  };

  if (loading) return <div className="grid min-h-[65vh] place-items-center"><div className="text-center"><LoaderCircle className="mx-auto animate-spin text-pine-600" size={28} /><p className="mt-3 text-xs text-slate-500">正在构建街区数字孪生…</p></div></div>;
  if (error || !data?.ready) return <Card className="grid min-h-[360px] place-items-center p-8 text-center"><div><AlertTriangle className="mx-auto text-amber-500" /><p className="mt-3 text-sm font-semibold">数字档案暂未就绪</p><p className="mt-2 text-xs text-slate-500">{error || "请先完成项目诊断"}</p></div></Card>;

  return (
    <div className="animate-in space-y-6">
      <SectionHeading eyebrow="Urban twin visualization" title="街区数字孪生" description="以建筑为基本对象，串联现状档案、空间问题、居民需求和更新方案。" action={<Badge tone="green"><span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500" />孪生体在线</Badge>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Building2} value={data.stats.building_count} label="栋建筑" note="已建立一楼一档" />
        <Stat icon={AlertTriangle} value={data.stats.issue_count} label="项问题" note="均关联建筑与证据" />
        <Stat icon={Users} value={data.stats.interview_count} label="条访谈" note="模拟居民需求样本" />
        <Stat icon={Database} value={`${data.stats.archive_completeness}%`} label="档案完整度" note="空间与业务数据已关联" />
      </div>

      <Card className="overflow-hidden border-slate-800 bg-[#111a18] text-white shadow-lift">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div><p className="text-sm font-semibold">{data.block.name}</p><p className="mt-1 flex items-center gap-1 text-[10px] text-white/45"><MapPin size={10} />{data.block.location} · 建成于 {data.block.construction_year} 年</p></div>
          <div className="flex rounded-xl border border-white/10 bg-white/5 p-1">
            <LayerButton active={layer === "health"} onClick={() => setLayer("health")} icon={Activity} label="建筑健康" />
            <LayerButton active={layer === "issues"} onClick={() => setLayer("issues")} icon={Layers3} label="问题图层" />
          </div>
        </div>

        <div className="grid xl:grid-cols-[1fr_360px]">
          <div className="relative min-h-[520px] overflow-hidden bg-[radial-gradient(circle_at_50%_45%,rgba(63,132,108,.20),transparent_42%)]">
            <div className="absolute inset-0 opacity-25 [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:32px_32px] [transform:perspective(600px)_rotateX(58deg)_scale(1.35)]" />
            <div className="absolute left-5 top-5 z-10 rounded-xl border border-white/10 bg-black/20 px-3 py-2 backdrop-blur"><p className="text-[9px] uppercase tracking-[.18em] text-pine-300">Live spatial model</p><p className="mt-1 text-[10px] text-white/45">点击建筑查看 AI 数字档案</p></div>
            <div className="absolute inset-10 top-24">
              {data.buildings.map((building, index) => {
                const [left, top] = footprintPositions[index] || [50, 50];
                const selectedBuilding = selected?.id === building.id;
                const issueCount = building.issues.length;
                const color = layer === "issues" && issueCount ? "#ef8f67" : building.condition_score < 65 ? "#d6a15c" : building.condition_score < 75 ? "#78a792" : "#57c69b";
                return <button key={building.id} onClick={() => chooseBuilding(building)} className="group absolute -translate-x-1/2 -translate-y-1/2 text-left outline-none" style={{ left: `${left}%`, top: `${top}%` }} aria-label={`查看${building.code}`}>
                  <span className={cn("absolute bottom-[calc(100%+8px)] left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2 py-1 text-[9px] font-semibold text-ink shadow-lg group-hover:block", selectedBuilding && "block")}>{building.code} · {building.condition_score}分</span>
                  <span className={cn("relative block h-12 w-16 -skew-y-[12deg] rounded-sm border border-white/25 transition-all duration-300", selectedBuilding ? "scale-110 ring-2 ring-white/70 ring-offset-4 ring-offset-[#111a18]" : "group-hover:-translate-y-1 group-hover:brightness-125")} style={{ background: `linear-gradient(145deg, ${color}, #243d36)`, height: `${42 + building.height * 1.4}px`, boxShadow: `9px 10px 0 rgba(0,0,0,.25), 0 15px 30px ${color}20` }}>
                    <i className="absolute inset-x-2 top-3 border-t border-white/25" /><i className="absolute inset-x-2 top-6 border-t border-white/20" />
                    {layer === "issues" && issueCount > 0 && <b className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-[9px] not-italic text-white ring-2 ring-[#111a18]">{issueCount}</b>}
                  </span>
                </button>;
              })}
            </div>
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-[9px] text-white/35"><span>32.0664° N / 118.7728° E</span><span className="flex items-center gap-2"><i className="h-px w-16 bg-white/35" />50 m</span></div>
          </div>

          {selected && <aside className="border-t border-white/10 bg-white/[.035] p-5 xl:border-l xl:border-t-0">
            <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.2em] text-pine-300">Building AI card</p><h3 className="mt-2 text-xl font-semibold">{selected.code}</h3><p className="mt-1 text-xs text-white/45">{selected.name} · {selected.structure_type}结构</p></div><button className="rounded-lg p-1.5 text-white/35 hover:bg-white/10 hover:text-white"><X size={15} /></button></div>
            <div className="mt-5 overflow-hidden rounded-xl border border-white/10"><img src={api.assetUrl(selected.photo_url)} alt={selected.name} className="h-32 w-full object-cover opacity-80" /></div>
            <div className="mt-5 flex items-end justify-between"><div><p className="text-[10px] text-white/40">AI 状态评分</p><p className="mt-1 text-4xl font-light">{selected.condition_score}<span className="ml-1 text-sm text-white/35">/100</span></p></div><Badge tone={selected.risk_level === "高" ? "red" : selected.risk_level === "中" ? "amber" : "green"}>{selected.risk_level}风险</Badge></div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pine-400" style={{ width: `${selected.condition_score}%` }} /></div>
            <div className="mt-5 grid grid-cols-2 gap-2"><MiniMetric icon={Ruler} label="建筑高度" value={`${selected.height} m`} /><MiniMetric icon={Eye} label="建筑年龄" value={`${selected.age} 年`} /></div>
            <p className="mt-5 text-[10px] font-bold uppercase tracking-[.16em] text-white/35">AI 综合判断</p><p className="mt-2 text-[11px] leading-5 text-white/65">{selected.ai_description}</p>
            <div className="mt-4 space-y-2">{selected.issues.length ? selected.issues.map((issue) => <div key={issue.id} className="flex gap-2 rounded-xl border border-red-400/10 bg-red-400/5 p-3"><AlertTriangle size={13} className="mt-0.5 shrink-0 text-red-300" /><div><p className="text-[11px] font-medium">{issue.type}</p><p className="mt-1 text-[9px] leading-4 text-white/40">{issue.description}</p></div></div>) : <div className="flex items-center gap-2 rounded-xl bg-emerald-400/5 p-3 text-[10px] text-emerald-200"><CheckCircle2 size={13} />暂无关联高风险问题</div>}</div>
          </aside>}
        </div>
      </Card>

      <div>
        <SectionHeading eyebrow="Renovation simulator" title="方案空间推演" description="切换方案查看更新前后的空间目标、行动包与预期成效。" />
        <Card className="overflow-hidden">
          <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">{data.plans.map((item) => <button key={item.code} onClick={() => setActivePlan(item.code)} className={cn("rounded-xl px-4 py-2 text-xs font-semibold transition", item.code === plan?.code ? "bg-ink text-white" : "bg-slate-100 text-slate-500 hover:bg-slate-200")}>方案 {item.code} · {item.name}</button>)}</div>
          {plan && <div className="grid lg:grid-cols-[1.25fr_.75fr]">
            <div className="grid min-h-[310px] grid-cols-2">
              <VisualState title="Before" label={plan.before_label} image="/static/demo/nanjing-public-space.png" before />
              <VisualState title="After" label={plan.after_label} image={planAfterImages[plan.code] || "/static/demo/nanjing-public-space.png"} />
            </div>
            <div className="border-t border-slate-100 p-6 lg:border-l lg:border-t-0"><Badge tone="green">方案 {plan.code} · 数字推演</Badge><h3 className="mt-3 text-xl font-semibold">{plan.name}</h3><div className="mt-5 grid grid-cols-2 gap-3"><Summary label="估算投资" value={`${plan.budget.toLocaleString()}万元`} /><Summary label="综合评分" value={`${plan.total_score}分`} /></div><p className="mt-5 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">空间行动包</p><div className="mt-3 space-y-2">{plan.actions.map((action) => <div key={action} className="flex items-center gap-2 text-[11px] text-slate-600"><span className="grid h-5 w-5 place-items-center rounded-full bg-pine-50 text-pine-700"><ArrowRight size={10} /></span>{action}</div>)}</div><Button className="mt-6 w-full" onClick={() => onView("strategies")}>进入完整方案比选 <ArrowRight size={14} /></Button></div>
          </div>}
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, value, label, note }: { icon: typeof Building2; value: number | string; label: string; note: string }) { return <Card className="flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700"><Icon size={17} /></span><div><p className="text-lg font-semibold">{value} <span className="text-xs font-medium text-slate-500">{label}</span></p><p className="mt-0.5 text-[9px] text-slate-400">{note}</p></div></Card>; }
function LayerButton({ active, onClick, icon: Icon, label }: { active: boolean; onClick: () => void; icon: typeof Activity; label: string }) { return <button onClick={onClick} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[10px] font-medium", active ? "bg-white text-ink" : "text-white/45 hover:text-white")}><Icon size={12} />{label}</button>; }
function MiniMetric({ icon: Icon, label, value }: { icon: typeof Ruler; label: string; value: string }) { return <div className="rounded-xl border border-white/10 bg-white/[.03] p-3"><Icon size={13} className="text-pine-300" /><p className="mt-2 text-[9px] text-white/35">{label}</p><p className="mt-1 text-xs font-semibold">{value}</p></div>; }
function Summary({ label, value }: { label: string; value: string }) { return <div className="rounded-xl bg-slate-50 p-3"><p className="text-[9px] text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold">{value}</p></div>; }
function VisualState({ title, label, image, before = false }: { title: string; label: string; image: string; before?: boolean }) { return <div className="relative min-h-[300px] overflow-hidden"><img src={api.assetUrl(image)} className={cn("absolute inset-0 h-full w-full object-cover", before && "saturate-[.72] brightness-[.82]")} alt={label} /><div className={cn("absolute inset-0", before ? "bg-slate-900/15" : "bg-gradient-to-t from-slate-950/35 via-transparent to-transparent")} /><div className="absolute inset-x-4 bottom-4 rounded-xl border border-white/25 bg-black/30 p-3 text-white backdrop-blur-sm"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/60">{title}</p><p className="mt-1 text-xs font-semibold">{label}</p></div></div>; }
