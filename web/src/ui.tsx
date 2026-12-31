import { ArrowDownRight, ArrowUpRight, ChevronRight, Info, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DEFINISI, KABKOTA, NAS, DKI, fmt, latest, namaWilayah, val } from "./data";

export function Card({ title, info, source, action, children, className = "" }: {
  title: ReactNode; info?: string; source?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className={`card ${className}`}>
      <div className="mb-3 flex items-start gap-2">
        <h2 className="m-0 flex-1 text-[15px] font-semibold">{title}</h2>
        {action}
        {info && DEFINISI[info] && (
          <button className="icon-btn" aria-label="Definisi indikator" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Info size={16} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {open && info && <p className="mt-0 mb-3 rounded-chip bg-inset p-2 text-sm text-ink-2">{DEFINISI[info]}</p>}
      {children}
      {source && <p className="mt-auto mb-0 pt-3 text-xs text-ink-3">{source}</p>}
    </section>
  );
}

export const Empty = ({ text = "Data tidak tersedia untuk pilihan ini." }) => (
  <p className="m-0 rounded-chip border border-dashed border-line p-3 text-sm text-ink-3">{text}</p>
);

/** Tanda, panah, dan warna diturunkan dari satu nilai yang sama. */
export function Delta({ now, before, lowerIsBetter = false, digits = 2 }: { now?: number; before?: number; lowerIsBetter?: boolean; digits?: number }) {
  if (now === undefined || before === undefined) return <span className="chip text-ink-3">belum ada pembanding</span>;
  const d = now - before;
  const good = lowerIsBetter ? d < 0 : d > 0;
  const Icon = d >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`chip ${good ? "text-up" : "text-down"}`}>
      <Icon size={13} strokeWidth={1.8} />
      {d >= 0 ? "+" : "−"}{fmt(Math.abs(d), digits)}
    </span>
  );
}

export function Status({ value, national, lowerIsBetter = false, suffix = "" }: { value?: number; national?: number; lowerIsBetter?: boolean; suffix?: string }) {
  if (value === undefined || national === undefined) return null;
  const good = lowerIsBetter ? value < national : value > national;
  return (
    <p className="m-0 text-xs text-ink-3">
      <b className={good ? "text-up" : "text-down"}>{good ? "✓ Lebih baik" : "! Lebih buruk"}</b> dari nasional ({fmt(national)}{suffix})
    </p>
  );
}

export function Stat({ label, kode, wil, suffix = "", lowerIsBetter = false, digits = 2, note }: {
  label: string; kode: string; wil: number; suffix?: string; lowerIsBetter?: boolean; digits?: number; note?: string;
}) {
  const d = latest(kode, wil);
  return (
    <Card title={label} info={kode} source={d ? `BPS · ${d.tahun}` : undefined}>
      {!d ? <Empty text={note} /> : (
        <>
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-[32px] leading-none">{fmt(d.nilai, digits)}<small className="text-[19px]">{suffix}</small></span>
            <Delta now={d.nilai} before={d.lalu} lowerIsBetter={lowerIsBetter} digits={digits} />
          </div>
          <div className="mt-2"><Status value={d.nilai} national={val(kode, NAS, d.tahun)} lowerIsBetter={lowerIsBetter} suffix={suffix} /></div>
        </>
      )}
    </Card>
  );
}

/** Batang horizontal antar kab/kota. Klik baris untuk memfilter seluruh dashboard. */
export function Ranking({ values, wil, onPick, suffix = "", digits = 2, refs = [] }: {
  values: (id: number) => number | undefined; wil: number; onPick: (id: number) => void; suffix?: string; digits?: number;
  refs?: { label: string; value?: number }[];
}) {
  const rows = KABKOTA.map((w) => ({ ...w, v: values(w.id) })).filter((r) => r.v !== undefined).sort((a, b) => b.v! - a.v!);
  if (!rows.length) return <Empty />;
  const max = Math.max(...rows.map((r) => Math.abs(r.v!)));
  return (
    <div>
      {rows.map((r) => (
        <button key={r.id} className="rank" aria-pressed={wil === r.id} onClick={() => onPick(wil === r.id ? DKI : r.id)}>
          <span className="truncate">{r.nama}</span>
          <span className="rank-track"><span style={{ width: `${(Math.abs(r.v!) / max) * 100}%`, background: r.v! < 0 ? "var(--pink)" : wil === r.id ? "var(--gold)" : "var(--teal)" }} /></span>
          <span className="text-right">{fmt(r.v, digits)}{suffix}</span>
        </button>
      ))}
      {refs.length > 0 && (
        <p className="mt-2 mb-0 text-xs text-ink-3">
          {refs.filter((r) => r.value !== undefined).map((r) => `${r.label}: ${fmt(r.value, digits)}${suffix}`).join(" · ")}
        </p>
      )}
    </div>
  );
}

export type Series = { key: string; color: string; dashed?: boolean };
const tooltipStyle = { background: "var(--bg-inset)", border: "1px solid var(--line)", borderRadius: 8, color: "var(--text-1)", fontSize: 13 };

export function Chart({ data, series, type = "bar", stacked, digits = 2, suffix = "", height = 280, summary }: {
  data: Record<string, number | string | undefined>[]; series: Series[]; type?: "bar" | "line"; stacked?: boolean;
  digits?: number; suffix?: string; height?: number; summary?: string;
}) {
  const [table, setTable] = useState(false);
  const Root = type === "bar" ? BarChart : LineChart;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm text-ink-2">{summary}</p>
        <button className="ghost" aria-pressed={table} onClick={() => setTable(!table)}>
          <Table2 size={14} strokeWidth={1.5} /> {table ? "Lihat grafik" : "Lihat tabel"}
        </button>
      </div>
      {table ? (
        <div className="overflow-auto" style={{ maxHeight: height }}>
          <table className="table">
            <thead><tr><th>Tahun</th>{series.map((s) => <th key={s.key}>{s.key}</th>)}</tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.tahun}><td>{r.tahun}</td>{series.map((s) => <td key={s.key}>{fmt(r[s.key] as number | undefined, digits)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={height}>
          <Root data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="tahun" tick={{ fill: "var(--text-3)", fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis domain={type === "line" ? ["auto", "auto"] : undefined} tick={{ fill: "var(--text-3)", fontSize: 12 }} tickLine={false} axisLine={false} width={56}
              tickFormatter={(v: number) => v.toLocaleString("id-ID")} />
            <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "var(--text-1)" }} cursor={{ fill: "var(--line)" }}
              formatter={(v) => `${fmt(Number(v), digits)}${suffix}`} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {series.map((s, i) =>
              type === "bar" ? (
                <Bar key={i} dataKey={s.key} fill={s.color} stackId={stacked ? "s" : undefined} maxBarSize={56}
                  stroke="var(--bg-card)" strokeWidth={stacked ? 2 : 0} radius={stacked ? 0 : [4, 4, 0, 0]} />
              ) : (
                <Line key={i} dataKey={s.key} stroke={s.color} strokeWidth={2} dot={{ r: 3 }} strokeDasharray={s.dashed ? "5 4" : undefined} />
              ))}
          </Root>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function LinkRow({ title, year, href }: { title: string; year: string; href: string }) {
  return (
    <a className="row" href={href} target="_blank" rel="noreferrer">
      <ChevronRight size={14} className="mt-1 shrink-0 text-teal" />
      <span className="flex-1"><span className="line-clamp-2">{title}</span><span className="text-xs text-ink-3">{year}</span></span>
      <ArrowUpRight size={14} className="shrink-0 text-ink-3" />
    </a>
  );
}

export const trend = (kode: string, wil: number, tahun: number[]) =>
  tahun.map((t) => ({
    tahun: t,
    [namaWilayah(wil)]: val(kode, wil, t),
    Indonesia: val(kode, NAS, t),
  }));
