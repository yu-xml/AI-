import type { VulnCategory, CategoryMeta, Severity, Exploitability } from "./types";

/** 漏洞类别元信息表（用于 UI 展示、图表配色、筛选） */
export const CATEGORY_META: Record<VulnCategory, CategoryMeta> = {
  sql_injection: { category: "sql_injection", label: "SQL 注入", color: "#f43f5e", icon: "database" },
  xss: { category: "xss", label: "跨站脚本 (XSS)", color: "#fb923c", icon: "code" },
  command_injection: { category: "command_injection", label: "命令注入", color: "#ef4444", icon: "terminal" },
  path_traversal: { category: "path_traversal", label: "路径遍历", color: "#a855f7", icon: "folder-tree" },
  broken_access_control: { category: "broken_access_control", label: "未授权访问 / 越权", color: "#eab308", icon: "lock-open" },
  ssrf: { category: "ssrf", label: "服务端请求伪造 (SSRF)", color: "#06b6d4", icon: "globe" },
  hardcoded_secret: { category: "hardcoded_secret", label: "硬编码凭证", color: "#ec4899", icon: "key" },
  weak_crypto: { category: "weak_crypto", label: "弱加密 / 弱哈希", color: "#8b5cf6", icon: "shield-off" },
  insecure_deserialization: { category: "insecure_deserialization", label: "不安全反序列化", color: "#f59e0b", icon: "package-open" },
  open_redirect: { category: "open_redirect", label: "开放重定向", color: "#14b8a6", icon: "external-link" },
  sensitive_data_exposure: { category: "sensitive_data_exposure", label: "敏感信息泄露", color: "#f97316", icon: "eye" },
  missing_security_header: { category: "missing_security_header", label: "安全响应头缺失", color: "#64748b", icon: "file-warning" },
};

export const SEVERITY_META: Record<Severity, { label: string; color: string; weight: number }> = {
  high: { label: "高危", color: "#f43f5e", weight: 10 },
  medium: { label: "中危", color: "#f59e0b", weight: 5 },
  low: { label: "低危", color: "#22c55e", weight: 2 },
  info: { label: "提示", color: "#64748b", weight: 1 },
};

export const EXPLOITABILITY_META: Record<Exploitability, { label: string; color: string }> = {
  high: { label: "易利用", color: "#f43f5e" },
  medium: { label: "中等", color: "#f59e0b" },
  low: { label: "较难", color: "#22c55e" },
};

export const ALL_CATEGORIES = Object.keys(CATEGORY_META) as VulnCategory[];
