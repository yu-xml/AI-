"use client";

import { useMemo } from "react";
import type { ScanTask, VulnCategory, Severity } from "@/lib/types";
import { CATEGORY_META, SEVERITY_META } from "@/lib/constants";
import { DonutChart, BarChart, LineChart, Slice } from "./charts";
import { Activity, Bug, ShieldAlert, Code2, Globe, TrendingUp, Layers } from "lucide-react";

export function Dashboard({ tasks }: { tasks: ScanTask[] }) {
  const data = useMemo(() => {
    const allFindings = tasks.flatMap((t) => t.findings);
    const total = allFindings.length;
    const high = allFindings.filter((f) => f.severity === "high").length;

    // 类型分布
    const byCat = new Map<VulnCategory, number>();
    for (const f of allFindings) byCat.set(f.category, (byCat.get(f.category) ?? 0) + 1);
    const catSlices: Slice[] = Array.from(byCat.entries())
      .map(([c, v]) => ({ label: CATEGORY_META[c].label, value: v, color: CATEGORY_META[c].color }))
      .sort((a, b) => b.value - a.value);

    // 严重度分布
    const sevSlices: Slice[] = (["high", "medium", "low", "info"] as Severity[]).map((s) => ({
      label: SEVERITY_META[s].label,
      value: allFindings.filter((f) => f.severity === s).length,
      color: SEVERITY_META[s].color,
    }));

    // 高危趋势（近 10 天）
    const days: { label: string; value: number }[] = [];
    const now = new Date();
    for (let i = 9; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const count = tasks
        .filter((t) => t.createdAt.slice(0, 10) === key)
        .reduce((s, t) => s + t.stats.high, 0);
      days.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, value: count });
    }

    // 任务统计
    const codeTasks = tasks.filter((t) => t.inputKind === "code").length;
    const netTasks = tasks.filter((t) => t.inputKind === "network").length;
    const avgRisk = tasks.length ? Math.round(tasks.reduce((s, t) => s + t.stats.riskScore, 0) / tasks.length) : 0;

    return { total, high, catSlices, sevSlices, days, codeTasks, netTasks, avgRisk, taskCount: tasks.length };
  }, [tasks]);

  return (
    <div className="space-y-5">
      {/* KPI 卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi icon={<Activity size={18} />} label="挖掘任务总数" value={data.taskCount} tone="#38bdf8" />
        <Kpi icon={<Bug size={18} />} label="累计发现漏洞" value={data.total} tone="#a855f7" />
        <Kpi icon={<ShieldAlert size={18} />} label="高危漏洞" value={data.high} tone="#f43f5e" />
        <Kpi icon={<TrendingUp size={18} />} label="平均风险评分" value={data.avgRisk} tone="#f59e0b" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* 类型分布 */}
        <Panel title="漏洞类型分布" icon={<Layers size={15} />}>
          <DonutChart data={data.catSlices} />
        </Panel>

        {/* 严重度分布 */}
        <Panel title="严重等级分布" icon={<ShieldAlert size={15} />}>
          <BarChart data={data.sevSlices} />
        </Panel>
      </div>

      {/* 高危趋势 */}
      <Panel title="高危漏洞趋势（近 10 天）" icon={<TrendingUp size={15} />}>
        <LineChart points={data.days} />
      </Panel>

      {/* 任务来源统计 */}
      <Panel title="Agent 挖掘任务来源" icon={<Activity size={15} />}>
        <div className="grid sm:grid-cols-2 gap-4">
          <SourceBar icon={<Code2 size={16} />} label="源代码分析" value={data.codeTasks} total={data.taskCount} color="#38bdf8" />
          <SourceBar icon={<Globe size={16} />} label="网络目标扫描" value={data.netTasks} total={data.taskCount} color="#a855f7" />
        </div>
      </Panel>
    </div>
  );
}

function Kpi({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-slate-400 text-xs mb-2">
        <span style={{ color: tone }}>{icon}</span>
        {label}
      </div>
      <div className="text-3xl font-bold" style={{ color: tone }}>
        {value}
      </div>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
        <span className="text-accent">{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

function SourceBar({
  icon,
  label,
  value,
  total,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  total: number;
  color: string;
}) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="bg-base-900/40 rounded-lg p-4 border border-base-600/40">
      <div className="flex items-center justify-between mb-2">
        <span className="flex items-center gap-2 text-sm text-slate-300" style={{ color }}>
          {icon} {label}
        </span>
        <span className="mono text-sm text-slate-400">
          {value} 次 · {pct}%
        </span>
      </div>
      <div className="h-2 rounded-full bg-base-600 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
