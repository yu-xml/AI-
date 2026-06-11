"use client";

import { useMemo, useState } from "react";
import type { ScanTask, Severity, VulnCategory } from "@/lib/types";
import { CATEGORY_META, ALL_CATEGORIES, SEVERITY_META } from "@/lib/constants";
import { taskToMarkdown, taskToJson, downloadFile } from "@/lib/report";
import { SeverityBadge } from "./ui";
import { Search, Trash2, Eye, FileText, FileJson, Code2, Globe, Database } from "lucide-react";

export function KnowledgeBase({
  tasks,
  onView,
  onRemove,
}: {
  tasks: ScanTask[];
  onView: (t: ScanTask) => void;
  onRemove: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const [sev, setSev] = useState<Severity | "all">("all");
  const [cat, setCat] = useState<VulnCategory | "all">("all");
  const [kind, setKind] = useState<"all" | "code" | "network">("all");

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (kind !== "all" && t.inputKind !== kind) return false;
      if (q && !t.target.toLowerCase().includes(q.toLowerCase()) && !t.findings.some((f) => f.title.toLowerCase().includes(q.toLowerCase())))
        return false;
      if (sev !== "all" && !t.findings.some((f) => f.severity === sev)) return false;
      if (cat !== "all" && !t.findings.some((f) => f.category === cat)) return false;
      return true;
    });
  }, [tasks, q, sev, cat, kind]);

  return (
    <div className="space-y-4">
      {/* 筛选栏 */}
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜索目标或漏洞名称..."
            className="w-full pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select value={kind} onChange={(e) => setKind(e.target.value as any)} className="px-3 py-2 text-sm">
          <option value="all">全部输入类型</option>
          <option value="code">源代码</option>
          <option value="network">网络目标</option>
        </select>
        <select value={sev} onChange={(e) => setSev(e.target.value as any)} className="px-3 py-2 text-sm">
          <option value="all">全部严重等级</option>
          {(Object.keys(SEVERITY_META) as Severity[]).map((s) => (
            <option key={s} value={s}>
              {SEVERITY_META[s].label}
            </option>
          ))}
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value as any)} className="px-3 py-2 text-sm">
          <option value="all">全部漏洞类型</option>
          {ALL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].label}
            </option>
          ))}
        </select>
        <span className="text-xs text-slate-500 ml-auto">
          共 {filtered.length} / {tasks.length} 条
        </span>
      </div>

      {/* 列表 */}
      <div className="space-y-2">
        {filtered.length === 0 && (
          <div className="card p-10 text-center text-slate-500 text-sm">暂无匹配的历史记录</div>
        )}
        {filtered.map((t) => (
          <div key={t.id} className="card p-4 flex items-center gap-4 hover:bg-base-700/30 transition-colors">
            <div className="w-9 h-9 rounded-lg bg-base-700/60 flex items-center justify-center text-accent shrink-0">
              {t.inputKind === "code" ? <Code2 size={17} /> : <Globe size={17} />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-slate-200 truncate">{t.target}</div>
              <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 flex-wrap">
                <span className="mono">{new Date(t.createdAt).toLocaleString("zh-CN")}</span>
                <span>{t.inputKind === "code" ? `语言 ${t.language ?? "-"}` : "网络扫描"}</span>
                <span className="flex items-center gap-1">
                  <Database size={11} /> {t.findings.length} 漏洞
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {t.stats.high > 0 && <Pill n={t.stats.high} c="#f43f5e" />}
              {t.stats.medium > 0 && <Pill n={t.stats.medium} c="#f59e0b" />}
              {t.stats.low > 0 && <Pill n={t.stats.low} c="#22c55e" />}
            </div>
            <div className="text-center w-16 shrink-0">
              <div
                className="text-lg font-bold"
                style={{ color: t.stats.riskScore >= 60 ? "#f43f5e" : t.stats.riskScore >= 30 ? "#f59e0b" : "#22c55e" }}
              >
                {t.stats.riskScore}
              </div>
              <div className="text-[10px] text-slate-500">风险分</div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <IconBtn title="查看" onClick={() => onView(t)}>
                <Eye size={15} />
              </IconBtn>
              <IconBtn
                title="导出 Markdown"
                onClick={() => downloadFile(`report-${t.id}.md`, taskToMarkdown(t), "text/markdown")}
              >
                <FileText size={15} />
              </IconBtn>
              <IconBtn
                title="导出 JSON"
                onClick={() => downloadFile(`report-${t.id}.json`, taskToJson(t), "application/json")}
              >
                <FileJson size={15} />
              </IconBtn>
              <IconBtn title="删除" onClick={() => onRemove(t.id)} danger>
                <Trash2 size={15} />
              </IconBtn>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Pill({ n, c }: { n: number; c: string }) {
  return (
    <span
      className="text-[11px] font-bold px-1.5 py-0.5 rounded mono"
      style={{ backgroundColor: c + "22", color: c }}
    >
      {n}
    </span>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
        danger ? "text-slate-500 hover:text-risk-high hover:bg-risk-high/10" : "text-slate-400 hover:text-accent hover:bg-accent/10"
      }`}
    >
      {children}
    </button>
  );
}
