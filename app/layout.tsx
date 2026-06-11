import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 智能体漏洞挖掘平台",
  description:
    "模拟 AI 智能体自主完成目标理解、程序分析、漏洞验证与评估，输出可复现的漏洞报告。CNCERT 场景二参赛作品。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
