import type { ScanTask, Finding } from "./types";
import { CATEGORY_META, SEVERITY_META, EXPLOITABILITY_META } from "./constants";

/** 生成单条漏洞的 Markdown 段落 */
function findingToMarkdown(f: Finding, idx: number): string {
  const sev = SEVERITY_META[f.severity].label;
  const exp = EXPLOITABILITY_META[f.exploitability].label;
  const cat = CATEGORY_META[f.category].label;
  const loc = f.location.endpoint
    ? f.location.endpoint
    : `${f.location.file ?? "-"}${f.location.line ? ":" + f.location.line : ""}`;
  return [
    `### ${idx}. ${f.title}`,
    ``,
    `| 项目 | 内容 |`,
    `| --- | --- |`,
    `| 漏洞类型 | ${cat} |`,
    `| 严重等级 | **${sev}** |`,
    `| 可利用性 | ${exp} |`,
    `| 置信度 | ${f.confidence}% |`,
    `| CWE | ${f.cwe} |`,
    `| OWASP | ${f.owasp} |`,
    `| 位置 | \`${loc}\` |`,
    ``,
    `**漏洞描述**`,
    ``,
    f.description,
    ``,
    f.location.snippet ? "**命中代码**\n\n```\n" + f.location.snippet + "\n```\n" : "",
    `**利用条件**`,
    ``,
    ...f.exploitConditions.map((c) => `- ${c}`),
    ``,
    `**复现场景**`,
    ``,
    ...f.reproduction.map((r, i) => `${i + 1}. ${r}`),
    ``,
    `**影响范围**`,
    ``,
    f.impact,
    ``,
    `**修复建议**`,
    ``,
    ...f.remediation.map((r) => `- ${r}`),
    ``,
    `---`,
    ``,
  ].join("\n");
}

/** 把一次扫描任务导出为标准化 Markdown 报告 */
export function taskToMarkdown(task: ScanTask): string {
  const d = new Date(task.createdAt);
  const header = [
    `# 漏洞挖掘报告`,
    ``,
    `> 由「AI 智能体漏洞挖掘平台」自动生成`,
    ``,
    `| 字段 | 值 |`,
    `| --- | --- |`,
    `| 任务 ID | ${task.id} |`,
    `| 生成时间 | ${d.toLocaleString("zh-CN")} |`,
    `| 输入类型 | ${task.inputKind === "code" ? "源代码" : "网络目标"} |`,
    `| 扫描目标 | ${task.target} |`,
    task.language ? `| 语言 | ${task.language} |` : "",
    `| 综合风险评分 | **${task.stats.riskScore}/100** |`,
    `| 漏洞总数 | ${task.stats.total}（高危 ${task.stats.high} / 中危 ${task.stats.medium} / 低危 ${task.stats.low} / 提示 ${task.stats.info}） |`,
    `| 分析引擎 | ${task.stats.llmAssisted ? "规则引擎 + 大模型深度研判" : "规则引擎（离线）"} |`,
    ``,
    `## 一、Agent 分析过程`,
    ``,
    ...task.agentTrace.map((s, i) => `${i + 1}. **【${s.phase}】${s.title}** — ${s.detail}`),
    ``,
    `## 二、漏洞明细`,
    ``,
  ].join("\n");

  const body = task.findings.length
    ? task.findings.map((f, i) => findingToMarkdown(f, i + 1)).join("\n")
    : "_本次扫描未发现明显漏洞。_\n";

  const footer = [
    `## 三、总体修复优先级建议`,
    ``,
    task.stats.high > 0
      ? `- **优先处置 ${task.stats.high} 个高危漏洞**：均为可直接利用且影响严重的问题，建议 24 小时内修复。`
      : `- 当前无高危漏洞。`,
    task.stats.medium > 0 ? `- 中危漏洞 ${task.stats.medium} 个：建议在版本迭代中修复。` : "",
    `- 建议将本平台规则接入 CI/CD，对每次提交进行自动化安全检查。`,
    ``,
    `_报告免责声明：本报告由模拟 AI 智能体基于规则与启发式分析生成，复现步骤仅可用于已获授权的目标。_`,
  ].join("\n");

  return header + body + footer;
}

/** 导出为结构化 JSON */
export function taskToJson(task: ScanTask): string {
  return JSON.stringify(task, null, 2);
}

/** 浏览器端触发文件下载 */
export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
