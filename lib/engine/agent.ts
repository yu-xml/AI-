import type { AgentStep, Finding, InputKind, Language, ScanTask } from "../types";
import { detectInCode } from "./detect";
import { detectLanguage, LANGUAGE_LABEL } from "./language";
import { scanNetwork } from "./network";
import { llmReview, getLlmConfig } from "./llm";

function computeStats(findings: Finding[]) {
  const high = findings.filter((f) => f.severity === "high").length;
  const medium = findings.filter((f) => f.severity === "medium").length;
  const low = findings.filter((f) => f.severity === "low").length;
  const info = findings.filter((f) => f.severity === "info").length;
  const raw = high * 25 + medium * 12 + low * 4 + info * 1;
  const riskScore = Math.min(100, raw);
  return { total: findings.length, high, medium, low, info, riskScore };
}

let taskCounter = 0;
function genTaskId(): string {
  taskCounter = (taskCounter + 1) % 100000;
  return `task-${Date.now().toString(36)}-${taskCounter}`;
}

export interface RunScanInput {
  inputKind: InputKind;
  /** 代码内容 或 网络目标 */
  payload: string;
  /** 代码场景的文件名（用于语言识别） */
  filename?: string;
  /** 代码场景显式指定语言（可选） */
  language?: Language;
}

/**
 * AI 漏洞挖掘 Agent 主流程。
 * 模拟智能体自主完成：目标理解 → 程序分析 → 漏洞验证 → 漏洞评估 → 报告生成。
 */
export async function runScan(input: RunScanInput): Promise<ScanTask> {
  const start = Date.now();
  const trace: AgentStep[] = [];
  const llmCfg = getLlmConfig();

  let findings: Finding[] = [];
  let language: Language | undefined;
  let target = "";
  let networkMeta: { portsScanned: number[]; openPorts: number[] } | null = null;

  if (input.inputKind === "code") {
    const filename = input.filename || "snippet.txt";
    target = filename;
    language = input.language || detectLanguage(filename, input.payload);

    // 阶段 1：目标理解
    const loc = input.payload.split(/\r?\n/).length;
    trace.push({
      phase: "目标理解",
      title: "识别输入类型与目标语言",
      detail: `判定为源代码输入，文件「${filename}」，语言识别为 ${LANGUAGE_LABEL[language]}，共 ${loc} 行。规划按数据流/危险函数维度进行静态分析。`,
      status: "done",
      metric: `${LANGUAGE_LABEL[language]} · ${loc} 行`,
    });

    // 阶段 2：程序分析
    findings = detectInCode(input.payload, { language, filename });
    trace.push({
      phase: "程序分析",
      title: "规则引擎静态扫描 + 污点启发式",
      detail: `加载适用于 ${LANGUAGE_LABEL[language]} 的检测规则，匹配危险函数与可疑模式，并结合用户输入污点源动态评估置信度。初步命中 ${findings.length} 处可疑点。`,
      status: "done",
      metric: `命中 ${findings.length} 处`,
    });
  } else {
    target = input.payload.trim();
    const result = scanNetwork(input.payload);
    findings = result.findings;
    networkMeta = { portsScanned: result.portsScanned, openPorts: result.openPorts };

    trace.push({
      phase: "目标理解",
      title: "解析网络目标与扫描范围",
      detail: `判定为网络目标输入「${target}」。解析协议、主机、路径与参数，规划端口探测 + Web 指纹 + 参数面分析。`,
      status: "done",
      metric: target,
    });
    trace.push({
      phase: "程序分析",
      title: "端口/服务探测 + Web 指纹识别（模拟）",
      detail: `探测端口 [${networkMeta.portsScanned.join(", ")}]，发现开放端口 [${networkMeta.openPorts.join(", ") || "无"}]；分析 URL 参数面与敏感路径，识别 ${findings.length} 处风险。`,
      status: "done",
      metric: `开放端口 ${networkMeta.openPorts.length} 个`,
    });
  }

  // 阶段 3：漏洞验证（可选 LLM 复核 + 置信度过滤）
  const beforeLlm = findings.length;
  if (llmCfg.enabled) {
    findings = await llmReview(findings, input.payload, language || "generic");
  }
  trace.push({
    phase: "漏洞验证",
    title: llmCfg.enabled ? "大模型深度研判 + 复现路径推理" : "规则验证 + 复现路径生成",
    detail: llmCfg.enabled
      ? `调用 ${llmCfg.model} 对 ${beforeLlm} 处命中做上下文研判，过滤误报并补全利用链。`
      : `基于命中规则的语义为每条发现生成可复现的验证步骤与利用条件（当前为离线规则模式，可通过配置 LLM_API_KEY 启用大模型深度研判）。`,
    status: "done",
    metric: `${findings.length} 处经验证`,
  });

  // 阶段 4：漏洞评估
  const stats = computeStats(findings);
  trace.push({
    phase: "漏洞评估",
    title: "可利用性评分 + 影响范围评估",
    detail: `按 CWE/OWASP 分类，对每条漏洞给出严重等级、可利用性与置信度，综合计算系统风险评分。高危 ${stats.high} · 中危 ${stats.medium} · 低危 ${stats.low}。`,
    status: "done",
    metric: `风险评分 ${stats.riskScore}/100`,
  });

  // 阶段 5：报告生成
  trace.push({
    phase: "报告生成",
    title: "标准化漏洞报告输出",
    detail: `汇总漏洞位置、利用条件、复现场景与修复建议，生成可导出（JSON/Markdown）的标准化报告。`,
    status: "done",
    metric: `${findings.length} 条发现`,
  });

  const durationMs = Math.max(1, Date.now() - start);

  return {
    id: genTaskId(),
    createdAt: new Date().toISOString(),
    inputKind: input.inputKind,
    target,
    language,
    rawInput: input.payload,
    findings,
    agentTrace: trace,
    stats: { ...stats, durationMs, llmAssisted: llmCfg.enabled },
  };
}
