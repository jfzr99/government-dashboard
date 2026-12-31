import raw from "./data.json";

export type Ind = { nama: string; satuan: string; kategori: string; sumber: string; v: Record<string, Record<string, number>> };
export const IND = raw.ind as unknown as Record<string, Ind>;
export const SEKTOR = raw.sektor as unknown as { nama: string; v: Record<string, number> }[];
export const WILAYAH = raw.wilayah;

export const DKI = 1;
export const NAS = 8;
export const KABKOTA = WILAYAH.filter((w) => w.id !== DKI && w.id !== NAS);
export const namaWilayah = (id: number) => WILAYAH.find((w) => w.id === id)?.nama ?? "";

/** undefined = data tidak tersedia. Jangan pernah diganti nol. */
export const val = (kode: string, wil: number, tahun: number): number | undefined => IND[kode]?.v[wil]?.[tahun];
export const years = (kode: string, wil: number) => Object.keys(IND[kode]?.v[wil] ?? {}).map(Number).sort();
export const latest = (kode: string, wil: number) => {
  const tahun = years(kode, wil).at(-1);
  return tahun === undefined ? undefined : { tahun, nilai: val(kode, wil, tahun)!, lalu: val(kode, wil, tahun - 1) };
};

export const fmt = (x: number | undefined, d = 2) =>
  x === undefined ? "–" : x.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

export const RILIS = [
  { judul: "Jakarta Dalam Angka 2026", tahun: "2026", url: "https://jakarta.bps.go.id/id/publication/2026/02/27/6fbb5e306389718511827127/provinsi-dki-jakarta-dalam-angka-2026.html" },
  { judul: "Ekonomi Indonesia 2025 tumbuh 5,11%", tahun: "2026", url: "https://www.bps.go.id/id/pressrelease/2026/02/05/2546/ekonomi-indonesia-tahun-2025-tumbuh-5-11-persen.html" },
  { judul: "IPM Indonesia 2025 mencapai 75,90", tahun: "2025", url: "https://www.bps.go.id/id/pressrelease/2025/11/05/2480/indeks-pembangunan-manusia--ipm--indonesia-tahun-2025-mencapai-75-90--meningkat-0-88-poin-dibandingkan-tahun-sebelumnya-yang-sebesar-75-02-.html" },
  { judul: "Pengangguran Agustus 2025 sebesar 4,85%", tahun: "2025", url: "https://www.bps.go.id/id/pressrelease/2025/11/05/2479/tingkat-pengangguran-terbuka--tpt--sebesar-4-85-persen--rata-rata-upah-buruh-sebesar-3-33-juta-rupiah-.html" },
  { judul: "Kemiskinan Maret 2025 sebesar 8,47%", tahun: "2025", url: "https://www.bps.go.id/id/pressrelease/2025/07/25/2518/persentase-penduduk-miskin-maret-2025-turun-menjadi-8-47-persen-.html" },
];

export const DEFINISI: Record<string, string> = {
  IPM: "Indeks Pembangunan Manusia: rata-rata geometrik dimensi kesehatan, pendidikan, dan pengeluaran. Kategori BPS: 80 ke atas sangat tinggi.",
  PDRB_G: "Pertumbuhan ekonomi: (PDRB harga konstan tahun ini ÷ tahun lalu − 1) × 100%.",
  MSK_PCT: "Persentase penduduk dengan pengeluaran per kapita di bawah garis kemiskinan (data Maret).",
  TPT: "Tingkat pengangguran terbuka: pengangguran ÷ angkatan kerja × 100% (data Agustus).",
  TPAK: "Tingkat partisipasi angkatan kerja: angkatan kerja ÷ penduduk usia 15+ × 100%.",
  UHH: "Perkiraan rata-rata tahun hidup bayi yang baru lahir.",
  RLS: "Rata-rata tahun sekolah yang sudah ditempuh penduduk usia 25 tahun ke atas.",
  HLS: "Lama sekolah yang diharapkan akan ditempuh anak usia 7 tahun.",
  APS_16_18: "Penduduk usia 16–18 yang masih sekolah ÷ seluruh penduduk usia 16–18 × 100%.",
  GK: "Pengeluaran minimum per kapita per bulan agar tidak tergolong miskin.",
  P1: "Rata-rata jarak pengeluaran penduduk miskin ke garis kemiskinan. Makin kecil makin baik.",
};
