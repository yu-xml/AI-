"use client";

import type { ScanTask } from "@/lib/types";
import { RiskGauge } from "./ui";
import { AgentTrace } from "./AgentTrace";
import { FindingCard } from "./FindingCard";
import { taskToMarkdown, taskToJson, downloadFile } from "@/lib/report";
import { Download, FileJson, FileText, Clock, Cpu, ShieldAlert } from "lucide-react";

export function ResultView({ task, animateTrace = false }: { task: ScanTask; animateTrace?: boolean }) {
  const exportMd = () => downloadFile(`report-${task.id}.md`, taskToMarkdown(task), "text/markdown");
  const exportJson = () => downloadFile(`report-${task.id}.json`, taskToJson(task), "application/json");

  return (
    <div className="space-y-5">
      {/* 概览卡片 */}
      <div className="card p-5">
        <div className="flex items-start gap-6 flex-wrap">
          <RiskGauge score={task.stats.riskScore} />
          <div className="flex-1 min-w-[240px]">
            <div className="flex items-center gap-2 mb-1">
              <ShieldAlert size={18} className="text-accent" />
              <h2 className="text-lg font-semibold text-slate-100">分析结果概览</h2>
            </div>
            <p className="text-sm text-slate-400 mb-3">
              目标：<span className="mono text-slate-300">{task.target}</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="高危" value={task.stats.high} color="#f43f5e" />
              <Stat label="中危" value={task.stats.medium} color="#f59e0b" />
              <Stat label="低危" value={task.stats.low} color="#22c55e" />
              <Stat label="提示" value={task.stats.info} color="#64748b" />
            </div>
            <div className="flex items-center gap-4 mt-3 text-xs text-slate-500 flex-wrap">
              <span className="flex items-center gap-1">
                <Clock size={12} /> 耗时 {task.stats.durationMs}ms
              </span>
              <span className="flex items-center gap-1">
                <Cpu size={12} /> {task.stats.llmAssisted ? "规则 + 大模型研判" : "规则引擎（离线）"}
              </span>
              <span className="mono">{new Date(task.createdAt).toLocaleString("zh-CN")}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button onClick={exportMd} className="btn-ghost text-sm">
              <FileText size={15} /> 导出 Markdown
            </button>
            <button onClick={exportJson} className="btn-ghost text-sm">
              <FileJson size={15} /> 导出 JSON
            </button>
          </div>
        </div>
      </div>

      {/* Agent 过程 */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Cpu size={15} className="text-accent" /> AI 智能体分析过程
        </h3>
        <AgentTrace trace={task.agentTrace} animate={animateTrace} />
      </div>

      {/* 漏洞明细 */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
            <Download size={15} className="text-accent" /> 漏洞明细（{task.findings.length}）
          </h3>
        </div>
        <div className="space-y-3">
          {task.findings.length === 0 && (
            <div className="card p-8 text-center text-slate-500 text-sm">
              ✅ 本次扫描未发现明显漏洞
            </div>
          )}
          {task.findings.map((f, i) => (
            <FindingCard key={f.id} finding={f} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-base-900/50 rounded-lg p-2.5 text-center border border-base-600/40">
      <div className="text-2xl font-bold" style={{ color }}>
        {value}
      </div>
      <div className="text-[11px] text-slate-400">{label}</div>
    </div>
  );
}
