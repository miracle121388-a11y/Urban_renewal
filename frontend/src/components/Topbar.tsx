import { MapPin, Menu, Plus, Settings2, Sparkles } from "lucide-react";
import type { Project } from "../types";
import { Badge, Button } from "./ui";
import { Brand } from "./Brand";

const statusLabel: Record<string, { label: string; tone: "slate" | "green" | "amber" | "red" | "blue" }> = {
  draft: { label: "待上传", tone: "slate" },
  ready: { label: "资料就绪", tone: "blue" },
  queued: { label: "等待分析", tone: "amber" },
  analyzing: { label: "AI 分析中", tone: "amber" },
  completed: { label: "诊断完成", tone: "green" },
  failed: { label: "分析失败", tone: "red" },
};

export function Topbar({ project, aiMode, onDemo, onCreate, onManage }: { project?: Project; aiMode: string; onDemo: () => void; onCreate: () => void; onManage: () => void }) {
  const status = statusLabel[project?.status || "draft"];
  const mode = aiMode === "deepseek"
    ? { label: "DeepSeek 专家研判", tone: "green" as const, dot: "bg-emerald-500" }
    : aiMode === "demo"
      ? { label: "示例模式", tone: "slate" as const, dot: "bg-slate-400" }
      : aiMode === "rules-fallback"
        ? { label: "AI 回退模式", tone: "amber" as const, dot: "bg-amber-500" }
        : { label: "规则预评估", tone: "amber" as const, dot: "bg-amber-500" };
  return (
    <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-slate-200/80 bg-canvas/85 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
      <div className="flex min-w-0 items-center gap-3">
        <div className="lg:hidden"><Brand compact /></div>
        <button className="hidden rounded-lg p-2 text-slate-500 hover:bg-white sm:block lg:hidden"><Menu size={19} /></button>
        {project ? (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-ink sm:text-[15px]">{project.name}</h1>
              <Badge tone={status.tone} className="hidden sm:inline-flex">{status.label}</Badge>
            </div>
            <p className="mt-1 flex items-center gap-1 truncate text-[10px] text-slate-400"><MapPin size={10} /> {project.location}</p>
          </div>
        ) : <span className="text-sm font-semibold">城市更新项目</span>}
      </div>
      <div className="flex items-center gap-2">
        <Badge tone={mode.tone} className="hidden md:inline-flex">
          <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${mode.dot}`} />
          {mode.label}
        </Badge>
        {project && !project.is_demo && !["queued", "analyzing"].includes(project.status) && <button type="button" onClick={onManage} className="rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-pine-700" aria-label="管理当前项目" title="管理当前项目"><Settings2 size={17} /></button>}
        <Button variant="secondary" size="sm" onClick={onDemo}><Sparkles size={14} /> <span className="hidden sm:inline">一键体验</span></Button>
        <Button size="sm" onClick={onCreate}><Plus size={14} /> <span className="hidden sm:inline">新建项目</span></Button>
      </div>
    </header>
  );
}
