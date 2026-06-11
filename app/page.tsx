"use client";

import { useState } from "react";
import type { ScanTask } from "@/lib/types";
import { useHistory } from "@/lib/store";
import { InputPanel } from "@/components/InputPanel";
import { ResultView } from "@/components/ResultView";
import { KnowledgeBase } from "@/components/KnowledgeBase";
import { Dashboard } from "@/components/Dashboard";
import { ShieldCheck, ScanSearch, Database, BarChart3, Github, Loader2 } from "lucide-react";

type Tab = "detect" | "kb" | "dashboard";

export default function Home() {
  const { tasks, addTask, removeTask, ready, seeding } = useHistory();
  const [tab, setTab] = useState<Tab>("detect");
  const [result, setResult] = useState<ScanTask | null>(null);
  const [animate, setAnimate] = useState(false);

  const handleResult = (task: ScanTask, anim: boolean) => {
    addTask(task);
    setResult(task);
    setAnimate(anim);
    setTab("detect");
  };

  const viewTask = (task: ScanTask) => {
    setResult(task);
    setAnimate(false);
    setTab("detect");
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "detect", label: "漏洞检测", icon: <ScanSearch size={16} /> },
    { id: "kb", label: "漏洞知识库", icon: <Database size={16} /> },
    { id: "dashboard", label: "统计看板", icon: <BarChart3 size={16} /> },
  ];

  return (
    <div className="min-h-screen">
      {/* 顶部栏 */}
      <header className="sticky top-0 z-20 glass border-b border-base-600/50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-accent/15 border border-accent/40 flex items-center justify-center text-accent">
            <ShieldCheck size={20} />
          </div>
          <div>
            <h1 className="font-bold text-slate-100 leading-tight">AI 智能体漏洞挖掘平台</h1>
            <p className="text-[11px] text-slate-500">CNCERT 场景二 · 网络系统及源代码漏洞智能挖掘</p>
          </div>
          <nav className="ml-auto flex items-center gap-1 bg-base-800/60 p-1 rounded-xl">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`tab flex items-center gap-1.5 ${
                  tab === t.id ? "bg-accent text-base-900" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {seeding && (
          <div className="card p-4 mb-5 flex items-center gap-3 text-sm text-slate-400">
            <Loader2 size={16} className="animate-spin text-accent" />
            正在初始化演示数据（首次访问，通过分析管线生成历史样本）...
          </div>
        )}

        {tab === "detect" && (
          <div className="space-y-6">
            <InputPanel onResult={handleResult} />
            {result ? (
              <ResultView task={result} animateTrace={animate} />
            ) : (
              <EmptyHint />
            )}
          </div>
        )}

        {tab === "kb" && ready && <KnowledgeBase tasks={tasks} onView={viewTask} onRemove={removeTask} />}

        {tab === "dashboard" && ready && <Dashboard tasks={tasks} />}
      </main>

      <footer className="max-w-6xl mx-auto px-4 py-8 text-center text-xs text-slate-600">
        <p>
          AI 智能体漏洞挖掘平台 · Vibe Coding 实战竞赛作品 · 规则引擎 + 启发式分析（预留大模型接口）
        </p>
        <p className="mt-1">⚠️ 复现步骤仅可用于已获授权的目标，请勿用于非法用途。</p>
      </footer>
    </div>
  );
}

function EmptyHint() {
  return (
    <div className="card p-12 text-center">
      <ScanSearch size={40} className="mx-auto text-base-500 mb-3" />
      <p className="text-slate-400">粘贴代码或输入网络目标，点击「开始漏洞挖掘」</p>
      <p className="text-sm text-slate-600 mt-1">或选择上方任一示例快速体验完整分析流程</p>
    </div>
  );
}
