import { useRef, useState, type ChangeEvent } from "react";
import { Camera, CheckCircle2, Eye, FileText, Maximize2, Plus, ScanSearch, X } from "lucide-react";
import type { UploadFileItem } from "../types";
import { api } from "../lib/api";
import { Badge, Button, Card, SectionHeading } from "./ui";

export function EvidenceGallery({ files, compact = false }: { files: UploadFileItem[]; compact?: boolean }) {
  const images = files.filter((file) => file.kind === "image");
  const [active, setActive] = useState<UploadFileItem | null>(null);
  if (!images.length) return null;

  return (
    <>
      <div className={compact ? "grid h-full grid-cols-2 gap-2" : "grid gap-4 sm:grid-cols-2"}>
        {images.slice(0, compact ? 2 : undefined).map((file, index) => (
          <button key={file.id} onClick={() => setActive(file)} className={`group relative overflow-hidden bg-slate-200 text-left ${compact ? "min-h-[185px] rounded-xl" : "aspect-[16/10] rounded-2xl"}`}>
            <img src={api.assetUrl(file.url)} alt={`现场证据：${file.file_name}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.025]" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent" />
            {index === 0 && <div className="scan-line absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_8px_#6ee7b7]" />}
            <div className="absolute left-3 top-3 flex gap-2"><Badge tone="green"><ScanSearch size={11} className="mr-1" /> AI 已识别</Badge></div>
            <Maximize2 size={15} className="absolute right-3 top-3 text-white opacity-0 transition group-hover:opacity-90" />
            <div className="absolute inset-x-0 bottom-0 p-3 text-white">
              <p className="truncate text-[11px] font-semibold">{index === 0 ? "建筑界面与停车秩序" : "公共空间与无障碍路径"}</p>
              <p className="mt-1 text-[9px] text-white/65">{file.file_name}</p>
            </div>
          </button>
        ))}
      </div>
      {active && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/85 p-5 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && setActive(null)}>
          <button onClick={() => setActive(null)} className="absolute right-5 top-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"><X size={20} /></button>
          <div className="max-h-[88vh] max-w-[92vw] overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">
            <img src={api.assetUrl(active.url)} alt={active.file_name} className="max-h-[80vh] max-w-[92vw] object-contain" />
            <p className="px-4 py-3 text-xs text-white/70">{active.file_name}</p>
          </div>
        </div>
      )}
    </>
  );
}

export function EvidencePage({ files, onUpload }: { files: UploadFileItem[]; onUpload: (files: File[]) => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length) return;
    setUploading(true);
    setError("");
    try { await onUpload(Array.from(event.target.files)); }
    catch (err) { setError(err instanceof Error ? err.message : "上传失败"); }
    finally { setUploading(false); event.target.value = ""; }
  };
  const images = files.filter((file) => file.kind === "image");
  const texts = files.filter((file) => file.kind === "text" || file.kind === "pdf");

  return (
    <div className="animate-in space-y-6">
      <SectionHeading eyebrow="Evidence workspace" title="资料与诊断证据" description="所有 AI 判断均回溯到现场影像或居民文本，支持后续人工复核。" action={<><input ref={input} className="hidden" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.txt,.md" onChange={onChange} /><Button variant="secondary" onClick={() => input.current?.click()} disabled={uploading}><Plus size={14} /> {uploading ? "上传中…" : "补充资料"}</Button></>} />
      {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <EvidenceStat icon={Camera} label="现场影像" value={images.length} detail="立面、道路与公共空间" />
        <EvidenceStat icon={FileText} label="文本资料" value={texts.length} detail="访谈、历史资料与 PDF" />
      </div>
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between"><div><h3 className="text-sm font-semibold">现场影像证据</h3><p className="mt-1 text-[10px] text-slate-400">点击影像可查看原始尺寸</p></div><Badge tone="green"><CheckCircle2 size={11} className="mr-1" /> {images.length} 项已分析</Badge></div>
        <EvidenceGallery files={files} />
      </Card>
      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4"><h3 className="text-sm font-semibold">资料清单</h3></div>
        <div className="divide-y divide-slate-100">
          {files.map((file) => (
            <div key={file.id} className="flex items-center gap-4 px-5 py-4">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-slate-200">{file.kind === "image" ? <Camera size={16} /> : <FileText size={16} />}</div>
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-700">{file.file_name}</p><p className="mt-1 text-[10px] text-slate-400">{file.file_type} · {(file.file_size / 1024 / 1024).toFixed(2)} MB</p></div>
              <div className="hidden items-center gap-2 text-[10px] text-emerald-700 sm:flex"><CheckCircle2 size={13} /> 已纳入证据链</div>
              {file.kind === "image" && <a href={api.assetUrl(file.url)} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><Eye size={15} /></a>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function EvidenceStat({ icon: Icon, label, value, detail }: { icon: typeof Camera; label: string; value: number; detail: string }) {
  return <Card className="flex items-center gap-4 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700"><Icon size={17} /></span><div><p className="text-lg font-semibold">{value} <span className="text-xs font-medium text-slate-500">{label}</span></p><p className="mt-0.5 text-[10px] text-slate-400">{detail}</p></div></Card>;
}
