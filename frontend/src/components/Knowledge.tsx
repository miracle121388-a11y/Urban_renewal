import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, Bot, Boxes, Database, FileCheck2, LoaderCircle, Search, Sparkles, Tags, X } from "lucide-react";
import { api } from "../lib/api";
import type { KnowledgeBase, Regulation } from "../types";
import { cn } from "../lib/cn";
import { Badge, Button, Card, SectionHeading } from "./ui";

export function KnowledgePage() {
  const [data, setData] = useState<KnowledgeBase | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<Regulation | null>(null);
  const [loading, setLoading] = useState(true);

  const load = (nextQuery = query, nextCategory = category) => {
    setLoading(true);
    api.getKnowledge(nextQuery, nextCategory).then((response) => {
      setData(response);
      setSelected((current) => response.items.find((item) => item.id === current?.id) || response.items[0] || null);
    }).finally(() => setLoading(false));
  };
  useEffect(() => { load("", ""); }, []);
  const submit = (event: FormEvent) => { event.preventDefault(); load(); };
  const chooseCategory = (value: string) => { setCategory(value); load(query, value); };

  return <div className="animate-in space-y-6">
    <SectionHeading eyebrow="Urban knowledge base" title="城市更新知识库" description="将规范、导则和项目经验沉淀为可检索、可引用的专业知识资产。" action={<Badge tone="blue"><Sparkles size={11} className="mr-1" />RAG Ready</Badge>} />
    {data && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat icon={BookOpen} value={data.stats.documents} label="知识文档" /><Stat icon={Tags} value={data.stats.categories} label="专业分类" /><Stat icon={FileCheck2} value={data.stats.indexed} label="已建立索引" /><Stat icon={Database} value={data.stats.last_updated} label="最近更新" /></div>}

    <Card className="overflow-hidden">
      <div className="border-b border-slate-100 bg-gradient-to-r from-pine-50/80 to-white p-5">
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索规范、条款或关键词，例如：无障碍、消防、历史风貌" className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-xs outline-none transition focus:border-pine-400 focus:ring-4 focus:ring-pine-100" /></label><Button type="submit">检索知识库</Button></form>
        <div className="mt-3 flex flex-wrap gap-2"><button onClick={() => chooseCategory("")} className={cn("rounded-full px-3 py-1.5 text-[10px] font-semibold", !category ? "bg-ink text-white" : "bg-white text-slate-500 ring-1 ring-slate-200")}>全部</button>{data?.categories.map((item) => <button key={item.name} onClick={() => chooseCategory(item.name)} className={cn("rounded-full px-3 py-1.5 text-[10px] font-semibold", category === item.name ? "bg-ink text-white" : "bg-white text-slate-500 ring-1 ring-slate-200")}>{item.name} · {item.count}</button>)}</div>
      </div>
      <div className="grid min-h-[520px] lg:grid-cols-[1fr_360px]">
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between"><p className="text-xs font-semibold">检索结果 <span className="ml-1 text-slate-400">{data?.items.length || 0}</span></p>{(query || category) && <button onClick={() => { setQuery(""); setCategory(""); load("", ""); }} className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-slate-700"><X size={11} />清除筛选</button>}</div>
          {loading ? <div className="grid h-72 place-items-center"><LoaderCircle className="animate-spin text-pine-600" /></div> : <div className="grid gap-3 xl:grid-cols-2">{data?.items.map((item) => <button key={item.id} onClick={() => setSelected(item)} className={cn("rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-soft", selected?.id === item.id ? "border-pine-300 bg-pine-50/40 ring-2 ring-pine-100" : "border-slate-200 bg-white")}><div className="flex items-start justify-between gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600"><BookOpen size={15} /></span><Badge>{item.category}</Badge></div><h3 className="mt-3 text-sm font-semibold leading-5">{item.title}</h3><p className="mt-2 line-clamp-2 text-[10px] leading-5 text-slate-500">{item.content}</p><p className="mt-3 text-[9px] text-slate-400">来源 · {item.source}</p></button>)}</div>}
        </div>
        <aside className="border-t border-slate-100 bg-slate-50/70 p-5 lg:border-l lg:border-t-0">
          {selected ? <><div className="flex items-start justify-between"><Badge tone="blue">{selected.category}</Badge><button onClick={() => setSelected(null)} className="text-slate-400"><X size={15} /></button></div><h3 className="mt-4 text-lg font-semibold leading-7">{selected.title}</h3><p className="mt-4 text-xs leading-6 text-slate-600">{selected.content}</p><div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4"><p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.12em] text-blue-700"><Bot size={13} />AI 引用建议</p><p className="mt-2 text-[10px] leading-5 text-blue-700/75">该条知识可用于建筑维护、方案合规性与实施边界判断。正式成果应核对现行版本和属地规定。</p></div><p className="mt-5 text-[9px] font-bold uppercase tracking-[.15em] text-slate-400">知识标签</p><div className="mt-2 flex flex-wrap gap-1.5">{selected.tags.split(",").map((tag) => <span key={tag} className="rounded-lg bg-white px-2 py-1 text-[9px] text-slate-500 ring-1 ring-slate-200">{tag}</span>)}</div><div className="mt-5 border-t border-slate-200 pt-4"><p className="text-[9px] text-slate-400">权威来源</p><p className="mt-1 text-xs font-semibold">{selected.source}</p></div></> : <div className="grid h-full min-h-[360px] place-items-center text-center"><div><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-pine-700 shadow-soft"><Boxes size={22} /></span><p className="mt-4 text-sm font-semibold">选择一条知识</p><p className="mt-2 max-w-[230px] text-[10px] leading-5 text-slate-400">查看条文摘要、知识标签及 AI 引用边界</p></div></div>}
        </aside>
      </div>
    </Card>
    {data && <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-[10px] leading-5 text-blue-700"><Bot size={15} className="mt-0.5 shrink-0" /><span>{data.retrieval_note}</span></div>}
  </div>;
}

function Stat({ icon: Icon, value, label }: { icon: typeof BookOpen; value: string | number; label: string }) { return <Card className="flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-pine-50 text-pine-700"><Icon size={17} /></span><div><p className="text-base font-semibold">{value}</p><p className="mt-0.5 text-[9px] text-slate-400">{label}</p></div></Card>; }
