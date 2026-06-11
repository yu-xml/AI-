"use client";

import { SEVERITY_META, EXPLOITABILITY_META, CATEGORY_META } from "@/lib/constants";
import type { Severity, Exploitability, VulnCategory } from "@/lib/types";

export function SeverityBadge({ severity }: { severity: Severity }) {
  const m = SEVERITY_META[severity];
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold"
      style={{ backgroundColor: m.color + "22", color: m.color, border: `1px solid ${m.color}55` }}
    >
      {m.label}
    </span>
  );
}

export function ExploitBadge({ value }: { value: Exploitability }) {
  const m = EXPLOITABILITY_META[value];
  return (
    <span className="inline-flex items-center gap-1 text-xs" style={{ color: m.color }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: m.color }} />
      可利用性 {m.label}
    </span>
  );
}

export function CategoryTag({ category }: { category: VulnCategory }) {
  const m = CATEGORY_META[category];
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium"
      style={{ backgroundColor: m.color + "1a", color: m.color }}
    >
      {m.label}
    </span>
  );
}

export function ConfidenceBar({ value }: { value: number }) {
  const color = value >= 80 ? "#f43f5e" : value >= 60 ? "#f59e0b" : "#22c55e";
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-1.5 rounded-full bg-base-600 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs mono text-slate-400 w-9 text-right">{value}%</span>
    </div>
  );
}

export function RiskGauge({ score, size = 120 }: { score: number; size?: number }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, score));
  const color = score >= 60 ? "#f43f5e" : score >= 30 ? "#f59e0b" : "#22c55e";
  const label = score >= 60 ? "高风险" : score >= 30 ? "中风险" : score > 0 ? "低风险" : "安全";
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e2a42" strokeWidth={10} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold" style={{ color }}>
          {score}
        </span>
        <span className="text-[11px] text-slate-400">{label}</span>
      </div>
    </div>
  );
}
