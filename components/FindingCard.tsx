"use client";

import { useState } from "react";
import type { Finding } from "@/lib/types";
import { SeverityBadge, ExploitBadge, ConfidenceBar, CategoryTag } from "./ui";
import { ChevronDown, MapPin, Bug, ListChecks, Wrench, AlertTriangle } from "lucide-react";

export function FindingCard({ finding, index }: { finding: Finding; index: number }) {
  const [open, setOpen] = useState(index === 0);
  const f = finding;
  const loc = f.location.endpoint
    ? f.location.endpoint
    : `${f.location.file ?? "-"}${f.location.line ? ":" + f.location.line : ""}`;

  return (
    <div className="card overflow-hidden animate-fade-in">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-base-700/40 transition-colors"
      >
        <span className="mono text-xs text-slate-500 w-6">{String(index + 1).padStart(2, "0")}</span>
        <SeverityBadge severity={f.severity} />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-slate-100 truncate">{f.title}</div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <CategoryTag category={f.category} />
            <span className="text-xs text-slate-500 mono">{f.cwe}</span>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin size={12} /> {loc}
            </span>
          </div>
        </div>
        <div className="hidden md:block w-32">
          <ConfidenceBar value={f.confidence} />
        </div>
        <ChevronDown size={18} className={`text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="px-5 pb-5 pt-1 space-y-4 border-t border-base-600/50">
          <div className="flex items-center gap-4 flex-wrap pt-3 text-xs">
            <ExploitBadge value={f.exploitability} />
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">{f.owasp}</span>
            <span className="md:hidden flex-1 min-w-[140px]">
              <ConfidenceBar value={f.confidence} />
            </span>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{f.description}</p>

          {f.location.snippet && (
            <pre className="text-xs mono bg-base-900/80 border border-base-600 rounded-lg p-3 overflow-x-auto text-amber-200">
              {f.location.snippet}
            </pre>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <Section icon={<Bug size={14} />} title="利用条件" tone="#f59e0b">
              <ul className="space-y-1">
                {f.exploitConditions.map((c, i) => (
                  <li key={i} className="text-sm text-slate-300 flex gap-2">
                    <span className="text-slate-600">›</span> {c}
                  </li>
                ))}
              </ul>
            </Section>
            <Section icon={<AlertTriangle size={14} />} title="影响范围" tone="#f43f5e">
              <p className="text-sm text-slate-300">{f.impact}</p>
            </Section>
          </div>

          <Section icon={<ListChecks size={14} />} title="复现场景" tone="#38bdf8">
            <ol className="space-y-1.5">
              {f.reproduction.map((r, i) => (
                <li key={i} className="text-sm text-slate-300 flex gap-2">
                  <span className="mono text-accent text-xs mt-0.5">{i + 1}.</span>
                  <span className="mono text-xs leading-relaxed">{r}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section icon={<Wrench size={14} />} title="修复建议" tone="#22c55e">
            <ul className="space-y-1">
              {f.remediation.map((r, i) => (
                <li key={i} className="text-sm text-slate-300 flex gap-2">
                  <span className="text-risk-low">✓</span> {r}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      )}
    </div>
  );
}

function Section({
  icon,
  title,
  tone,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  tone: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-base-900/40 rounded-lg p-3 border border-base-600/40">
      <div className="flex items-center gap-2 mb-2 text-xs font-semibold" style={{ color: tone }}>
        {icon}
        {title}
      </div>
      {children}
    </div>
  );
}
