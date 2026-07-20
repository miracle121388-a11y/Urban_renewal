import {
  BarChart3,
  ClipboardList,
  FileText,
  FolderSearch2,
  Image as ImageIcon,
  LayoutDashboard,
  MessageSquareText,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { Brand } from "./Brand";
import { cn } from "../lib/cn";
import type { Project, ViewKey } from "../types";

const navigation: { key: ViewKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "overview", label: "综合研判", icon: LayoutDashboard },
  { key: "evidence", label: "资料与证据", icon: ImageIcon },
  { key: "diagnosis", label: "空间诊断", icon: FolderSearch2 },
  { key: "needs", label: "居民需求", icon: MessageSquareText },
  { key: "strategies", label: "方案比选", icon: BarChart3 },
  { key: "report", label: "诊断报告", icon: FileText },
];

export function Sidebar({
  view,
  onView,
  projects,
  activeProjectId,
  onProject,
  onCreate,
}: {
  view: ViewKey;
  onView: (view: ViewKey) => void;
  projects: Project[];
  activeProjectId?: number;
  onProject: (id: number) => void;
  onCreate: () => void;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[246px] flex-col border-r border-slate-200/80 bg-white/90 px-4 py-5 backdrop-blur-xl lg:flex">
      <div className="px-2"><Brand /></div>

      <nav className="mt-9 space-y-1">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">研判工作台</p>
        {navigation.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              onClick={() => onView(item.key)}
              className={cn(
                "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition",
                view === item.key ? "bg-ink text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              <Icon size={16} strokeWidth={1.8} />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="mt-8 min-h-0 flex-1">
        <div className="mb-2 flex items-center justify-between px-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">我的项目</p>
          <button onClick={onCreate} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="新建项目"><Plus size={14} /></button>
        </div>
        <div className="max-h-[230px] space-y-1 overflow-y-auto">
          {projects.map((project) => (
            <button
              key={project.id}
              onClick={() => onProject(project.id)}
              className={cn(
                "w-full rounded-xl px-3 py-2.5 text-left transition",
                project.id === activeProjectId ? "bg-pine-50 text-pine-900" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
              )}
            >
              <span className="flex items-center gap-2">
                <ClipboardList size={14} className={project.id === activeProjectId ? "text-pine-600" : "text-slate-400"} />
                <span className="truncate text-xs font-semibold">{project.name}</span>
              </span>
              <span className="mt-1 block truncate pl-[22px] text-[10px] opacity-70">{project.location}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-pine-100 bg-pine-50/70 p-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-pine-800"><Sparkles size={14} /> 专业边界</div>
        <p className="mt-2 text-[10px] leading-4 text-pine-700/80">AI 用于前期研判，工程实施前仍需专项鉴定与现场复核。</p>
      </div>
      <button className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100">
        <Settings size={15} /> 系统设置
      </button>
    </aside>
  );
}

