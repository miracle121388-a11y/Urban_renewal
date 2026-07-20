import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  CheckCircle2,
  File,
  FileImage,
  FileText,
  LoaderCircle,
  Play,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import type { Project, UploadFileItem } from "../types";
import { cn } from "../lib/cn";
import { Badge, Button, Card } from "./ui";
import { api } from "../lib/api";

export function NewProjectModal({ open, onClose, onCreate }: { open: boolean; onClose: () => void; onCreate: (data: { name: string; location: string }) => Promise<void> }) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  if (!open) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2 || location.trim().length < 2) {
      setError("请填写完整的项目名称与位置");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await onCreate({ name: name.trim(), location: location.trim() });
      setName("");
      setLocation("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/30 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Card className="w-full max-w-md animate-in overflow-hidden shadow-lift">
        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-pine-600">New diagnosis</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">建立更新诊断项目</h2>
            <p className="mt-1 text-xs text-slate-500">创建后可上传现场影像与居民访谈。</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={17} /></button>
        </div>
        <form onSubmit={submit} className="space-y-5 p-6">
          <label className="block">
            <span className="mb-2 block text-xs font-semibold text-slate-700">项目名称</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：南京市玄武区XX社区" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm outline-none transition focus:border-pine-400 focus:bg-white focus:ring-4 focus:ring-pine-100" autoFocus />
          </label>
          <label className="block">
            <span className="mb-2 block text-xs font-semibold text-slate-700">街区位置</span>
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="省 / 市 / 区 / 街道" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm outline-none transition focus:border-pine-400 focus:bg-white focus:ring-4 focus:ring-pine-100" />
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>取消</Button>
            <Button type="submit" disabled={submitting}>{submitting && <LoaderCircle size={15} className="animate-spin" />} 创建项目</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function UploadWorkspace({
  project,
  files,
  onUpload,
  onDelete,
  onAnalyze,
  busy,
}: {
  project: Project;
  files: UploadFileItem[];
  onUpload: (files: File[]) => Promise<void>;
  onDelete: (fileId: number) => Promise<void>;
  onAnalyze: () => Promise<void>;
  busy: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const submit = async (list: FileList | null) => {
    if (!list?.length) return;
    setError("");
    try {
      await onUpload(Array.from(list));
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传失败");
    }
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void submit(event.dataTransfer.files);
  };
  const change = (event: ChangeEvent<HTMLInputElement>) => {
    void submit(event.target.files);
    event.target.value = "";
  };

  return (
    <div className="animate-in mx-auto max-w-6xl">
      <div className="mb-7">
        <p className="text-[10px] font-bold uppercase tracking-[.2em] text-pine-600">Data intake</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">建立街区证据库</h2>
        <p className="mt-2 text-sm text-slate-500">上传资料后，系统将进行视觉诊断、需求提取、方案生成与综合评价。</p>
      </div>
      <Card className="overflow-hidden">
        <div
          onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
          onDrop={drop}
          className={cn("m-5 grid min-h-[260px] place-items-center rounded-2xl border border-dashed p-8 text-center transition", dragging ? "border-pine-500 bg-pine-50" : "border-slate-300 bg-slate-50/60 hover:border-pine-400 hover:bg-pine-50/30")}
        >
          <div>
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-pine-700 shadow-sm ring-1 ring-slate-200"><UploadCloud size={24} strokeWidth={1.7} /></div>
            <h3 className="mt-4 text-sm font-semibold">拖入现场资料，或点击选择文件</h3>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-5 text-slate-500">支持 JPG / PNG / WEBP 图片、PDF 与 TXT / Markdown 访谈文本。单个文件不超过 50MB。</p>
            <input ref={input} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.txt,.md" className="hidden" onChange={change} />
            <Button variant="secondary" className="mt-5" onClick={() => input.current?.click()} disabled={busy}>{busy ? <LoaderCircle size={15} className="animate-spin" /> : <UploadCloud size={15} />} 选择资料</Button>
          </div>
        </div>
        <div className="border-t border-slate-100 px-5 py-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">已上传资料 <span className="ml-1 text-slate-400">{files.length}</span></p>
            {files.length > 0 && <Badge tone="green"><CheckCircle2 size={11} className="mr-1" /> 可开始诊断</Badge>}
          </div>
          {files.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">尚未上传资料</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {files.map((file) => <UploadedRow key={file.id} file={file} onDelete={() => onDelete(file.id)} />)}
            </div>
          )}
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        </div>
      </Card>
      <div className="mt-5 flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-white shadow-soft">
        <div>
          <p className="text-xs font-semibold">资料准备完成？</p>
          <p className="mt-1 text-[10px] text-white/55">诊断通常需要 10–60 秒，真实模型耗时取决于资料数量。</p>
        </div>
        <Button onClick={onAnalyze} disabled={!files.length || busy} className="bg-white text-ink hover:bg-pine-50">
          {busy ? <LoaderCircle size={15} className="animate-spin" /> : <Play size={14} fill="currentColor" />} 启动 AI 诊断
        </Button>
      </div>
    </div>
  );
}

function UploadedRow({ file, onDelete }: { file: UploadFileItem; onDelete: () => void }) {
  const Icon = file.kind === "image" ? FileImage : file.kind === "pdf" ? FileText : File;
  return (
    <div className="group flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200"><Icon size={16} /></div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-slate-700">{file.file_name}</p>
        <p className="mt-0.5 text-[10px] text-slate-400">{formatBytes(file.file_size)} · {file.kind.toUpperCase()}</p>
      </div>
      {!file.storage_path.startsWith("demo/") && <button onClick={onDelete} className="rounded-lg p-2 text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"><Trash2 size={14} /></button>}
    </div>
  );
}

export function AnalysisProgress({ project }: { project: Project }) {
  return (
    <div className="mx-auto grid min-h-[68vh] max-w-2xl place-items-center text-center">
      <div className="w-full">
        <div className="relative mx-auto h-24 w-24">
          <div className="absolute inset-0 rounded-full border border-pine-200 bg-pine-50" />
          <div className="absolute inset-2 animate-pulse rounded-full border border-pine-300" />
          <div className="absolute inset-0 grid place-items-center text-xl font-semibold text-pine-800">{project.progress}%</div>
        </div>
        <p className="mt-7 text-[10px] font-bold uppercase tracking-[.22em] text-pine-600">Agent pipeline is running</p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight">{project.current_stage}</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">系统正在交叉分析影像、文本和空间证据。你可以留在当前页面，完成后将自动进入综合研判。</p>
        <div className="mx-auto mt-8 h-1.5 max-w-md overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-pine-600 transition-all duration-500" style={{ width: `${Math.max(3, project.progress)}%` }} />
        </div>
      </div>
    </div>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
