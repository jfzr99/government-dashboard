import { useState } from "react";
import { DKI, KABKOTA, NAS, RILIS, SEKTOR, fmt, latest, namaWilayah, val, years } from "./data";
import { Card, Chart, Delta, Empty, LinkRow, Ranking, Status, trend } from "./ui";
import { Rincian, Wilayah, type PageProps } from "./shared";
import Scorecard from "./Scorecard";

const METRICS = [
  { kode: "IPM", label: "IPM", suffix: "", low: false, color: "var(--teal)" },
  { kode: "PDRB_G", label: "Pertumbuhan", suffix: "%", low: false, color: "var(--gold)" },
  { kode: "MSK_PCT", label: "Kemiskinan", suffix: "%", low: true, color: "var(--purple)" },
  { kode: "TPT", label: "Pengangguran", suffix: "%", low: true, color: "var(--pink)" },
  { kode: "UHH", label: "Harapan hidup", suffix: " th", low: false, color: "var(--gray)" },
];

function Ipm({ wil }: PageProps) {
  const d = latest("IPM", wil)!;
  const bars = KABKOTA.map((w) => ({ ...w, v: val("IPM", w.id, d.tahun)! })).sort((a, b) => a.v - b.v);
  const min = bars[0].v - 4, max = bars.at(-1)!.v;
  return (
    <Card title="Indeks Pembangunan Manusia" info="IPM" source={`BPS · ${d.tahun}`}
      action={<span className="chip border border-gold text-gold">{d.nilai >= 80 ? "Sangat tinggi" : "Tinggi"}</span>}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="mb-1 text-[32px] leading-none">{fmt(d.nilai)}</div>
          <Delta now={d.nilai} before={d.lalu} />
        </div>
        <div className="flex h-14 items-end gap-1" role="img" aria-label="IPM enam kabupaten/kota, dari terendah ke tertinggi">
          {bars.map((b) => (
            <span key={b.id} title={`${b.nama}: ${fmt(b.v)}`} className="w-3 rounded-t-sm"
              style={{ height: `${((b.v - min) / (max - min)) * 100}%`, background: b.id === wil ? "var(--gold)" : "var(--gray)" }} />
          ))}
        </div>
      </div>
      <div className="mt-2"><Status value={d.nilai} national={val("IPM", NAS, d.tahun)} /></div>
    </Card>
  );
}

/** Setengah lingkaran: tiga sektor terbesar + lainnya. */
function Gauge() {
  const tahun = 2025;
  const total = SEKTOR.reduce((a, s) => a + s.v[tahun], 0);
  const top = [...SEKTOR].sort((a, b) => b.v[tahun] - a.v[tahun]).slice(0, 3);
  const colors = ["var(--teal)", "var(--gold)", "var(--purple)"];
  const short = ["Perdagangan", "Industri", "Keuangan"];
  const parts = [...top.map((s, i) => ({ name: s.nama, v: s.v[tahun], c: colors[i] })),
    { name: "Sektor lainnya", v: total - top.reduce((a, s) => a + s.v[tahun], 0), c: "var(--gray)" }];
  const [hover, setHover] = useState<number | null>(null);
  let start = 0;
  return (
    <Card title="Struktur ekonomi" source={`PDRB harga berlaku ${tahun}, angka sangat sementara · provinsi`}>
      <svg viewBox="0 0 200 110" className="w-full" role="img" aria-label="Porsi sektor terhadap PDRB">
        {parts.map((p, i) => {
          const share = (p.v / total) * 100;
          const offset = start;
          start += share;
          return (
            <path key={p.name} d="M 15 100 A 85 85 0 0 1 185 100" pathLength={100} fill="none" stroke={p.c}
              strokeWidth={hover === i ? 19 : 14} strokeDasharray={`${share - 0.6} 100`} strokeDashoffset={-offset}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ transition: "stroke-width 150ms" }}>
              <title>{`${p.name}: ${fmt(share, 1)}%`}</title>
            </path>
          );
        })}
        <text x="100" y="82" textAnchor="middle" fill="var(--text-1)" fontSize="23">
          {hover === null ? `Rp${fmt(total / 1000, 0)} T` : `${fmt((parts[hover].v / total) * 100, 1)}%`}
        </text>
        <text x="100" y="100" textAnchor="middle" fill="var(--text-3)" fontSize="9">
          {hover === null ? "Total PDRB" : ["Perdagangan", "Industri", "Keuangan", "Lainnya"][hover]}
        </text>
      </svg>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {top.map((s, i) => {
          const share = (s.v[tahun] / total) * 100;
          return (
            <div key={s.nama} className="tile" title={s.nama} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <div className="flex items-center gap-1 text-[11px] text-ink-2"><i className="h-3 w-[3px]" style={{ background: colors[i] }} />{short[i]}</div>
              <div className="text-base">{fmt(share, 1)}%</div>
              <div className="text-xs text-ink-3">Rp{fmt(s.v[tahun] / 1000, 0)} T</div>
              <div className="relative mt-2 h-[2px] bg-line">
                <i className="absolute inset-y-0 left-0" style={{ width: `${share}%`, background: colors[i] }} />
                <i className="absolute -top-[3px] border-x-4 border-t-4 border-x-transparent border-t-ink-2" style={{ left: `calc(${share}% - 4px)` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function KeyTiles({ wil, onMetric }: PageProps & { onMetric: (i: number) => void }) {
  return (
    <Card title="Indikator kunci" className="flex-1" source="Panah: perubahan dari tahun lalu. Klik kotak untuk melihat tren.">
      <div className="grid flex-1 grid-cols-2 gap-2">
        {METRICS.slice(1).map((m, i) => {
          const d = latest(m.kode, wil);
          return (
            <button key={m.kode} className="tile text-left" onClick={() => onMetric(i + 1)}>
              <div className="text-sm text-ink-2">{m.label}</div>
              <div className="my-1 text-xl">{fmt(d?.nilai)}<small className="text-xs">{m.suffix}</small></div>
              <Delta now={d?.nilai} before={d?.lalu} lowerIsBetter={m.low} />
              <div className="mt-2">
                <Status value={d?.nilai} national={d && val(m.kode, NAS, d.tahun)} lowerIsBetter={m.low} suffix={m.suffix} />
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

export default function Ringkasan({ wil, setWil }: PageProps) {
  const [active, setActive] = useState(0);
  const m = METRICS[active];
  const tahun = years(m.kode, wil);
  const nama = namaWilayah(wil);
  const d = latest(m.kode, wil);
  const nas = d && val(m.kode, NAS, d.tahun);
  const summary = d && nas !== undefined
    ? `${nama} ${fmt(d.nilai)}${m.suffix}, nasional ${fmt(nas)}${m.suffix} (${d.tahun}).`
    : undefined;

  return (
    <>
    <Scorecard wil={wil} setWil={setWil} />
    <div className="layout">
      <div className="stack" style={{ gridArea: "left" }}>
        <Ipm wil={wil} setWil={setWil} />
        <Gauge />
        <KeyTiles wil={wil} setWil={setWil} onMetric={setActive} />
      </div>

      <section className="card" style={{ gridArea: "center" }}>
        <div className="tabs" role="tablist" aria-label="Pilih metrik">
          {METRICS.map((x, i) => {
            const v = latest(x.kode, wil);
            return (
              <button key={x.kode} role="tab" aria-selected={i === active} className="tab" onClick={() => setActive(i)}>
                <span className="flex items-center gap-1.5 text-[13px] whitespace-nowrap text-ink-2"><i className="h-4 w-[3px]" style={{ background: x.color }} />{x.label}</span>
                <span className="mt-2 block text-xl">{fmt(v?.nilai)}<small className="text-sm">{x.suffix}</small></span>
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          {tahun.length ? (
            <Chart height={260} data={trend(m.kode, wil, tahun)} suffix={m.suffix} summary={summary}
              series={[{ key: nama, color: m.color === "var(--gray)" ? "var(--teal)" : m.color }, { key: "Indonesia", color: "var(--gray)" }]} />
          ) : <Empty />}
        </div>
        {d && (
          <div className="mt-4 border-t border-line pt-3">
            <h2 className="m-0 mb-1 text-[15px] font-semibold">{m.label} per wilayah, {d.tahun}</h2>
            <Ranking values={(id) => val(m.kode, id, d.tahun)} wil={wil} onPick={setWil} suffix={m.suffix} />
          </div>
        )}
        <p className="mt-auto mb-0 pt-3 text-xs text-ink-3">Sumber: BPS. Angka nasional belum lengkap untuk semua tahun; yang kosong tidak digambar.</p>
      </section>

      <div className="stack" style={{ gridArea: "right" }}>
        <Rincian />
        <School />
        <Wilayah wil={wil} setWil={setWil} />
      </div>
      <Card title={<><span className="badge bg-teal">{RILIS.length}</span>Rilis sumber</>} className="releases">
        <div className="flex flex-1 flex-wrap gap-2">{RILIS.map((r) => <LinkRow key={r.url} title={r.judul} year={r.tahun} href={r.url} />)}</div>
      </Card>
    </div>
    </>
  );
}

function School() {
  const d = latest("APS_16_18", DKI)!;
  const ticks = 40;
  return (
    <Card title="Partisipasi sekolah 16–18" info="APS_16_18" source={`BPS · ${d.tahun} · provinsi`}>
      <div className="flex items-baseline justify-between">
        <span className="text-[32px] leading-none">{fmt(d.nilai)}<small className="text-[19px]">%</small></span>
        <Delta now={d.nilai} before={d.lalu} />
      </div>
      <div className="mt-3 flex h-5 gap-[2px]" aria-hidden>
        {Array.from({ length: ticks }, (_, i) => (
          <i key={i} className="flex-1 rounded-[1px]" style={{ background: i < Math.round((d.nilai / 100) * ticks) ? "var(--teal)" : "var(--bg-inset)" }} />
        ))}
      </div>
    </Card>
  );
}
