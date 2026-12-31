import { Download } from "lucide-react";
import { useState, type ReactNode } from "react";
import { DEFINISI, DKI, IND, KABKOTA, NAS, RILIS, SEKTOR, fmt, latest, namaWilayah, val, years } from "./data";
import { Card, Chart, Empty, LinkRow, Ranking, Stat, trend } from "./ui";
import { Rincian, Wilayah, type PageProps } from "./shared";

function Layout({ kpis, children, ...p }: PageProps & { kpis: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="kpis">{kpis}</div>
      <div className="topic">
        <div className="stack min-w-0">{children}</div>
        <div className="stack"><Wilayah {...p} /><Rincian /></div>
      </div>
    </>
  );
}

function Segmented<T extends string | number>({ label, options, value, onChange }: { label: string; options: T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="segmented">
      {options.map((o) => <button key={o} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}
    </div>
  );
}

export function Ekonomi(p: PageProps) {
  const [tahun, setTahun] = useState(2025);
  const total = SEKTOR.reduce((a, s) => a + s.v[tahun], 0);
  const sorted = [...SEKTOR].sort((a, b) => b.v[2025] - a.v[2025]);
  const top = sorted.slice(0, 4);
  const names = ["Perdagangan", "Industri", "Keuangan", "Konstruksi"];
  const colors = ["var(--teal)", "var(--gold)", "var(--purple)", "var(--pink)"];
  const stacked = [2021, 2022, 2023, 2024, 2025].map((t) => {
    const all = SEKTOR.reduce((a, s) => a + s.v[t], 0);
    return {
      tahun: t,
      ...Object.fromEntries(top.map((s, i) => [names[i], s.v[t] / 1000])),
      Lainnya: (all - top.reduce((a, s) => a + s.v[t], 0)) / 1000,
    };
  });
  return (
    <Layout {...p} kpis={<>
      <Stat label="PDRB (miliar Rp)" kode="PDRB_ADHB" wil={p.wil} digits={0} />
      <Stat label="Pertumbuhan riil" kode="PDRB_G" wil={p.wil} suffix="%" />
      <Stat label="PDRB per kapita (ribu Rp)" kode="PDRBK_ADHB" wil={p.wil} digits={0} note="Pilih kabupaten/kota." />
      <Card title="Sektor terbesar" source="BPS · 2025 · provinsi">
        <div className="text-[32px] leading-none">{fmt((sorted[0].v[2025] / SEKTOR.reduce((a, s) => a + s.v[2025], 0)) * 100, 1)}<small className="text-[19px]">%</small></div>
        <p className="mt-2 mb-0 text-xs text-ink-3">{sorted[0].nama}</p>
      </Card>
    </>}>
      <Card title="PDRB menurut sektor (triliun Rp)" source="Provinsi. 2024 sementara, 2025 sangat sementara.">
        <Chart data={stacked} stacked digits={1} suffix=" T" series={[...names.map((n, i) => ({ key: n, color: colors[i] })), { key: "Lainnya", color: "var(--gray)" }]} />
      </Card>
      <Card title="Semua sektor" action={<Segmented label="Tahun" options={[2021, 2022, 2023, 2024, 2025]} value={tahun} onChange={setTahun} />}>
        <div className="max-h-72 overflow-auto">
          <table className="table">
            <thead><tr><th>Sektor</th><th>Triliun Rp</th><th>Porsi</th></tr></thead>
            <tbody>
              {[...SEKTOR].sort((a, b) => b.v[tahun] - a.v[tahun]).map((s) => (
                <tr key={s.nama}><td>{s.nama}</td><td>{fmt(s.v[tahun] / 1000, 1)}</td><td>{fmt((s.v[tahun] / total) * 100, 1)}%</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="pair">
        <Card title="Pertumbuhan per wilayah, 2025" info="PDRB_G">
          <Ranking values={(id) => val("PDRB_G", id, 2025)} wil={p.wil} onPick={p.setWil} suffix="%"
            refs={[{ label: "DKI", value: val("PDRB_G", DKI, 2025) }, { label: "Nasional", value: val("PDRB_G", NAS, 2025) }]} />
        </Card>
        <Card title="PDRB per kapita, 2025 (juta Rp)">
          <Ranking values={(id) => { const v = val("PDRBK_ADHB", id, 2025); return v === undefined ? v : v / 1000; }} wil={p.wil} onPick={p.setWil} digits={1} />
        </Card>
      </div>
    </Layout>
  );
}

export function Sosial(p: PageProps) {
  const long = years("GK", DKI);
  return (
    <Layout {...p} kpis={<>
      <Stat label="Penduduk miskin" kode="MSK_PCT" wil={p.wil} suffix="%" lowerIsBetter />
      <Stat label="Garis kemiskinan (Rp)" kode="GK" wil={p.wil} digits={0} lowerIsBetter={false} note="Hanya tersedia untuk provinsi." />
      <Stat label="Pengangguran terbuka" kode="TPT" wil={p.wil} suffix="%" lowerIsBetter />
      <Stat label="Angkatan kerja" kode="TPAK" wil={p.wil} suffix="%" />
    </>}>
      <div className="pair">
        <Card title="Penduduk miskin DKI (ribu jiwa)" source="BPS, Maret 2016–2025">
          <Chart type="line" height={220} data={long.map((t) => ({ tahun: t, "DKI Jakarta": val("MSK_JML", DKI, t) }))} series={[{ key: "DKI Jakarta", color: "var(--purple)" }]} />
        </Card>
        <Card title="Indeks kedalaman kemiskinan" info="P1" source="BPS, Maret 2016–2025">
          <Chart type="line" height={220} data={long.map((t) => ({ tahun: t, "DKI Jakarta": val("P1", DKI, t) }))} series={[{ key: "DKI Jakarta", color: "var(--gold)" }]} />
        </Card>
      </div>
      <div className="pair">
        {([["MSK_PCT", "Kemiskinan per wilayah, 2025"], ["TPT", "Pengangguran per wilayah, 2025"], ["TPAK", "Angkatan kerja per wilayah, 2025"]] as const).map(([k, t]) => (
          <Card key={k} title={t} info={k}>
            <Ranking values={(id) => val(k, id, 2025)} wil={p.wil} onPick={p.setWil} suffix="%"
              refs={[{ label: "DKI", value: val(k, DKI, 2025) }, { label: "Nasional", value: val(k, NAS, 2025) }]} />
          </Card>
        ))}
      </div>
    </Layout>
  );
}

const JENJANG = ["SD", "SMP", "SMA", "SMK"];

export function Pendidikan(p: PageProps) {
  const [j, setJ] = useState("SD");
  const usia = ["7_12", "13_15", "16_18", "19_24"];
  const aps = usia.map((u) => ({
    tahun: u.replace("_", "–"),
    ...Object.fromEntries([2023, 2024, 2025].map((t) => [String(t), val(`APS_${u}`, DKI, t)])),
  }));
  const sekolah = JENJANG.reduce((a, x) => a + (val(`SEK_${x}`, p.wil, 2025) ?? 0), 0);
  return (
    <Layout {...p} kpis={<>
      <Stat label="Rata-rata lama sekolah" kode="RLS" wil={p.wil} suffix=" th" />
      <Stat label="Harapan lama sekolah" kode="HLS" wil={p.wil} suffix=" th" />
      <Stat label="Partisipasi 16–18" kode="APS_16_18" wil={p.wil} suffix="%" note="Hanya tersedia untuk provinsi." />
      <Card title="Jumlah sekolah" source="SD, SMP, SMA, SMK · 2025/2026">
        <div className="text-[32px] leading-none">{fmt(sekolah, 0)}</div>
        <p className="mt-2 mb-0 text-xs text-ink-3">{namaWilayah(p.wil)}, tanpa madrasah</p>
      </Card>
    </>}>
      <Card title="Partisipasi sekolah menurut kelompok umur (%)" source="Provinsi. Sumbu datar: kelompok umur.">
        <Chart data={aps} suffix="%" series={[{ key: "2023", color: "var(--gray)" }, { key: "2024", color: "var(--purple)" }, { key: "2025", color: "var(--teal)" }]} />
      </Card>
      <div className="flex justify-end"><Segmented label="Jenjang" options={JENJANG} value={j} onChange={setJ} /></div>
      <div className="pair">
        <Card title={`Peserta didik per pendidik, ${j}`} source="Pendidik termasuk kepala sekolah">
          <Ranking values={(id) => { const m = val(`MURID_${j}`, id, 2025), g = val(`GURU_${j}`, id, 2025); return m && g ? m / g : undefined; }}
            wil={p.wil} onPick={p.setWil} digits={1} />
        </Card>
        <Card title={`Jumlah sekolah ${j}`} source="2025/2026">
          <Ranking values={(id) => val(`SEK_${j}`, id, 2025)} wil={p.wil} onPick={p.setWil} digits={0} />
        </Card>
      </div>
    </Layout>
  );
}

export function Kesehatan(p: PageProps) {
  const kasur = (id: number) => { const t = val("TT", id, 2025), n = val("PDD", id, 2025); return t && n ? (t / n) * 1000 : undefined; };
  const nama = namaWilayah(p.wil);
  return (
    <Layout {...p} kpis={<>
      <Stat label="Harapan hidup" kode="UHH" wil={p.wil} suffix=" th" />
      <Card title="Tempat tidur RS per 1.000" source="BPS · 2025">
        <div className="text-[32px] leading-none">{fmt(kasur(p.wil))}</div>
        <p className="mt-2 mb-0 text-xs text-ink-3">{nama}</p>
      </Card>
      <Stat label="Ada keluhan kesehatan" kode="KELUHAN" wil={p.wil} suffix="%" lowerIsBetter />
      <Stat label="Tanpa jaminan" kode="TANPA_JAMKES" wil={p.wil} suffix="%" lowerIsBetter note="Tidak tersedia." />
    </>}>
      <div className="pair">
        <Card title="Harapan hidup (tahun)" info="UHH">
          <Chart height={220} type="line" data={trend("UHH", p.wil, years("UHH", p.wil))}
            series={[{ key: nama, color: "var(--teal)" }, { key: "Indonesia", color: "var(--gray)", dashed: true }]} />
        </Card>
        <Card title="Keluhan kesehatan (%)" source="Sebulan terakhir">
          <Chart height={220} data={years("KELUHAN", p.wil).map((t) => ({ tahun: t, [nama]: val("KELUHAN", p.wil, t) }))} suffix="%"
            series={[{ key: nama, color: "var(--purple)" }]} />
        </Card>
      </div>
      <div className="pair">
        <Card title="Tempat tidur RS per 1.000 penduduk, 2025"><Ranking values={kasur} wil={p.wil} onPick={p.setWil} refs={[{ label: "DKI", value: kasur(DKI) }]} /></Card>
        <Card title="Berobat jalan saat ada keluhan, 2025"><Ranking values={(id) => val("BEROBAT", id, 2025)} wil={p.wil} onPick={p.setWil} suffix="%" /></Card>
        <Card title="Rumah sakit, 2025"><Ranking values={(id) => val("RS", id, 2025)} wil={p.wil} onPick={p.setWil} digits={0} /></Card>
        <Card title="Puskesmas, 2024"><Ranking values={(id) => val("PKM", id, 2024)} wil={p.wil} onPick={p.setWil} digits={0} /></Card>
      </div>
    </Layout>
  );
}

export function Tentang({ wil }: PageProps) {
  const codes = Object.keys(IND);
  const [kode, setKode] = useState("IPM");
  const ind = IND[kode];
  const rows = [...KABKOTA.map((w) => w.id), DKI, NAS].flatMap((id) => years(kode, id).map((t) => ({ id, t, v: val(kode, id, t)! })));
  const download = () => {
    const csv = ["wilayah,tahun,nilai,satuan,sumber", ...rows.map((r) => `${namaWilayah(r.id)},${r.t},${r.v},"${ind.satuan}","BPS ${ind.sumber}"`)].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = `${kode}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="topic">
      <div className="stack min-w-0">
        <Card title="Tabel data" action={<button className="ghost" onClick={download}><Download size={14} /> Unduh CSV</button>}>
          <label className="mb-3 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            Indikator
            <select className="select" value={kode} onChange={(e) => setKode(e.target.value)}>
              {codes.map((c) => <option key={c} value={c}>{IND[c].nama}</option>)}
            </select>
          </label>
          {rows.length ? (
            <div className="max-h-96 overflow-auto">
              <table className="table">
                <thead><tr><th>Wilayah</th><th>Tahun</th><th>Nilai ({ind.satuan})</th></tr></thead>
                <tbody>{rows.map((r) => <tr key={`${r.id}-${r.t}`} data-on={r.id === wil}><td>{namaWilayah(r.id)}</td><td>{r.t}</td><td>{fmt(r.v, Number.isInteger(r.v) ? 0 : 2)}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <Empty />}
        </Card>
        <Card title="Definisi indikator">
          <dl className="m-0 text-sm">
            {Object.entries(DEFINISI).map(([k, d]) => (
              <div key={k} className="border-b border-line py-2"><dt className="font-semibold">{IND[k]?.nama}</dt><dd className="m-0 text-ink-2">{d}</dd></div>
            ))}
          </dl>
        </Card>
      </div>
      <div className="stack">
        <Card title="Rilis sumber"><div className="flex flex-col gap-1">{RILIS.map((r) => <LinkRow key={r.url} title={r.judul} year={r.tahun} href={r.url} />)}</div></Card>
        <Card title="Batasan data">
          <ul className="m-0 pl-4 text-sm text-ink-2">
            <li>PDRB 2024 sementara, 2025 sangat sementara.</li>
            <li>Total PDRB kab/kota 0,5–0,8% di atas angka provinsi.</li>
            <li>Data sekolah tidak termasuk madrasah.</li>
            <li>Sebagian angka nasional perlu dicek ulang di rilis BPS.</li>
            <li>Gini ratio belum tersedia.</li>
          </ul>
        </Card>
        <Rincian />
      </div>
    </div>
  );
}
