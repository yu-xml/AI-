"use client";

import { useCallback, useEffect, useState } from "react";
import type { ScanTask } from "./types";
import { SAMPLES } from "./samples";

const KEY = "avh_history_v1";
const SEED_FLAG = "avh_seeded_v1";

function read(): ScanTask[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ScanTask[]) : [];
  } catch {
    return [];
  }
}

function write(tasks: ScanTask[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(tasks));
  } catch {
    /* 配额超限时忽略 */
  }
}

/** 调用后端 Agent 执行一次扫描 */
export async function requestScan(body: {
  inputKind: "code" | "network";
  payload: string;
  filename?: string;
  language?: string;
}): Promise<ScanTask> {
  const res = await fetch("/api/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "扫描失败");
  return data.task as ScanTask;
}

/** 首次访问时，通过真实分析管线生成演示历史数据（按日期回填以形成趋势） */
async function seedHistory(): Promise<ScanTask[]> {
  const picks = ["py-flask", "js-node", "java-jdbc", "php-classic", "net-ports", "net-http"];
  const daysAgo = [9, 7, 5, 3, 1, 0];
  const out: ScanTask[] = [];
  for (let i = 0; i < picks.length; i++) {
    const s = SAMPLES.find((x) => x.id === picks[i]);
    if (!s) continue;
    try {
      const task = await requestScan({
        inputKind: s.inputKind,
        payload: s.payload,
        filename: s.filename,
        language: s.language,
      });
      const d = new Date();
      d.setDate(d.getDate() - daysAgo[i]);
      d.setHours(9 + i, 20 + i * 5, 0, 0);
      task.createdAt = d.toISOString();
      out.push(task);
    } catch {
      /* 忽略单条失败 */
    }
  }
  return out.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export function useHistory() {
  const [tasks, setTasks] = useState<ScanTask[]>([]);
  const [ready, setReady] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const existing = read();
    if (existing.length > 0 || localStorage.getItem(SEED_FLAG)) {
      setTasks(existing);
      setReady(true);
      return;
    }
    // 首次访问：播种演示数据
    setSeeding(true);
    seedHistory()
      .then((seeded) => {
        write(seeded);
        localStorage.setItem(SEED_FLAG, "1");
        setTasks(seeded);
      })
      .finally(() => {
        setSeeding(false);
        setReady(true);
      });
  }, []);

  const addTask = useCallback((task: ScanTask) => {
    setTasks((prev) => {
      const next = [task, ...prev];
      write(next);
      return next;
    });
  }, []);

  const removeTask = useCallback((id: string) => {
    setTasks((prev) => {
      const next = prev.filter((t) => t.id !== id);
      write(next);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setTasks([]);
    write([]);
  }, []);

  return { tasks, addTask, removeTask, clearAll, ready, seeding };
}
