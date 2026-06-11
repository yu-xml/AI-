import type { Finding, Language } from "../types";

/**
 * 大模型深度分析接口（预留扩展点）。
 *
 * 设计目标：规则引擎负责"广度召回"，LLM 负责"深度研判"——
 * 对规则命中的可疑点做上下文理解、误报过滤与利用链推理。
 *
 * 当前为离线占位实现：默认不联网。若配置了 LLM_API_KEY 环境变量，
 * 可在此处接入 Claude / OpenAI / 国产大模型的实际调用。
 */

export interface LlmConfig {
  enabled: boolean;
  provider: "anthropic" | "openai" | "custom" | "none";
  model: string;
  apiKeyPresent: boolean;
}

export function getLlmConfig(): LlmConfig {
  const key = process.env.LLM_API_KEY;
  return {
    enabled: Boolean(key),
    provider: (process.env.LLM_PROVIDER as LlmConfig["provider"]) || "none",
    model: process.env.LLM_MODEL || "claude-opus-4-8",
    apiKeyPresent: Boolean(key),
  };
}

/**
 * 对规则命中的发现做 LLM 复核（占位）。
 * 真实接入时，应把代码片段 + 命中规则作为上下文发给模型，
 * 要求其输出：是否误报、修正后的置信度、补充的利用链与修复建议。
 */
export async function llmReview(
  findings: Finding[],
  _code: string,
  _language: Language
): Promise<Finding[]> {
  const cfg = getLlmConfig();
  if (!cfg.enabled) return findings;

  // ====== 真实接入示例（伪代码，需自行补全 SDK 调用）======
  // const client = new Anthropic({ apiKey: process.env.LLM_API_KEY });
  // const prompt = buildReviewPrompt(findings, _code, _language);
  // const resp = await client.messages.create({ model: cfg.model, ... });
  // return mergeLlmVerdict(findings, parse(resp));
  // ========================================================

  // 占位：直接返回规则结果（保证离线可运行）
  return findings;
}

/** 构造发送给大模型的研判 Prompt（供真实接入复用） */
export function buildReviewPrompt(findings: Finding[], code: string, language: Language): string {
  return [
    `你是一名资深应用安全审计专家。下面是规则引擎在一段 ${language} 代码中标记的可疑漏洞点。`,
    `请逐条研判：判断是否为真实漏洞（剔除误报）、给出 0-100 置信度、补充利用链与修复建议。`,
    `仅输出 JSON 数组。`,
    ``,
    `# 代码`,
    "```" + language,
    code.slice(0, 8000),
    "```",
    ``,
    `# 规则命中点`,
    JSON.stringify(
      findings.map((f) => ({ id: f.id, rule: f.title, line: f.location.line, evidence: f.evidence })),
      null,
      2
    ),
  ].join("\n");
}
