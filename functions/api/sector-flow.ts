/// <reference types="@cloudflare/workers-types" />
// Cloudflare Pages Function: 板块资金流 API 代理
// 路由 /api/sector-flow → 本文件

const EASTMONEY_API = "http://push2.eastmoney.com/api/qt/clist/get";
const FIELDS = "f12,f14,f62,f66,f69,f72,f75,f78,f81,f84,f87,f184";

const ALLOWED_FS = new Set(["m:90+t:2", "m:90+t:3", "m:90+t:1"]);
const ALLOWED_FID = new Set(["f62", "f66", "f72", "f78", "f84", "f184"]);

export const onRequestGet: PagesFunction = async (context) => {
  const url = new URL(context.request.url);
  const fs = url.searchParams.get("fs") || "m:90+t:2";
  const fid = url.searchParams.get("fid") || "f62";
  const po = url.searchParams.get("po") === "0" ? "0" : "1";
  const pz = Math.min(Math.max(Number(url.searchParams.get("pz")) || 80, 1), 200);

  if (!ALLOWED_FS.has(fs)) {
    return new Response(JSON.stringify({ error: "无效的板块类型" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
  if (!ALLOWED_FID.has(fid)) {
    return new Response(JSON.stringify({ error: "无效的排序字段" }), {
      status: 400,
      headers: { "content-Type": "application/json" },
    });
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
    const res = await fetch(`${EASTMONEY_API}?${params}`, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cf: { cacheTtl: 30, cacheEverything: true },
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ error: "上游请求失败" }), {
        status: 502,
        headers: { "content-type": "application/json" },
      });
    }

    let text = await res.text();
    const jsonMatch = text.match(/^\w+\(([\s\S]*)\);?$/);
    if (jsonMatch) text = jsonMatch[1];
    const json = JSON.parse(text);

    return new Response(JSON.stringify(json), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "未知错误";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }
};
