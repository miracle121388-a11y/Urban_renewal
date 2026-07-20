import { Blocks } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-ink text-white shadow-sm">
        <Blocks size={18} strokeWidth={1.8} />
        <span className="absolute -bottom-2 -right-2 h-5 w-5 rounded-full bg-pine-400/70" />
      </div>
      {!compact && (
        <div>
          <p className="text-[15px] font-bold leading-4 tracking-tight text-ink">UrbanTwin</p>
          <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] text-slate-400">Urban Renewal AI</p>
        </div>
      )}
    </div>
  );
}

