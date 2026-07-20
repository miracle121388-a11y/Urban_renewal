import { useMemo, useState } from "react";
import { divIcon } from "leaflet";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { AlertTriangle, ArrowRight, CheckCircle2, Crosshair, MapPinned, RotateCcw, ShieldAlert, XCircle } from "lucide-react";
import type { Issue, Project } from "../types";
import { cn } from "../lib/cn";
import { Badge, Card, SectionHeading } from "./ui";

const severityMeta = {
  high: { label: "高风险", color: "#dc2626", tone: "red" as const, bg: "bg-red-50", text: "text-red-700" },
  medium: { label: "中风险", color: "#d97706", tone: "amber" as const, bg: "bg-amber-50", text: "text-amber-700" },
  low: { label: "待改善", color: "#16a34a", tone: "green" as const, bg: "bg-emerald-50", text: "text-emerald-700" },
};

function markerIcon(issue: Issue, selected: boolean) {
  const color = severityMeta[issue.severity].color;
  return divIcon({
    className: "",
    html: `<div class="issue-marker" style="background:${color};transform:scale(${selected ? 1.18 : 1});">${issue.score}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export function IssueMap({ project, issues, compact = false }: { project: Project; issues: Issue[]; compact?: boolean }) {
  const [selectedId, setSelectedId] = useState(issues[0]?.id);
  const selected = useMemo(() => issues.find((item) => item.id === selectedId) || issues[0], [issues, selectedId]);
  const center: [number, number] = [project.latitude, project.longitude];

  return (
    <Card className={cn("overflow-hidden", compact ? "" : "min-h-[620px]")}>
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-xs font-semibold text-ink">空间问题地图</p>
          <p className="mt-1 text-[10px] text-slate-400">AI 识别结果已按现场坐标落点 · 坐标需勘察复核</p>
        </div>
        <div className="hidden items-center gap-3 text-[10px] text-slate-500 sm:flex">
          {Object.entries(severityMeta).map(([key, item]) => <span key={key} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: item.color }} />{item.label}</span>)}
        </div>
      </div>
      <div className={cn("grid", compact ? "lg:grid-cols-[1fr_280px]" : "lg:grid-cols-[1fr_340px]")}>
        <div className={cn("relative overflow-hidden", compact ? "h-[360px]" : "h-[540px]")}>
          <MapContainer key={`${project.id}-${issues.length}`} center={center} zoom={17} scrollWheelZoom className="z-0">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <CircleMarker center={center} radius={82} pathOptions={{ color: "#0f766e", fillColor: "#5eead4", fillOpacity: 0.07, weight: 1, dashArray: "5 7" }} />
            {issues.map((issue) => (
              <Marker key={issue.id} position={[issue.lat, issue.lng]} icon={markerIcon(issue, selected?.id === issue.id)} eventHandlers={{ click: () => setSelectedId(issue.id) }}>
                <Popup><p className="m-0 text-xs font-semibold">{issue.title}</p><p className="mb-0 mt-1 text-[10px] text-slate-500">{issue.category} · 风险分 {issue.score}</p></Popup>
              </Marker>
            ))}
          </MapContainer>
          <div className="pointer-events-none absolute left-4 top-4 z-[400] rounded-xl border border-white/70 bg-white/90 px-3 py-2 shadow-soft backdrop-blur">
            <p className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-700"><Crosshair size={12} className="text-pine-600" /> 诊断范围约 8.6 ha</p>
          </div>
        </div>
        <div className={cn("border-slate-100 bg-white", compact ? "border-l" : "border-l")}>
          <div className="max-h-[540px] overflow-y-auto p-3">
            {issues.map((issue) => {
              const meta = severityMeta[issue.severity];
              return (
                <button key={issue.id} onClick={() => setSelectedId(issue.id)} className={cn("mb-2 w-full rounded-xl border p-3.5 text-left transition", selected?.id === issue.id ? "border-pine-200 bg-pine-50/60 shadow-sm" : "border-transparent hover:border-slate-200 hover:bg-slate-50")}>
                  <div className="flex items-start gap-3">
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[10px] font-bold", meta.bg, meta.text)}>{issue.score}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2"><p className="text-xs font-semibold leading-5 text-slate-800">{issue.title}</p></div>
                      <p className="mt-0.5 text-[10px] text-slate-400">{issue.id} · {issue.category}</p>
                    </div>
                  </div>
                  {selected?.id === issue.id && (
                    <div className="mt-3 border-t border-pine-100 pt-3">
                      <p className="text-[11px] leading-5 text-slate-600">{issue.description}</p>
                      <div className="mt-2 flex items-center justify-between"><Badge tone={meta.tone}>{meta.label}</Badge><ArrowRight size={13} className="text-pine-600" /></div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function DiagnosisPage({ project, issues, onReview }: { project: Project; issues: Issue[]; onReview: (issueId: string, status: "pending" | "confirmed" | "rejected") => Promise<void> }) {
  const highCount = issues.filter((item) => item.severity === "high").length;
  const [reviewing, setReviewing] = useState<string | null>(null);
  const review = async (issueId: string, status: "pending" | "confirmed" | "rejected") => {
    setReviewing(issueId);
    try { await onReview(issueId, status); }
    finally { setReviewing(null); }
  };
  return (
    <div className="animate-in space-y-6">
      <SectionHeading eyebrow="Spatial diagnosis" title="建筑与公共空间诊断" description="基于视觉证据与空间位置的风险识别，优先处理安全底线问题。" />
      <div className="grid gap-3 sm:grid-cols-3">
        <MiniStat icon={ShieldAlert} value={String(highCount)} label="高风险问题" note="建议纳入 P0 风险清零" tone="red" />
        <MiniStat icon={AlertTriangle} value={String(issues.length)} label="问题点总数" note="覆盖 5 个专业类别" tone="amber" />
        <MiniStat icon={MapPinned} value="8.6 ha" label="研判范围" note="坐标采用项目中心近似" tone="green" />
      </div>
      <IssueMap project={project} issues={issues} />
      <div className="grid gap-3 lg:grid-cols-2">
        {issues.map((issue) => (
          <Card key={issue.id} className={cn("p-5", issue.review.status === "rejected" && "opacity-60")}>
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[10px] font-bold text-slate-400">{issue.id} · {issue.category}</p><h3 className="mt-1 text-sm font-semibold">{issue.title}</h3></div>
              <div className="flex flex-col items-end gap-2"><Badge tone={severityMeta[issue.severity].tone}>{severityMeta[issue.severity].label}</Badge><ReviewBadge status={issue.review.status} /></div>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">{issue.description}</p>
            <div className="mt-4 rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-semibold text-pine-700">更新建议</p><p className="mt-1 text-[11px] leading-5 text-slate-600">{issue.recommendation}</p></div>
            <p className="mt-3 text-[10px] text-slate-400">证据链：{issue.evidence}</p>
            {issue.review.note && <p className="mt-2 rounded-lg bg-blue-50 px-3 py-2 text-[10px] text-blue-700">复核备注：{issue.review.note}</p>}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button disabled={reviewing === issue.id} onClick={() => void review(issue.id, "confirmed")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"><CheckCircle2 size={13} /> 确认问题</button>
              <button disabled={reviewing === issue.id} onClick={() => void review(issue.id, "rejected")} className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[10px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"><XCircle size={13} /> 标记误报</button>
              {issue.review.status !== "pending" && <button disabled={reviewing === issue.id} onClick={() => void review(issue.id, "pending")} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-50"><RotateCcw size={13} /> 恢复待复核</button>}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ReviewBadge({ status }: { status: Issue["review"]["status"] }) {
  if (status === "confirmed") return <Badge tone="green">已确认</Badge>;
  if (status === "rejected") return <Badge tone="red">已排除</Badge>;
  return <Badge>待复核</Badge>;
}

function MiniStat({ icon: Icon, value, label, note, tone }: { icon: typeof AlertTriangle; value: string; label: string; note: string; tone: "red" | "amber" | "green" }) {
  const style = { red: "bg-red-50 text-red-700", amber: "bg-amber-50 text-amber-700", green: "bg-emerald-50 text-emerald-700" }[tone];
  return <Card className="flex items-center gap-4 p-4"><span className={cn("grid h-10 w-10 place-items-center rounded-xl", style)}><Icon size={18} /></span><div><p className="text-lg font-semibold">{value} <span className="text-xs font-medium text-slate-500">{label}</span></p><p className="mt-0.5 text-[10px] text-slate-400">{note}</p></div></Card>;
}
