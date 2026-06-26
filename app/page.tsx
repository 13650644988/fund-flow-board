"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// ===== 类型 =====
type Sector = {
  code: string;
  name: string;
  mainNet: number;
  hugeNet: number;
  bigNet: number;
  midNet: number;
  smallNet: number;
  mainPct: number;
};

// 字段映射
const FIELD_MAP: Record<string, keyof Sector> = {
  f12: "code",
  f14: "name",
  f62: "mainNet",
  f66: "hugeNet",
  f72: "bigNet",
  f78: "midNet",
  f84: "smallNet",
  f184: "mainPct",
};

const TABS = [
  { label: "行业板块", fs: "m:90+t:2" },
  { label: "概念板块", fs: "m:90+t:3" },
  { label: "地域板块", fs: "m:90+t:1" },
];

const SORT_COLS = [
  { field: "f62", label: "主力净流入" },
  { field: "f66", label: "超大单净流入" },
  { field: "f72", label: "大单净流入" },
  { field: "f78", label: "中单净流入" },
  { field: "f84", label: "小单净流入" },
  { field: "f184", label: "主力净流入占比" },
] as const;

const REFRESH_INTERVAL = 60;

// ===== 工具函数 =====
function fmtYi(v: number): string {
  const yi = v / 1e8;
  return (yi >= 0 ? "+" : "") + yi.toFixed(2);
}
function fmtPct(v: number): string {
  return (v >= 0 ? "+" : "") + v.toFixed(2) + "%";
}
function upDown(v: number) {
  return v >= 0 ? "text-up" : "text-down";
}

export default function Page() {
  const [data, setData] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentFs, setCurrentFs] = useState("m:90+t:2");
  const [sortField, setSortField] = useState<string>("f62");
  const [sortDesc, setSortDesc] = useState(true);
  const [search, setSearch] = useState("");
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL);
  const [updateTime, setUpdateTime] = useState<string>("");
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        fs: currentFs,
        fid: sortField,
        po: sortDesc ? "1" : "0",
        pz: "80",
      });
      const res = await fetch(`/api/sector-flow?${params}`, { cache: "no-store" });
      if (!res.ok) throw new Error("请求失败");
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      const list: Sector[] = (json.data?.diff || []).map((item: Record<string, number | string>) => {
        const obj: Record<string, number | string> = {};
        for (const [fk, name] of Object.entries(FIELD_MAP)) {
          obj[name] = (item[fk] as number) || 0;
        }
        return obj as unknown as Sector;
      });
      setData(list);
      setUpdateTime(new Date().toLocaleTimeString("zh-CN"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "未知错误");
    } finally {
      setLoading(false);
      loadingRef.current = false;
      setCountdown(REFRESH_INTERVAL);
    }
  }, [currentFs, sortField, sortDesc]);

  // 初始加载 + 依赖变化重新加载
  useEffect(() => {
    load();
  }, [load]);

  // 倒计时自动刷新
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          load();
          return REFRESH_INTERVAL;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [load]);

  // 前端二次排序（保险，API 已排序）
  const sorted = useMemo(() => {
    const prop = FIELD_MAP[sortField] as keyof Sector;
    return [...data].sort((a, b) =>
      sortDesc ? (b[prop] as number) - (a[prop] as number) : (a[prop] as number) - (b[prop] as number)
    );
  }, [data, sortField, sortDesc]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? sorted.filter((d) => d.name.toLowerCase().includes(q)) : sorted;
  }, [sorted, search]);

  // 汇总
  const summary = useMemo(() => {
    if (!data.length) return null;
    const sum = (sel: (d: Sector) => number) => data.reduce((s, d) => s + sel(d), 0);
    const inflowCount = data.filter((d) => d.mainNet > 0).length;
    return {
      main: sum((d) => d.mainNet),
      huge: sum((d) => d.hugeNet),
      big: sum((d) => d.bigNet),
      mid: sum((d) => d.midNet),
      small: sum((d) => d.smallNet),
      inflowCount,
      total: data.length,
    };
  }, [data]);

  const maxAbs = useMemo(
    () => Math.max(...sorted.map((d) => Math.abs(d.mainNet)), 1),
    [sorted]
  );

  function toggleSort(field: string) {
    if (sortField === field) {
      setSortDesc((d) => !d);
    } else {
      setSortField(field);
      setSortDesc(true);
    }
  }

  return (
    <div>
      {/* 顶栏 */}
      <header className="sticky top-0 z-50 border-b border-border bg-gradient-to-r from-[#0f1923] to-[#162033] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-semibold sm:text-xl">
            🧭 <span className="text-accent">基金板块</span> 资金流入面板
          </h1>
          <div className="flex items-center gap-3 text-xs sm:gap-4 sm:text-sm">
            <span className="flex items-center gap-1.5">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  error ? "bg-down" : loading ? "bg-yellow-500 animate-pulse" : "bg-down"
                }`}
                style={!error && !loading ? { background: "var(--color-down)", boxShadow: "0 0 6px #22c55e80" } : error ? { background: "var(--color-up)", boxShadow: "0 0 6px #ef444480" } : undefined}
              />
              <span className="text-dim">{error ? "连接失败" : loading ? "加载中..." : "已连接"}</span>
            </span>
            <span className="text-muted">
              刷新倒计时 <b className="font-semibold text-normal">{countdown}</b>s
            </span>
            {updateTime && <span className="hidden text-muted sm:inline">{updateTime}</span>}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {error && (
          <div className="mb-4 rounded-lg border border-up/30 bg-up/10 px-4 py-3 text-sm text-up">
            ❌ {error}，将在倒计时结束后重试…
          </div>
        )}

        {/* 汇总卡片 */}
        {summary && (
          <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <SummaryCard label="主力净流入合计" value={fmtYi(summary.main)} unit="亿" sub={`覆盖 ${summary.total} 个板块`} positive={summary.main >= 0} />
            <SummaryCard label="超大单净流入" value={fmtYi(summary.huge)} unit="亿" positive={summary.huge >= 0} />
            <SummaryCard label="大单净流入" value={fmtYi(summary.big)} unit="亿" positive={summary.big >= 0} />
            <SummaryCard label="中单净流入" value={fmtYi(summary.mid)} unit="亿" positive={summary.mid >= 0} />
            <SummaryCard label="小单净流入" value={fmtYi(summary.small)} unit="亿" positive={summary.small >= 0} />
            <SummaryCard label="净流入板块" value={`${summary.inflowCount}`} unit={`/ ${summary.total}`} sub={`占比 ${((summary.inflowCount / summary.total) * 100).toFixed(1)}%`} positive />
          </div>
        )}

        {/* 切换 + 搜索 */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {TABS.map((t) => (
              <button
                key={t.fs}
                onClick={() => setCurrentFs(t.fs)}
                className={`rounded-md border px-4 py-1.5 text-sm transition ${
                  currentFs === t.fs
                    ? "border-accent bg-[#1e3a5f] text-accent"
                    : "border-border text-dim hover:border-accent hover:text-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 搜索板块名称..."
            className="w-60 rounded-lg border border-border bg-card px-3.5 py-2 text-sm outline-none transition focus:border-accent"
          />
        </div>

        {/* 表格 */}
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#0f172a]">
                  <th className="w-10 px-3 py-2.5 text-center text-xs font-medium text-dim">#</th>
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-dim whitespace-nowrap">板块名称</th>
                  {SORT_COLS.map((col) => (
                    <th
                      key={col.field}
                      onClick={() => toggleSort(col.field)}
                      className="cursor-pointer select-none px-3 py-2.5 text-right text-xs font-medium text-dim whitespace-nowrap transition hover:text-normal"
                    >
                      {col.label}
                      {sortField === col.field && (
                        <span className="ml-1 text-accent">{sortDesc ? "▼" : "▲"}</span>
                      )}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-left text-xs font-medium text-dim">资金柱</th>
                </tr>
              </thead>
              <tbody>
                {loading && filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-16 text-center text-dim">
                      <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent" />
                      数据加载中...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-12 text-center text-dim">
                      没有匹配的板块
                    </td>
                  </tr>
                ) : (
                  filtered.map((d, i) => {
                    const width = Math.min((Math.abs(d.mainNet) / maxAbs) * 100, 100);
                    return (
                      <tr key={d.code} className="transition hover:bg-border/20">
                        <td className={`px-3 py-2 text-center text-xs ${i < 3 ? "font-bold text-yellow-500" : "text-muted"}`}>{i + 1}</td>
                        <td className="px-3 py-2 font-medium whitespace-nowrap text-bright">{d.name}</td>
                        <td className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${upDown(d.mainNet)}`}>{fmtYi(d.mainNet)} 亿</td>
                        <td className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${upDown(d.hugeNet)}`}>{fmtYi(d.hugeNet)} 亿</td>
                        <td className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${upDown(d.bigNet)}`}>{fmtYi(d.bigNet)} 亿</td>
                        <td className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${upDown(d.midNet)}`}>{fmtYi(d.midNet)} 亿</td>
                        <td className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${upDown(d.smallNet)}`}>{fmtYi(d.smallNet)} 亿</td>
                        <td className={`px-3 py-2 text-right tabular-nums whitespace-nowrap ${upDown(d.mainPct)}`}>{fmtPct(d.mainPct)}</td>
                        <td className="w-32 px-3 py-2">
                          <div className="h-4 w-28 overflow-hidden rounded bg-border">
                            <div
                              className={`h-full rounded transition-[width] duration-500 ${d.mainNet >= 0 ? "bg-gradient-to-r from-up to-red-400" : "bg-gradient-to-r from-down to-green-400"}`}
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <footer className="py-6 text-center text-xs text-muted">
          数据来源：东方财富 · 仅供参考，不构成投资建议 · 自动刷新间隔 60 秒
        </footer>
      </main>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  unit,
  sub,
  positive,
}: {
  label: string;
  value: string;
  unit?: string;
  sub?: string;
  positive: boolean;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-1.5 text-xs text-dim">{label}</div>
      <div className={`text-2xl font-bold tabular-nums ${positive ? "text-up" : "text-down"}`}>
        {value}
        {unit && <span className="ml-1 text-xs font-normal opacity-70">{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}
