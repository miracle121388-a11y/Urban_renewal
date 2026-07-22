import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BarChart3, Boxes, FileText, LayoutDashboard, LoaderCircle, Map, RefreshCw, WifiOff, X } from "lucide-react";
import { api } from "./lib/api";
import type { IssueReviewPayload, Project, ProjectDetail, ViewKey } from "./types";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { AnalysisProgress, NewProjectModal, UploadWorkspace } from "./components/ProjectSetup";
import { ProjectManagementModal } from "./components/ProjectManagement";
import { Overview } from "./components/Overview";
import { EvidencePage } from "./components/Evidence";
import { DiagnosisPage } from "./components/Diagnosis";
import { NeedsPage } from "./components/Needs";
import { StrategiesPage } from "./components/Strategies";
import { ReportPage } from "./components/Report";
import { DigitalTwinPage } from "./components/DigitalTwin";
import { KnowledgePage } from "./components/Knowledge";
import { Button } from "./components/ui";
import { cn } from "./lib/cn";

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [detail, setDetail] = useState<ProjectDetail | null>(null);
  const [view, setView] = useState<ViewKey>(() => viewFromPath(window.location.pathname));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [fatal, setFatal] = useState("");
  const [notice, setNotice] = useState<{ type: "error" | "success"; message: string } | null>(null);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [projectManagementOpen, setProjectManagementOpen] = useState(false);

  const refreshProjects = useCallback(async () => {
    const response = await api.listProjects();
    setProjects(response.items);
    return response.items;
  }, []);

  const loadProject = useCallback(async (id: number, quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const response = await api.getProject(id);
      setDetail(response);
      localStorage.setItem("urbantwin-active-project", String(id));
      setFatal("");
      return response;
    } catch (error) {
      if (!quiet) setFatal(error instanceof Error ? error.message : "项目加载失败");
      throw error;
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setFatal("");
    try {
      const list = await refreshProjects();
      const stored = Number(localStorage.getItem("urbantwin-active-project"));
      const selected = list.find((item) => item.id === stored) || list.find((item) => item.is_demo) || list[0];
      if (selected) await loadProject(selected.id, true);
    } catch (error) {
      setFatal(error instanceof Error ? error.message : "无法连接 UrbanTwin API");
    } finally {
      setLoading(false);
    }
  }, [loadProject, refreshProjects]);

  useEffect(() => { void bootstrap(); }, [bootstrap]);

  useEffect(() => {
    const onPopState = () => setView(viewFromPath(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const project = detail?.project;
    if (!project || !["queued", "analyzing"].includes(project.status)) return;
    const timer = window.setInterval(async () => {
      try {
        const response = await loadProject(project.id, true);
        if (response?.project.status === "completed") {
          window.clearInterval(timer);
          setView("overview");
          setNotice({ type: "success", message: "AI 诊断已完成，完整报告已生成" });
          void refreshProjects();
        }
      } catch { /* A later poll can recover from a transient failure. */ }
    }, 850);
    return () => window.clearInterval(timer);
  }, [detail?.project.id, detail?.project.status, loadProject, refreshProjects]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const selectProject = async (id: number) => {
    setView("overview");
    window.history.pushState({}, "", "/dashboard");
    await loadProject(id);
  };

  const openDemo = async () => {
    setLoading(true);
    try {
      const response = await api.getDemo();
      setDetail(response);
      localStorage.setItem("urbantwin-active-project", String(response.project.id));
      setView("overview");
      setNotice({ type: "success", message: "示例项目已载入，可浏览完整诊断链路" });
    } catch (error) { showError(error); }
    finally { setLoading(false); }
  };

  const createProject = async (data: { name: string; location: string }) => {
    const response = await api.createProject(data);
    setDetail(response);
    setView("evidence");
    await refreshProjects();
    localStorage.setItem("urbantwin-active-project", String(response.project.id));
    setNotice({ type: "success", message: "项目已创建，请上传现场资料" });
  };

  const uploadFiles = async (files: File[]) => {
    if (!detail) return;
    setBusy(true);
    try {
      const response = await api.uploadFiles(detail.project.id, files);
      setDetail(response.project);
      await refreshProjects();
      setNotice({ type: "success", message: `已上传 ${files.length} 份资料` });
    } catch (error) { showError(error); throw error; }
    finally { setBusy(false); }
  };

  const deleteFile = async (fileId: number) => {
    if (!detail) return;
    try {
      await api.deleteFile(detail.project.id, fileId);
      await loadProject(detail.project.id, true);
    } catch (error) { showError(error); }
  };

  const analyze = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      await api.analyze(detail.project.id);
      await loadProject(detail.project.id, true);
    } catch (error) { showError(error); }
    finally { setBusy(false); }
  };

  const updateProject = async (payload: Pick<Project, "name" | "location" | "latitude" | "longitude">) => {
    if (!detail) return;
    const response = await api.updateProject(detail.project.id, payload);
    setDetail(response);
    await refreshProjects();
    setNotice({ type: "success", message: "项目信息已更新" });
  };

  const deleteProject = async () => {
    if (!detail) return;
    const deletedId = detail.project.id;
    await api.deleteProject(deletedId);
    setProjectManagementOpen(false);
    setDetail(null);
    localStorage.removeItem("urbantwin-active-project");
    setView("overview");
    setNotice({ type: "success", message: "项目及关联资料已删除" });
    try {
      const remaining = await refreshProjects();
      const next = remaining.find((item) => item.is_demo) || remaining[0];
      if (next) await loadProject(next.id, true);
    } catch {
      setNotice({ type: "error", message: "项目已删除，但项目列表刷新失败，请重新载入页面" });
    }
  };

  const reviewIssue = async (issueId: string, payload: IssueReviewPayload) => {
    if (!detail) return;
    try {
      await api.reviewIssue(detail.project.id, issueId, payload);
      await loadProject(detail.project.id, true);
      setNotice({ type: "success", message: payload.status === "confirmed" ? "问题已确认并同步更新报告" : payload.status === "rejected" ? "误报已排除并同步更新报告" : "问题已恢复为待复核" });
    } catch (error) {
      showError(error);
      throw error;
    }
  };

  const showError = (error: unknown) => setNotice({ type: "error", message: error instanceof Error ? error.message : "操作失败，请重试" });
  const changeView = (next: ViewKey) => {
    setView(next);
    window.history.pushState({}, "", pathForView(next, detail?.project.id));
  };

  if (fatal) {
    return <ConnectionError message={fatal} onRetry={bootstrap} />;
  }

  return (
    <div className="min-h-screen">
      <Sidebar view={view} onView={changeView} projects={projects} activeProjectId={detail?.project.id} onProject={(id) => void selectProject(id)} onCreate={() => setNewProjectOpen(true)} />
      <div className="lg:pl-[246px]">
        <Topbar project={detail?.project} aiMode={detail?.ai_mode || "mock"} onDemo={() => void openDemo()} onCreate={() => setNewProjectOpen(true)} onManage={() => setProjectManagementOpen(true)} />
        <main className="mx-auto min-h-[calc(100vh-70px)] max-w-[1580px] px-4 py-6 pb-24 sm:px-7 lg:px-9 lg:py-8">
          {loading && !detail ? <LoadingScreen /> : detail ? <Workspace detail={detail} view={view} onView={changeView} busy={busy} onUpload={uploadFiles} onDelete={deleteFile} onAnalyze={analyze} onReview={reviewIssue} /> : <LoadingScreen />}
        </main>
      </div>
      <MobileNav view={view} onView={changeView} />
      <NewProjectModal open={newProjectOpen} onClose={() => setNewProjectOpen(false)} onCreate={createProject} />
      <ProjectManagementModal open={projectManagementOpen} project={detail?.project || null} onClose={() => setProjectManagementOpen(false)} onUpdate={updateProject} onDelete={deleteProject} />
      {notice && <Toast type={notice.type} message={notice.message} onClose={() => setNotice(null)} />}
    </div>
  );
}

function Workspace({ detail, view, onView, busy, onUpload, onDelete, onAnalyze, onReview }: {
  detail: ProjectDetail;
  view: ViewKey;
  onView: (view: ViewKey) => void;
  busy: boolean;
  onUpload: (files: File[]) => Promise<void>;
  onDelete: (fileId: number) => Promise<void>;
  onAnalyze: () => Promise<void>;
  onReview: (issueId: string, payload: IssueReviewPayload) => Promise<void>;
}) {
  const { project, files, analysis } = detail;
  if (view === "knowledge") return <KnowledgePage />;
  if (["queued", "analyzing"].includes(project.status)) return <AnalysisProgress project={project} />;
  const complete = project.status === "completed" && Boolean(analysis.summary && analysis.issues && analysis.needs && analysis.strategies);
  if (!complete) {
    return <>
      {project.status === "failed" && <div className="mx-auto mb-5 flex max-w-6xl items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700"><AlertCircle size={16} className="mt-0.5 shrink-0" /><div><p className="font-semibold">上次诊断未完成</p><p className="mt-1 opacity-80">{project.current_stage}。请检查 API 配置或资料格式后重新启动。</p></div></div>}
      <UploadWorkspace project={project} files={files} onUpload={onUpload} onDelete={onDelete} onAnalyze={onAnalyze} busy={busy} />
    </>;
  }
  if (view === "evidence") return <EvidencePage files={files} onUpload={onUpload} />;
  if (view === "twin") return <DigitalTwinPage project={project} onView={onView} />;
  if (view === "diagnosis") return <DiagnosisPage project={project} issues={analysis.issues!} onReview={onReview} />;
  if (view === "needs") return <NeedsPage needs={analysis.needs!} />;
  if (view === "strategies") return <StrategiesPage projectId={project.id} strategies={analysis.strategies!} priorities={analysis.priorities!} />;
  if (view === "report") return <ReportPage project={project} analysis={analysis} available={detail.report_available} />;
  return <Overview project={project} files={files} analysis={analysis} onView={onView} />;
}

function LoadingScreen() {
  return <div className="grid min-h-[65vh] place-items-center text-center"><div><LoaderCircle className="mx-auto animate-spin text-pine-600" size={28} /><p className="mt-4 text-xs font-medium text-slate-500">正在载入城市更新项目…</p></div></div>;
}

function ConnectionError({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  return <div className="grid min-h-screen place-items-center bg-canvas p-5"><div className="max-w-md text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-red-50 text-red-600"><WifiOff size={27} /></span><h1 className="mt-5 text-xl font-semibold">暂时无法连接后端服务</h1><p className="mt-2 text-sm leading-6 text-slate-500">{message}</p><div className="mt-5 rounded-xl bg-white p-4 text-left text-[11px] leading-5 text-slate-500 shadow-soft">请确认已在 <code className="rounded bg-slate-100 px-1.5 py-0.5">backend</code> 目录运行 <code className="rounded bg-slate-100 px-1.5 py-0.5">python main.py</code>，默认端口为 8000。</div><Button className="mt-5" onClick={() => void onRetry()}><RefreshCw size={14} /> 重新连接</Button></div></div>;
}

const mobileItems: { key: ViewKey; label: string; icon: typeof Map }[] = [
  { key: "overview", label: "研判", icon: LayoutDashboard },
  { key: "twin", label: "孪生", icon: Boxes },
  { key: "strategies", label: "方案", icon: BarChart3 },
  { key: "report", label: "报告", icon: FileText },
];

function MobileNav({ view, onView }: { view: ViewKey; onView: (view: ViewKey) => void }) {
  return <nav className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl border border-white/60 bg-white/90 p-1.5 shadow-lift backdrop-blur-xl lg:hidden">{mobileItems.map((item) => { const Icon = item.icon; return <button key={item.key} onClick={() => onView(item.key)} className={cn("flex min-w-[64px] flex-col items-center gap-1 rounded-xl px-3 py-2 text-[9px] font-medium", view === item.key ? "bg-ink text-white" : "text-slate-500")}><Icon size={16} />{item.label}</button>; })}</nav>;
}

function Toast({ type, message, onClose }: { type: "error" | "success"; message: string; onClose: () => void }) {
  return <div className={cn("fixed right-5 top-20 z-[60] flex max-w-sm items-center gap-3 rounded-xl border bg-white px-4 py-3 text-xs shadow-lift animate-in", type === "error" ? "border-red-200 text-red-700" : "border-emerald-200 text-emerald-800")}><span className={cn("h-2 w-2 shrink-0 rounded-full", type === "error" ? "bg-red-500" : "bg-emerald-500")} /><span className="flex-1 font-medium">{message}</span><button onClick={onClose} className="text-slate-400"><X size={14} /></button></div>;
}

function viewFromPath(path: string): ViewKey {
  if (path.startsWith("/knowledge")) return "knowledge";
  if (path.startsWith("/simulator")) return "strategies";
  if (path.endsWith("/issues")) return "diagnosis";
  if (path.startsWith("/building/") || path.startsWith("/block/")) return "twin";
  return "overview";
}

function pathForView(view: ViewKey, projectId?: number): string {
  if (view === "knowledge") return "/knowledge";
  if (view === "strategies") return "/simulator";
  if (view === "twin") return `/block/${projectId || 1}`;
  if (view === "diagnosis") return `/block/${projectId || 1}/issues`;
  return view === "overview" ? "/dashboard" : `/dashboard?view=${view}`;
}
