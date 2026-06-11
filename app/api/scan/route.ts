import { NextRequest, NextResponse } from "next/server";
import { runScan } from "@/lib/engine/agent";
import type { InputKind, Language } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const inputKind = body.inputKind as InputKind;
    const payload = (body.payload as string) ?? "";

    if (!payload.trim()) {
      return NextResponse.json({ error: "输入内容为空" }, { status: 400 });
    }
    if (inputKind !== "code" && inputKind !== "network") {
      return NextResponse.json({ error: "非法的输入类型" }, { status: 400 });
    }
    if (payload.length > 200_000) {
      return NextResponse.json({ error: "输入过大（上限 200KB）" }, { status: 413 });
    }

    const task = await runScan({
      inputKind,
      payload,
      filename: body.filename as string | undefined,
      language: body.language as Language | undefined,
    });

    return NextResponse.json({ task });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "未知错误";
    return NextResponse.json({ error: `分析失败：${msg}` }, { status: 500 });
  }
}
