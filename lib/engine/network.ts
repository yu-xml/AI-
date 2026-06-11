import type { Finding } from "../types";

/** 确定性字符串哈希，保证同一目标扫描结果稳定、不同目标结果各异 */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

interface ParsedTarget {
  raw: string;
  scheme: string;
  host: string;
  path: string;
  query: string;
  explicitPorts: number[];
}

function parseTarget(input: string): ParsedTarget {
  const raw = input.trim();
  let scheme = "";
  let rest = raw;
  const schemeMatch = raw.match(/^(\w+):\/\//);
  if (schemeMatch) {
    scheme = schemeMatch[1].toLowerCase();
    rest = raw.slice(schemeMatch[0].length);
  }
  // 端口列表：支持 "host 22,80,443" 或 "host:8080"
  const portsFromList = (raw.match(/(?:\b|:)(\d{2,5}(?:\s*,\s*\d{2,5})*)\s*$/)?.[1] ?? "")
    .split(",")
    .map((p) => parseInt(p.trim(), 10))
    .filter((p) => p > 0 && p < 65536);
  const [hostPart, queryPart = ""] = rest.split("?");
  const slash = hostPart.indexOf("/");
  const hostAndPort = slash >= 0 ? hostPart.slice(0, slash) : hostPart.replace(/\s+\d.*$/, "");
  const path = slash >= 0 ? hostPart.slice(slash) : "/";
  const host = hostAndPort.split(":")[0].split(" ")[0];
  const inlinePort = hostAndPort.split(":")[1];
  const explicitPorts = portsFromList.length
    ? portsFromList
    : inlinePort
    ? [parseInt(inlinePort, 10)]
    : [];
  return { raw, scheme: scheme || "http", host, path, query: queryPart, explicitPorts };
}

let netCounter = 0;
function nid(): string {
  netCounter = (netCounter + 1) % 100000;
  return `NET-${Date.now().toString(36)}-${netCounter}`;
}

/** 已知高危服务端口指纹库（模拟服务探测） */
const PORT_SERVICES: Record<number, Partial<Finding> & { service: string }> = {
  6379: {
    service: "Redis",
    category: "broken_access_control",
    title: "未授权访问：Redis 端口对外开放且无认证",
    severity: "high",
    exploitability: "high",
    confidence: 85,
    cwe: "CWE-306",
    owasp: "A01:2021 - Broken Access Control",
    description: "探测到 6379/Redis 端口开放，默认无密码认证。攻击者可直接读写数据，甚至写入 SSH 公钥/计划任务获取主机权限。",
    impact: "缓存/会话数据泄露与篡改，可能进一步 getshell 控制服务器。",
    remediation: ["配置 requirepass 强口令", "绑定内网地址、用防火墙限制来源", "开启 protected-mode"],
  },
  27017: {
    service: "MongoDB",
    category: "broken_access_control",
    title: "未授权访问：MongoDB 无认证暴露",
    severity: "high",
    exploitability: "high",
    confidence: 84,
    cwe: "CWE-306",
    owasp: "A01:2021 - Broken Access Control",
    description: "探测到 27017/MongoDB 开放且未启用鉴权，可被任意连接读取/删除数据库。",
    impact: "数据库全量数据泄露、被勒索删除。",
    remediation: ["启用 authorization 鉴权", "限制绑定地址与来源 IP"],
  },
  9200: {
    service: "Elasticsearch",
    category: "broken_access_control",
    title: "未授权访问：Elasticsearch 接口暴露",
    severity: "high",
    exploitability: "medium",
    confidence: 80,
    cwe: "CWE-306",
    owasp: "A01:2021 - Broken Access Control",
    description: "9200/Elasticsearch 对外开放且无认证，_search/_cat 接口可直接读取索引数据。",
    impact: "全文索引中的敏感数据泄露。",
    remediation: ["启用 X-Pack/Security 鉴权", "前置网关与 IP 白名单"],
  },
  3306: {
    service: "MySQL",
    category: "sensitive_data_exposure",
    title: "数据库端口暴露：MySQL 直接对公网开放",
    severity: "medium",
    exploitability: "medium",
    confidence: 72,
    cwe: "CWE-668",
    owasp: "A05:2021 - Security Misconfiguration",
    description: "3306/MySQL 对公网开放，增加了暴力破解与已知漏洞利用面。",
    impact: "弱口令爆破可致数据库失陷。",
    remediation: ["数据库仅监听内网", "强口令 + 来源 IP 限制"],
  },
  21: {
    service: "FTP",
    category: "broken_access_control",
    title: "FTP 服务暴露：可能允许匿名登录",
    severity: "medium",
    exploitability: "medium",
    confidence: 68,
    cwe: "CWE-287",
    owasp: "A07:2021 - Identification and Authentication Failures",
    description: "21/FTP 开放，若允许匿名（anonymous）登录可读取/上传文件。",
    impact: "文件泄露或被上传恶意文件。",
    remediation: ["禁用匿名登录", "改用 SFTP 并限制来源"],
  },
  8080: {
    service: "HTTP-Alt / 管理后台",
    category: "broken_access_control",
    title: "管理端口暴露：8080 疑似管理/调试后台",
    severity: "medium",
    exploitability: "medium",
    confidence: 60,
    cwe: "CWE-749",
    owasp: "A05:2021 - Security Misconfiguration",
    description: "8080 端口常用于应用管理/调试后台（如 Tomcat Manager、actuator），暴露后易被未授权访问。",
    impact: "管理功能被滥用，可能导致部署 WebShell。",
    remediation: ["管理端口内网化", "强认证 + IP 白名单"],
  },
};

/** 敏感路径指纹库 */
const SENSITIVE_PATHS: Array<{ re: RegExp; finding: Partial<Finding> & { name: string } }> = [
  {
    re: /\/\.git(\/|$)/i,
    finding: {
      name: ".git 源码泄露",
      category: "sensitive_data_exposure",
      title: "源码泄露：.git 目录可访问",
      severity: "high",
      exploitability: "high",
      confidence: 88,
      cwe: "CWE-538",
      owasp: "A05:2021 - Security Misconfiguration",
      description: "Web 根目录暴露 .git 目录，可用 git-dumper 还原完整源码与提交历史。",
      impact: "源码、硬编码凭证、内部逻辑全部泄露。",
      remediation: ["从 Web 根移除 .git", "Nginx/Apache 禁止访问 .git 路径"],
    },
  },
  {
    re: /\/\.env(\b|$)/i,
    finding: {
      name: ".env 配置泄露",
      category: "sensitive_data_exposure",
      title: "配置泄露：.env 文件可访问",
      severity: "high",
      exploitability: "high",
      confidence: 86,
      cwe: "CWE-538",
      owasp: "A05:2021 - Security Misconfiguration",
      description: ".env 文件可被直接下载，通常包含数据库口令、密钥等敏感配置。",
      impact: "数据库与第三方服务凭证泄露。",
      remediation: ["禁止 Web 访问 .env", "敏感配置移至密钥管理服务"],
    },
  },
  {
    re: /\/(admin|manager|phpmyadmin|actuator)(\/|$)/i,
    finding: {
      name: "管理后台暴露",
      category: "broken_access_control",
      title: "未授权访问：管理后台路径暴露",
      severity: "medium",
      exploitability: "medium",
      confidence: 65,
      cwe: "CWE-306",
      owasp: "A01:2021 - Broken Access Control",
      description: "检测到管理/监控后台路径，需确认是否存在未授权访问或弱口令。",
      impact: "管理功能被未授权使用。",
      remediation: ["后台增加强认证与 IP 白名单", "actuator 仅暴露必要端点"],
    },
  },
];

/**
 * 模拟网络扫描：基于目标特征（协议、路径、参数、端口）+ 确定性哈希
 * 生成稳定且可解释的漏洞发现。不发起真实网络请求。
 */
export function scanNetwork(input: string): { findings: Finding[]; portsScanned: number[]; openPorts: number[] } {
  const t = parseTarget(input);
  const h = hash(t.raw);
  const findings: Finding[] = [];

  const base = (extra: Partial<Finding>): Finding => ({
    id: nid(),
    category: "missing_security_header",
    title: "",
    severity: "info",
    exploitability: "low",
    confidence: 60,
    cwe: "",
    owasp: "",
    location: { endpoint: t.host + t.path },
    description: "",
    exploitConditions: [],
    reproduction: [],
    impact: "",
    remediation: [],
    evidence: "",
    ...extra,
  });

  // 1) 明文传输
  if (t.scheme === "http") {
    findings.push(
      base({
        category: "sensitive_data_exposure",
        title: "明文传输：服务使用 HTTP 而非 HTTPS",
        severity: "medium",
        exploitability: "medium",
        confidence: 80,
        cwe: "CWE-319",
        owasp: "A02:2021 - Cryptographic Failures",
        description: "目标通过 HTTP 明文传输数据，凭证与敏感信息可被中间人窃听。",
        exploitConditions: ["攻击者位于通信链路（公共 WiFi、ARP 欺骗等）"],
        impact: "登录凭证、会话 Cookie、交易数据被窃听或篡改。",
        remediation: ["全站启用 HTTPS 并配置 HSTS", "HTTP 强制 301 跳转 HTTPS"],
        reproduction: [
          `对 ${t.host} 发起 HTTP 请求并抓包（Wireshark / mitmproxy）`,
          "在登录或提交表单时观察明文参数",
          "确认凭证以明文传输",
        ],
        evidence: `scheme=http://${t.host}`,
      })
    );
  }

  // 2) 安全响应头缺失（演示中按哈希给出 1-2 项）
  const headerPool = [
    { name: "Content-Security-Policy", desc: "缺少 CSP，XSS 防护减弱" },
    { name: "Strict-Transport-Security", desc: "缺少 HSTS，存在降级到 HTTP 风险" },
    { name: "X-Frame-Options", desc: "缺少 X-Frame-Options，可被点击劫持" },
    { name: "X-Content-Type-Options", desc: "缺少 nosniff，存在 MIME 嗅探风险" },
  ];
  const hdr = headerPool[h % headerPool.length];
  findings.push(
    base({
      category: "missing_security_header",
      title: `安全响应头缺失：${hdr.name}`,
      severity: "low",
      exploitability: "low",
      confidence: 70,
      cwe: "CWE-693",
      owasp: "A05:2021 - Security Misconfiguration",
      description: `${hdr.desc}。安全响应头缺失会放大其他漏洞的危害。`,
      exploitConditions: ["配合 XSS / 点击劫持等利用"],
      impact: "降低纵深防御能力。",
      remediation: [`在反向代理或应用层补充 ${hdr.name} 响应头`],
      reproduction: [`curl -I ${t.scheme}://${t.host}${t.path}`, "检查响应头列表", `确认缺少 ${hdr.name}`],
      evidence: `missing header: ${hdr.name}`,
    })
  );

  // 3) 查询参数启发式（IDOR / 注入面）
  if (/[?&](id|uid|user_?id|account|order_?id)=/i.test("?" + t.query)) {
    findings.push(
      base({
        category: "broken_access_control",
        title: "潜在越权 (IDOR)：URL 含可枚举对象标识",
        severity: "high",
        exploitability: "medium",
        confidence: 64,
        cwe: "CWE-639",
        owasp: "A01:2021 - Broken Access Control",
        description: "URL 中携带 id/account 等对象标识，若服务端未做归属校验，则可遍历访问他人数据。",
        exploitConditions: ["标识可枚举", "缺少对象级鉴权"],
        impact: "横向越权读取/修改他人数据，金融场景风险极高。",
        remediation: ["对象级权限校验", "使用不可枚举标识"],
        reproduction: [
          `以正常用户访问 ${t.host}${t.path}?${t.query}`,
          "修改 id/account 等参数为相邻值并重放",
          "观察是否返回他人数据",
        ],
        evidence: `query=${t.query}`,
      })
    );
  }
  if (/[?&](q|search|keyword|name|redirect|url|next)=/i.test("?" + t.query)) {
    findings.push(
      base({
        category: "xss",
        title: "潜在反射型 XSS / 注入：搜索类参数回显",
        severity: "medium",
        exploitability: "medium",
        confidence: 58,
        cwe: "CWE-79",
        owasp: "A03:2021 - Injection",
        description: "搜索/关键字类参数常被直接回显到页面，存在反射型 XSS 风险，需进一步验证。",
        exploitConditions: ["参数被回显且未编码"],
        impact: "脚本注入与会话窃取。",
        remediation: ["输出编码", "配置 CSP"],
        reproduction: [
          `访问 ${t.host}${t.path} 并将参数值设为 <svg/onload=alert(1)>`,
          "观察是否在响应中原样回显并执行",
        ],
        evidence: `query=${t.query}`,
      })
    );
  }

  // 4) 敏感路径
  for (const sp of SENSITIVE_PATHS) {
    if (sp.re.test(t.path)) {
      findings.push(
        base({
          ...sp.finding,
          exploitConditions: sp.finding.exploitConditions ?? ["路径可被匿名访问"],
          reproduction: [`访问 ${t.scheme}://${t.host}${t.path}`, "确认返回敏感内容而非 403/404"],
          evidence: `path=${t.path}`,
        } as Partial<Finding>)
      );
    }
  }

  // 5) 端口扫描（显式端口 + 基于哈希的常见高危端口子集）
  const commonPorts = [21, 22, 80, 443, 3306, 6379, 8080, 9200, 27017];
  const portsScanned = Array.from(new Set([...commonPorts, ...t.explicitPorts])).sort((a, b) => a - b);
  const openPorts: number[] = [];
  for (const port of portsScanned) {
    // 显式声明的端口视为开放；其余按哈希确定性"探测"
    const isOpen = t.explicitPorts.includes(port) || hash(t.raw + ":" + port) % 100 < 30;
    if (!isOpen) continue;
    openPorts.push(port);
    const svc = PORT_SERVICES[port];
    if (svc) {
      findings.push(
        base({
          category: svc.category,
          title: svc.title,
          severity: svc.severity,
          exploitability: svc.exploitability,
          confidence: svc.confidence,
          cwe: svc.cwe,
          owasp: svc.owasp,
          location: { endpoint: `${t.host}:${port}` },
          description: svc.description,
          exploitConditions: ["端口对攻击者可达", "服务未启用强认证"],
          impact: svc.impact,
          remediation: svc.remediation as string[],
          reproduction: [
            `确认端口开放：nc -vz ${t.host} ${port}`,
            `使用对应客户端连接 ${svc.service} 服务（如 redis-cli -h ${t.host}）`,
            "验证是否无需认证即可操作数据",
          ],
          evidence: `open port ${port}/${svc.service}`,
        })
      );
    }
  }

  return { findings, portsScanned, openPorts };
}
