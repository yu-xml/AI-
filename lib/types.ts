// 平台核心类型定义

/** 漏洞严重等级 */
export type Severity = "high" | "medium" | "low" | "info";

/** 可利用性等级 */
export type Exploitability = "high" | "medium" | "low";

/** 输入类型 */
export type InputKind = "code" | "network";

/** 支持的编程语言 */
export type Language =
  | "python"
  | "java"
  | "go"
  | "javascript"
  | "php"
  | "sql"
  | "generic";

/** 漏洞类别（与 OWASP / CNCERT 场景对应） */
export type VulnCategory =
  | "sql_injection"
  | "xss"
  | "command_injection"
  | "path_traversal"
  | "broken_access_control"
  | "ssrf"
  | "hardcoded_secret"
  | "weak_crypto"
  | "insecure_deserialization"
  | "open_redirect"
  | "sensitive_data_exposure"
  | "missing_security_header";

/** 单条漏洞发现 */
export interface Finding {
  id: string;
  category: VulnCategory;
  /** 漏洞中文名 */
  title: string;
  severity: Severity;
  exploitability: Exploitability;
  /** 置信度 0-100 */
  confidence: number;
  cwe: string;
  owasp: string;
  /** 漏洞位置：文件 / 端点 + 行号 */
  location: {
    file?: string;
    line?: number;
    endLine?: number;
    endpoint?: string;
    snippet?: string;
  };
  /** 漏洞描述 */
  description: string;
  /** 利用条件 */
  exploitConditions: string[];
  /** 复现场景描述（步骤） */
  reproduction: string[];
  /** 影响范围 */
  impact: string;
  /** 修复建议 */
  remediation: string[];
  /** 触发该发现的证据（命中的代码 / 指纹） */
  evidence: string;
}

/** Agent 分析阶段 */
export interface AgentStep {
  phase: "目标理解" | "程序分析" | "漏洞验证" | "漏洞评估" | "报告生成";
  title: string;
  detail: string;
  status: "done";
  /** 该阶段产出的关键指标 */
  metric?: string;
}

/** 一次完整扫描任务 */
export interface ScanTask {
  id: string;
  createdAt: string;
  inputKind: InputKind;
  /** 任务名称（文件名 / 目标地址） */
  target: string;
  language?: Language;
  /** 原始输入（代码内容或目标描述） */
  rawInput: string;
  findings: Finding[];
  agentTrace: AgentStep[];
  stats: {
    total: number;
    high: number;
    medium: number;
    low: number;
    info: number;
    /** 综合风险评分 0-100 */
    riskScore: number;
    /** 引擎耗时（毫秒，模拟） */
    durationMs: number;
    /** 是否调用了 LLM 深度分析 */
    llmAssisted: boolean;
  };
}

/** 漏洞类别的展示元信息 */
export interface CategoryMeta {
  category: VulnCategory;
  label: string;
  color: string;
  icon: string;
}
