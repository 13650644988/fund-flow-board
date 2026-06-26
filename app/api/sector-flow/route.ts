// Serverless API 代理：转发板块资金流请求到东方财富
import { NextRequest, NextResponse } from "next/server";

const EASTMONEY_API = "http://push2.eastmoney.com/api/qt/clist/get";
const FIELDS = "f12,f14,f62,f66,f69,f72,f75,f78,f81,f84,f87,f184";

const ALLOWED_FS = new Set(["m:90+t:2", "m:90+t:3", "m:90+t:1"]);
const ALLOWED_FID = new Set(["f62", "f66", "f72", "f78", "f84", "f184"]);

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const fs = searchParams.get("fs") || "m:90+t:2";
  const fid = searchParams.get("fid") || "f62";
  const po = searchParams.get("po") === "0" ? "0" : "1"; // 1=降序 0=升序
  const pz = Math.min(Math.max(Number(searchParams.get("pz")) || 80, 1), 200);

  // 安全校验
  if (!ALLOWED_FS.has(fs)) {
    return NextResponse.json({ error: "无效的板块类型" }, { status: 400 });
  }
  if (!ALLOWED_FID.has(fid)) {
    return NextResponse.json({ error: "无效的排序字段" }, { status: 400 });
  }

  const params = new URLSearchParams({
    pn: "1",
    pz: String(pz),
    po,
    np: "1",
    fltt: "2",
    invt: "2",
    fid,
    fs,
    fields: FIELDS,
  });

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(`${EASTMONEY_API}?${params}`, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json({ error: "上游请求失败" }, { status: 502 });
    }

    // 东方财富返回 JSONP，去掉 callback 包裹
    let text = await res.text();
    // 尝试提取 JSON 部分（去掉 cb(...) ）
    const jsonMatch = text.match(/^\w+\(([\s\S]*)\);?$/);
    if (jsonMatch) {
      text = jsonMatch[1];
    }

    const json = JSON.parse(text);
    // 设置 30 秒缓存，减少重复请求
    return NextResponse.json(json, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "未知错误";
    if (msg.includes("abort")) {
      return NextResponse.json({ error: "请求超时" }, { status: 504 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
