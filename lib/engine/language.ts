import type { Language } from "../types";

/** 文件扩展名 → 语言 */
const EXT_MAP: Record<string, Language> = {
  py: "python",
  java: "java",
  go: "go",
  js: "javascript",
  jsx: "javascript",
  ts: "javascript",
  tsx: "javascript",
  mjs: "javascript",
  php: "php",
  sql: "sql",
};

/** 根据文件名 + 内容启发式判定语言 */
export function detectLanguage(filename: string, content: string): Language {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  if (EXT_MAP[ext]) return EXT_MAP[ext];

  // 内容特征启发式
  const checks: Array<[RegExp, Language]> = [
    [/^\s*(?:import|from)\s+\w+|def\s+\w+\s*\(|print\s*\(/m, "python"],
    [/package\s+main|func\s+\w+\s*\(|:=|fmt\.Print/m, "go"],
    [/public\s+class|System\.out\.println|import\s+java\./m, "java"],
    [/<\?php|\$_(?:GET|POST|REQUEST)|echo\s+\$/m, "php"],
    [/(?:const|let|var)\s+\w+\s*=|function\s*\(|=>|console\.log|require\s*\(/m, "javascript"],
    [/\b(?:SELECT|INSERT|UPDATE|DELETE)\b.*\bFROM\b|CREATE\s+TABLE/im, "sql"],
  ];
  for (const [re, lang] of checks) {
    if (re.test(content)) return lang;
  }
  return "generic";
}

export const LANGUAGE_LABEL: Record<Language, string> = {
  python: "Python",
  java: "Java",
  go: "Go",
  javascript: "JavaScript / TypeScript",
  php: "PHP",
  sql: "SQL",
  generic: "通用",
};
