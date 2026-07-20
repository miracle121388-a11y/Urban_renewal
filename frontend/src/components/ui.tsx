import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all focus:outline-none focus:ring-2 focus:ring-pine-500/30 disabled:pointer-events-none disabled:opacity-50",
        {
          "bg-ink text-white shadow-sm hover:bg-pine-800": variant === "primary",
          "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50": variant === "secondary",
          "text-slate-600 hover:bg-slate-100 hover:text-slate-900": variant === "ghost",
          "bg-red-50 text-red-700 hover:bg-red-100": variant === "danger",
          "h-8 px-3 text-xs": size === "sm",
          "h-10 px-4 text-sm": size === "md",
          "h-12 px-5 text-sm": size === "lg",
        },
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-2xl border border-slate-200/80 bg-white shadow-soft", className)} {...props} />;
}

export function Badge({ children, tone = "slate", className }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "blue"; className?: string }) {
  const colors = {
    slate: "bg-slate-100 text-slate-600",
    green: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/10",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/10",
    red: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/10",
    blue: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/10",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold", colors[tone], className)}>{children}</span>;
}

export function SectionHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-pine-600">{eyebrow}</p>}
        <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
        {description && <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

