"use client";

import type { AgentStep } from "@/lib/types";
import { Target, ScanSearch, ShieldCheck, Gauge, FileText } from "lucide-react";

const PHASE_ICON: Record<string, React.ReactNode> = {
  目标理解: <Target size={16} />,
  程序分析: <ScanSearch size={16} />,
  漏洞验证: <ShieldCheck size={16} />,
  漏洞评估: <Gauge size={16} />,
  报告生成: <FileText size={16} />,
};

export function AgentTrace({ trace, animate = false }: { trace: AgentStep[]; animate?: boolean }) {
  return (
    <div className="relative pl-2">
      {trace.map((step, i) => (
        <div
          key={i}
          className="relative flex gap-3 pb-5 last:pb-0"
          style={animate ? { animation: `fade-in 0.4s ease-out ${i * 0.12}s both` } : undefined}
        >
          {i < trace.length - 1 && (
            <div className="absolute left-[15px] top-8 bottom-0 w-px bg-base-600" />
          )}
          <div className="relative z-10 w-8 h-8 rounded-full bg-accent/15 border border-accent/40 flex items-center justify-center text-accent shrink-0">
            {PHASE_ICON[step.phase] ?? <Target size={16} />}
          </div>
          <div className="flex-1 -mt-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-semibold text-accent">【{step.phase}】</span>
              <span className="text-sm font-medium text-slate-200">{step.title}</span>
              {step.metric && (
                <span className="ml-auto text-[11px] mono px-2 py-0.5 rounded bg-base-700 text-slate-300">
                  {step.metric}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">{step.detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
