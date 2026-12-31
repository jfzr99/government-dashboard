import { DKI, KABKOTA, NAS, fmt, namaWilayah, val } from "./data";
import { Card } from "./ui";
import type { PageProps } from "./shared";

const TAHUN = 2025;
const KOLOM = [
  { kode: "IPM", label: "IPM", suffix: "", low: false, d: 2 },
  { kode: "RLS", label: "Lama sekolah", suffix: " th", low: false, d: 2 },
  { kode: "UHH", label: "Harapan hidup", suffix: " th", low: false, d: 2 },
  { kode: "PPK", label: "Pengeluaran/kapita (Rp juta)", suffix: "", low: false, d: 1, skala: 1000 },
  { kode: "PDRB_G", label: "Pertumbuhan", suffix: "%", low: false, d: 2 },
  { kode: "MSK_PCT", label: "Kemiskinan", suffix: "%", low: true, d: 2 },
  { kode: "TPT", label: "Pengangguran", suffix: "%", low: true, d: 2 },
];
type Kolom = (typeof KOLOM)[number];

const nilai = (k: Kolom, wil: number) => val(k.kode, wil, TAHUN);
const tulis = (k: Kolom, x?: number) => (x === undefined ? "–" : fmt(x / (k.skala ?? 1), k.d) + k.suffix);
const lebihBuruk = (k: Kolom, x?: number, acuan?: number) =>
  x !== undefined && acuan !== undefined && (k.low ? x > acuan : x < acuan);

/** 0 = tidak di bawah rata-rata DKI, 1 = di bawah DKI, 2 = di bawah DKI dan nasional. */
const level = (k: Kolom, wil: number) => {
  const x = nilai(k, wil);
  if (!lebihBuruk(k, x, nilai(k, DKI))) return 0;
  return lebihBuruk(k, x, nilai(k, NAS)) ? 2 : 1;
};

const BARIS = KABKOTA.map((w) => ({
  ...w,
  tertinggal: KOLOM.filter((k) => level(k, w.id) > 0),
  kritis: KOLOM.filter((k) => level(k, w.id) === 2).length,
})).sort((a, b) => b.tertinggal.length - a.tertinggal.length || b.kritis - a.kritis);

const sebut = (w: (typeof BARIS)[number], maks = 3) =>
  w.tertinggal.slice(0, maks).map((k) => `${k.kode === "IPM" ? k.label : k.label.toLowerCase()} ${tulis(k, nilai(k, w.id))}`).join(", ");

function temuan() {
  const hasil: { judul: string; isi: string }[] = [];
  for (const k of KOLOM.filter((k) => lebihBuruk(k, nilai(k, DKI), nilai(k, NAS)))) {
    const n = KABKOTA.filter((w) => lebihBuruk(k, nilai(k, w.id), nilai(k, NAS))).length;
    hasil.push({
      judul: `${k.label} DKI kalah dari nasional`,
      isi: `${tulis(k, nilai(k, DKI))} dibanding ${tulis(k, nilai(k, NAS))}. Terjadi di ${n} dari ${KABKOTA.length} wilayah.`,
    });
  }
  const [pertama] = BARIS;
  hasil.push({
    judul: `${pertama.nama} paling tertinggal`,
    isi: `Di bawah rata-rata DKI pada ${pertama.tertinggal.length} dari ${KOLOM.length} indikator, antara lain ${sebut(pertama)}.`,
  });
  const kota = BARIS.find((w) => !w.nama.startsWith("Kepulauan"))!;
  if (kota.id !== pertama.id)
    hasil.push({
      judul: `${kota.nama}: kota yang perlu didahulukan`,
      isi: `Di bawah rata-rata DKI pada ${kota.tertinggal.length} dari ${KOLOM.length} indikator, antara lain ${sebut(kota)}.`,
    });
  return hasil;
}

export default function Scorecard({ wil, setWil }: PageProps) {
  return (
    <div className="score">
      <Card title="Temuan prioritas" source="Dihitung otomatis dari tabel.">
        <ol className="pair m-0 list-none p-0">
          {temuan().map((t, i) => (
            <li key={t.judul} className="flex gap-2 rounded-chip bg-inset p-2.5">
              <span className="badge bg-gold !mr-0 shrink-0">{i + 1}</span>
              <span className="text-sm"><b className="block">{t.judul}</b><span className="text-ink-2">{t.isi}</span></span>
            </li>
          ))}
        </ol>
      </Card>

      <Card title={`Scorecard wilayah, ${TAHUN}`} source="Sumber: BPS. Urutan: paling banyak indikator di bawah rata-rata DKI. Semua indikator dihitung sama, tanpa bobot.">
        <div className="relative overflow-x-auto">
          <table className="table score-table">
            <thead>
              <tr><th>Wilayah</th>{KOLOM.map((k) => <th key={k.kode}>{k.label}</th>)}<th>Tertinggal</th></tr>
            </thead>
            <tbody>
              {BARIS.map((w) => (
                <tr key={w.id} data-on={wil === w.id}>
                  <th scope="row"><button className="hover:underline" aria-pressed={wil === w.id} onClick={() => setWil(wil === w.id ? DKI : w.id)}>{w.nama}</button></th>
                  {KOLOM.map((k) => {
                    const l = level(k, w.id);
                    return (
                      <td key={k.kode} data-level={l} title={l === 2 ? "Di bawah rata-rata DKI dan nasional" : l === 1 ? "Di bawah rata-rata DKI" : undefined}>
                        {l > 0 && <span aria-hidden>{l === 2 ? "▼▼ " : "▼ "}</span>}
                        {tulis(k, nilai(k, w.id))}
                        {l > 0 && <span className="sr-only">{l === 2 ? ", di bawah DKI dan nasional" : ", di bawah DKI"}</span>}
                      </td>
                    );
                  })}
                  <td><b>{w.tertinggal.length}</b> / {KOLOM.length}</td>
                </tr>
              ))}
              {[DKI, NAS].map((id) => (
                <tr key={id} className="text-ink-3">
                  <th scope="row">{namaWilayah(id)}</th>
                  {KOLOM.map((k) => <td key={k.kode}>{tulis(k, nilai(k, id))}</td>)}
                  <td>acuan</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 mb-0 text-xs text-ink-3">
          <b className="text-gold">▼</b> lebih buruk dari rata-rata DKI · <b className="text-down">▼▼</b> lebih buruk dari DKI dan nasional
        </p>
      </Card>
    </div>
  );
}
