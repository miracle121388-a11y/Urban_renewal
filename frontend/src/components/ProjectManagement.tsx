import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, LoaderCircle, MapPin, PencilLine, Trash2, X } from "lucide-react";
import type { Project } from "../types";
import { Button, Card } from "./ui";

type ProjectPayload = Pick<Project, "name" | "location" | "latitude" | "longitude">;

export function ProjectManagementModal({
  open,
  project,
  onClose,
  onUpdate,
  onDelete,
}: {
  open: boolean;
  project: Project | null;
  onClose: () => void;
  onUpdate: (payload: ProjectPayload) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !project) return;
    setName(project.name);
    setLocation(project.location);
    setLatitude(String(project.latitude));
    setLongitude(String(project.longitude));
    setConfirmingDelete(false);
    setConfirmation("");
    setError("");
  }, [open, project]);

  if (!open || !project) return null;

  const close = () => {
    if (!submitting) onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (name.trim().length < 2 || location.trim().length < 2) {
      setError("项目名称和位置至少需要 2 个字符");
      return;
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError("请输入有效的纬度（-90 至 90）和经度（-180 至 180）");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await onUpdate({ name: name.trim(), location: location.trim(), latitude: lat, longitude: lng });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "项目信息保存失败");
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async () => {
    if (confirmation !== project.name) return;
    setSubmitting(true);
    setError("");
    try {
      await onDelete();
    } catch (err) {
      setError(err instanceof Error ? err.message : "项目删除失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 p-4 backdrop-blur-sm" onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <Card className="max-h-[92vh] w-full max-w-lg animate-in overflow-y-auto shadow-lift">
        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-pine-600">Project settings</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">管理当前项目</h2>
            <p className="mt-1 text-xs text-slate-500">校准项目名称、位置和地图中心点。</p>
          </div>
          <button type="button" onClick={close} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="关闭"><X size={17} /></button>
        </div>

        <form onSubmit={submit} className="space-y-5 p-6">
          <Field label="项目名称">
            <input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} maxLength={80} autoFocus />
          </Field>
          <Field label="街区位置">
            <div className="relative"><MapPin className="absolute left-3 top-3 text-slate-400" size={15} /><input value={location} onChange={(event) => setLocation(event.target.value)} className={`${inputClass} pl-9`} maxLength={120} /></div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="中心点纬度"><input type="number" step="any" min="-90" max="90" value={latitude} onChange={(event) => setLatitude(event.target.value)} className={inputClass} /></Field>
            <Field label="中心点经度"><input type="number" step="any" min="-180" max="180" value={longitude} onChange={(event) => setLongitude(event.target.value)} className={inputClass} /></Field>
          </div>
          <p className="rounded-xl bg-blue-50 px-3 py-2 text-[10px] leading-5 text-blue-700">修改项目中心点会更新地图定位；已经人工校准的问题点坐标保持不变。</p>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>取消</Button>
            <Button type="submit" disabled={submitting}>{submitting ? <LoaderCircle size={15} className="animate-spin" /> : <PencilLine size={14} />} 保存修改</Button>
          </div>
        </form>

        <div className="border-t border-slate-100 p-6">
          {!confirmingDelete ? (
            <div className="flex items-center justify-between gap-4">
              <div><p className="text-xs font-semibold text-slate-700">删除项目</p><p className="mt-1 text-[10px] leading-4 text-slate-400">将同时删除上传资料、分析结果和生成报告。</p></div>
              <Button type="button" variant="danger" size="sm" onClick={() => setConfirmingDelete(true)}><Trash2 size={14} /> 删除</Button>
            </div>
          ) : (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-red-800"><AlertTriangle size={15} /> 此操作无法撤销</p>
              <p className="mt-2 text-[10px] leading-5 text-red-700">请输入项目名称 <strong>{project.name}</strong> 以确认删除。</p>
              <input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className={`${inputClass} mt-3 border-red-200 bg-white focus:border-red-400 focus:ring-red-100`} placeholder={project.name} />
              <div className="mt-3 flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => { setConfirmingDelete(false); setConfirmation(""); }}>返回</Button>
                <Button type="button" variant="danger" size="sm" disabled={submitting || confirmation !== project.name} onClick={() => void remove()}>{submitting && <LoaderCircle size={14} className="animate-spin" />} 永久删除</Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

const inputClass = "h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm outline-none transition focus:border-pine-400 focus:bg-white focus:ring-4 focus:ring-pine-100";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-2 block text-xs font-semibold text-slate-700">{label}</span>{children}</label>;
}
