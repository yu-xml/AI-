"use client";

import { useRef, useState } from "react";
import type { InputKind, Language, ScanTask } from "@/lib/types";
import { SAMPLES } from "@/lib/samples";
import { requestScan } from "@/lib/store";
import { LANGUAGE_LABEL } from "@/lib/engine/language";
import { Code2, Globe, Upload, Play, Loader2, Sparkles } from "lucide-react";

const PHASES = ["目标理解", "程序分析", "漏洞验证", "漏洞评估", "报告生成"];

export function InputPanel({ onResult }: { onResult: (task: ScanTask, animate: boolean) => void }) {
  const [kind, setKind] = useState<InputKind>("code");
  const [code, setCode] = useState("");
  const [filename, setFilename] = useState("snippet.py");
  const [language, setLanguage] = useState<Language | "auto">("auto");
  const [target, setTarget] = useState("");
  const [loading, setLoading] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadSample = (id: string) => {
    const s = SAMPLES.find((x) => x.id === id);
    if (!s) return;
    setError("");
    if (s.inputKind === "code") {
      setKind("code");
      setCode(s.payload);
      setFilename(s.filename || "snippet.txt");
      setLanguage(s.language || "auto");
    } else {
      setKind("network");
      setTarget(s.payload);
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCode(text);
    setFilename(file.name);
    setLanguage("auto");
  };

  const run = async () => {
    setError("");
    const payload = kind === "code" ? code : target;
    if (!payload.trim()) {
      setError(kind === "code" ? "请输入或上传代码" : "请输入网络目标");
      return;
    }
    setLoading(true);
    setPhaseIdx(0);
    timerRef.current = setInterval(() => {
      setPhaseIdx((p) => (p + 1) % PHASES.length);
    }, 420);
    try {
      const task = await requestScan({
        inputKind: kind,
        payload,
        filename: kind === "code" ? filename : undefined,
        language: kind === "code" && language !== "auto" ? language : undefined,
      });
      // 让动画至少播放一轮，提升"智能体在思考"的观感
      await new Promise((r) => setTimeout(r, 700));
      onResult(task, true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "分析失败");
    } finally {
      if (timerRef.current) clearInterval(timerRef.current);
      setLoading(false);
    }
  };

  return (
    <div className="card p-5">
      {/* 输入方式切换 */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={() => setKind("code")}
          className={`tab flex items-center gap-2 ${
            kind === "code" ? "bg-accent text-base-900" : "bg-base-700/60 text-slate-300"
          }`}
        >
          <Code2 size={15} /> 源代码
        </button>
        <button
          onClick={() => setKind("network")}
          className={`tab flex items-center gap-2 ${
            kind === "network" ? "bg-accent text-base-900" : "bg-base-700/60 text-slate-300"
          }`}
        >
          <Globe size={15} /> 网络目标
        </button>
        <span className="ml-auto text-xs text-slate-500 flex items-center gap-1">
          <Sparkles size={12} className="text-accent" /> 模拟 AI 智能体自主挖掘
        </span>
      </div>

      {kind === "code" ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="文件名（用于语言识别）"
              className="px-3 py-1.5 text-sm w-48"
            />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language | "auto")}
              className="px-3 py-1.5 text-sm"
            >
              <option value="auto">自动识别语言</option>
              {(Object.keys(LANGUAGE_LABEL) as Language[]).map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABEL[l]}
                </option>
              ))}
            </select>
            <button onClick={() => fileRef.current?.click()} className="btn-ghost text-sm py-1.5">
              <Upload size={14} /> 上传文件
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".py,.java,.go,.js,.jsx,.ts,.tsx,.php,.sql,.txt"
              className="hidden"
              onChange={onFile}
            />
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="// 在此粘贴 Python / Java / Go / JavaScript / PHP 代码片段..."
            spellCheck={false}
            className="w-full h-64 p-3 text-sm mono resize-y"
          />
        </div>
      ) : (
        <div className="space-y-2">
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="例如 http://example.com/user?id=1  或  192.0.2.10 22,80,6379"
            className="w-full px-3 py-2.5 text-sm mono"
          />
          <p className="text-xs text-slate-500">
            支持 URL（解析协议/路径/参数）与「主机 端口列表」形式（模拟端口与服务探测，不发起真实网络请求）。
          </p>
        </div>
      )}

      {/* 示例 */}
      <div className="mt-4">
        <div className="text-xs text-slate-500 mb-2">快速体验示例：</div>
        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <button
              key={s.id}
              onClick={() => loadSample(s.id)}
              title={s.description}
              className="text-xs px-2.5 py-1 rounded-md bg-base-700/50 hover:bg-base-600 text-slate-300 border border-base-600/50"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mt-3 text-sm text-risk-high">{error}</div>}

      {/* 执行 */}
      <div className="mt-4 flex items-center gap-3">
        <button onClick={run} disabled={loading} className="btn-primary">
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
          {loading ? "智能体分析中..." : "开始漏洞挖掘"}
        </button>
        {loading && (
          <div className="flex items-center gap-1.5 text-sm">
            {PHASES.map((p, i) => (
              <span
                key={p}
                className={`px-2 py-0.5 rounded transition-all ${
                  i === phaseIdx
                    ? "bg-accent/20 text-accent scale-105"
                    : i < phaseIdx
                    ? "text-slate-500"
                    : "text-slate-600"
                }`}
              >
                {p}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
