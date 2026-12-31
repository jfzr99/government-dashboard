"""Bangun CSV star schema dari PDF 'Provinsi DKI Jakarta Dalam Angka 2026'.

Jalankan dari folder project (butuh pdftotext versi Xpdf, mis. bawaan Git for Windows):
    python data/build_csv.py
Hasil ada di data/csv/. Angka desimal memakai titik.
"""
import csv
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PDF = HERE / "BPS3100-provinsi_dki_jakarta_dalam_angka_2026.pdf"
OUT = HERE / "csv"

with tempfile.TemporaryDirectory() as tmp:
    txt = Path(tmp) / "t.txt"
    subprocess.run(["pdftotext", "-table", "-nodiag", "-enc", "UTF-8", str(PDF), str(txt)], check=True)
    PAGES = txt.read_text(encoding="utf-8").split("\f")

# (id, kode BPS, nama, tingkat)
WILAYAH = [
    (1, "3100", "DKI Jakarta", "Provinsi"),
    (2, "3101", "Kepulauan Seribu", "Kabupaten"),
    (3, "3171", "Jakarta Selatan", "Kota"),
    (4, "3172", "Jakarta Timur", "Kota"),
    (5, "3173", "Jakarta Pusat", "Kota"),
    (6, "3174", "Jakarta Barat", "Kota"),
    (7, "3175", "Jakarta Utara", "Kota"),
    (8, "0000", "Indonesia", "Nasional"),
]
WID = {w[2]: w[0] for w in WILAYAH}


def cells(line):
    return [c for c in re.split(r"\s{2,}", line.strip()) if c]


def num(s):
    """'1.234,56' -> 1234.56 ; '2 226 812' -> 2226812 ; NA/– -> None"""
    s = s.replace(" ", "").replace("–", "-")
    if s in ("NA", "-"):
        return None
    v = float(s.replace(".", "").replace(",", "."))
    return int(v) if v.is_integer() and "," not in s else v


def region_rows(page, ncols):
    """Baris per wilayah pada satu halaman PDF (nomor halaman mulai dari 1)."""
    rows = {}
    for line in PAGES[page - 1].splitlines():
        c = cells(line)
        if c and c[0] in WID and len(c) == ncols + 1:
            rows[c[0]] = c[1:]
    missing = set(WID) - set(rows) - {"Indonesia"}
    if missing - ({"DKI Jakarta"} if page in (955, 957, 958, 959) else set()):
        sys.exit(f"Halaman {page}: baris tidak terbaca untuk {sorted(missing)}")
    return rows


def march_rows(page):
    """Tabel tahunan: ambil baris Maret saja."""
    rows = {}
    for line in PAGES[page - 1].splitlines():
        m = re.match(r"\s*(20\d\d)\s+Maret/March\s+(.*)", line)
        if m:
            rows[int(m.group(1))] = cells(m.group(2))
    if sorted(rows) != list(range(2016, 2026)):
        sys.exit(f"Halaman {page}: tahun tidak lengkap {sorted(rows)}")
    return rows


INDIKATOR = []
FACT = []


def indikator(kode, nama, satuan, kategori, arah, sumber):
    INDIKATOR.append((len(INDIKATOR) + 1, kode, nama, satuan, kategori, arah, sumber))
    return len(INDIKATOR)


def add(ind, wilayah, tahun, nilai, status="Tetap"):
    if nilai is not None:
        FACT.append((WID[wilayah], tahun, ind, nilai, status))


# --- Penduduk (Tabel 3.1.1) ---
i = indikator("PDD", "Jumlah penduduk", "jiwa", "Kependudukan", "netral", "Tabel 3.1.1")
for w, v in region_rows(175, 3).items():
    for tahun, x in zip((2020, 2025, 2026), v):
        add(i, w, tahun, num(x))

# --- Ketenagakerjaan (Tabel 3.2.16, Agustus) ---
tpt = indikator("TPT", "Tingkat pengangguran terbuka (Agustus)", "persen", "Ketenagakerjaan", "rendah lebih baik", "Tabel 3.2.16")
tpak = indikator("TPAK", "Tingkat partisipasi angkatan kerja (Agustus)", "persen", "Ketenagakerjaan", "tinggi lebih baik", "Tabel 3.2.16")
for w, v in region_rows(216, 8).items():
    add(tpt, w, 2024, num(v[1]))
    add(tpt, w, 2025, num(v[3]))
    add(tpak, w, 2024, num(v[5]))
    add(tpak, w, 2025, num(v[7]))

# --- Kemiskinan (Tabel 4.6.1-4.6.3, Maret) ---
jml = indikator("MSK_JML", "Jumlah penduduk miskin (Maret)", "ribu jiwa", "Kemiskinan", "rendah lebih baik", "Tabel 4.6.1, 4.6.2")
pct = indikator("MSK_PCT", "Persentase penduduk miskin (Maret)", "persen", "Kemiskinan", "rendah lebih baik", "Tabel 4.6.2")
gk = indikator("GK", "Garis kemiskinan (Maret)", "rupiah/kapita/bulan", "Kemiskinan", "netral", "Tabel 4.6.1")
p1 = indikator("P1", "Indeks kedalaman kemiskinan (Maret)", "indeks", "Kemiskinan", "rendah lebih baik", "Tabel 4.6.3")
p2 = indikator("P2", "Indeks keparahan kemiskinan (Maret)", "indeks", "Kemiskinan", "rendah lebih baik", "Tabel 4.6.3")
kab = region_rows(472, 4)
for w, v in kab.items():
    add(jml, w, 2024, num(v[0]))
    add(jml, w, 2025, num(v[1]))
    add(pct, w, 2024, num(v[2]))
    add(pct, w, 2025, num(v[3]))
for tahun, v in march_rows(470).items():
    add(gk, "DKI Jakarta", tahun, num(v[0]))
    if tahun < 2024:  # 2024-2025 sudah dari Tabel 4.6.2
        add(jml, "DKI Jakarta", tahun, num(v[-1]))
for ind, page in ((p1, 473), (p2, 474)):
    for tahun, v in march_rows(page).items():
        add(ind, "DKI Jakarta", tahun, num(v[-1]))

# --- IPM dan komponennya (Tabel 4.6.6) ---
komponen = [
    indikator("UHH", "Umur harapan hidup saat lahir", "tahun", "IPM", "tinggi lebih baik", "Tabel 4.6.6"),
    indikator("HLS", "Harapan lama sekolah", "tahun", "IPM", "tinggi lebih baik", "Tabel 4.6.6"),
    indikator("RLS", "Rata-rata lama sekolah", "tahun", "IPM", "tinggi lebih baik", "Tabel 4.6.6"),
    indikator("PPK", "Pengeluaran per kapita disesuaikan", "ribu rupiah/tahun", "IPM", "tinggi lebih baik", "Tabel 4.6.6"),
    indikator("IPM", "Indeks Pembangunan Manusia", "indeks", "IPM", "tinggi lebih baik", "Tabel 4.6.6"),
]
for tahun, page in ((2022, 478), (2023, 479), (2024, 480), (2025, 481)):
    for w, v in region_rows(page, 5).items():
        for k, (ind, x) in enumerate(zip(komponen, v)):
            # kolom pengeluaran: titik/koma sama-sama pemisah ribuan
            add(ind, w, tahun, int(re.sub(r"[.,]", "", x)) if k == 3 else num(x))

# --- PDRB kabupaten/kota (Tabel 13.2.x) ---
STATUS = {2024: "Sementara", 2025: "Sangat sementara"}
for kode, nama, satuan, page, tabel in (
    ("PDRB_ADHB", "PDRB harga berlaku", "miliar rupiah", 954, "13.2.1"),
    ("PDRB_ADHK", "PDRB harga konstan 2010", "miliar rupiah", 955, "13.2.2"),
    ("PDRB_G", "Laju pertumbuhan ekonomi", "persen", 957, "13.2.4"),
    ("PDRBK_ADHB", "PDRB per kapita harga berlaku", "ribu rupiah", 958, "13.2.5"),
    ("PDRBK_ADHK", "PDRB per kapita harga konstan 2010", "ribu rupiah", 959, "13.2.6"),
):
    ind = indikator(kode, nama, satuan, "Ekonomi", "tinggi lebih baik", "Tabel " + tabel)
    for w, v in region_rows(page, 5).items():
        if w == "DKI Jakarta":
            continue  # angka provinsi diambil dari Tabel 13.1
        for tahun, x in zip(range(2021, 2026), v):
            add(ind, w, tahun, num(x), STATUS.get(tahun, "Tetap"))

# --- PDRB provinsi per lapangan usaha (Tabel 13.1.1 dan 13.1.2) ---
SEKTOR = [
    ("A", "Pertanian, Kehutanan, dan Perikanan"), ("B", "Pertambangan dan Penggalian"),
    ("C", "Industri Pengolahan"), ("D", "Pengadaan Listrik dan Gas"),
    ("E", "Pengadaan Air, Pengelolaan Sampah dan Limbah"), ("F", "Konstruksi"),
    ("G", "Perdagangan Besar dan Eceran; Reparasi Kendaraan"), ("H", "Transportasi dan Pergudangan"),
    ("I", "Penyediaan Akomodasi dan Makan Minum"), ("J", "Informasi dan Komunikasi"),
    ("K", "Jasa Keuangan dan Asuransi"), ("L", "Real Estat"), ("M,N", "Jasa Perusahaan"),
    ("O", "Administrasi Pemerintahan, Pertahanan, Jaminan Sosial"), ("P", "Jasa Pendidikan"),
    ("Q", "Jasa Kesehatan dan Kegiatan Sosial"), ("R,S,T,U", "Jasa Lainnya"),
]


def sector_table(pages):
    rows, total = {}, None
    codes = {s[0] for s in SEKTOR}
    for p in pages:
        for line in PAGES[p - 1].splitlines():
            c = cells(line)
            if len(c) < 6:
                continue
            code = c[0].split()[0]
            values = [num(x) for x in c[-5:]] if re.fullmatch(r"[\d.]+,\d+", c[-1]) else None
            if values and code in codes and code not in rows:
                rows[code] = values
            elif values and c[0].startswith("Produk Domestik Regional Bruto"):
                total = values
    if set(rows) != codes or total is None:
        sys.exit(f"Tabel sektor tidak lengkap: kurang {sorted(codes - set(rows))}")
    for k in range(5):  # jumlah sektor harus sama dengan total (toleransi pembulatan)
        if abs(sum(r[k] for r in rows.values()) - total[k]) > 1:
            sys.exit(f"Jumlah sektor != total untuk tahun {2021 + k}")
    return rows, total


adhb, adhb_total = sector_table(range(910, 917))
adhk, adhk_total = sector_table(range(917, 924))
ids = {kode: n for n, kode, *_ in INDIKATOR}
for k, tahun in enumerate(range(2021, 2026)):
    add(ids["PDRB_ADHB"], "DKI Jakarta", tahun, adhb_total[k], STATUS.get(tahun, "Tetap"))
    add(ids["PDRB_ADHK"], "DKI Jakarta", tahun, adhk_total[k], STATUS.get(tahun, "Tetap"))
    if k:  # dihitung sendiri dari PDRB harga konstan
        add(ids["PDRB_G"], "DKI Jakarta", tahun, round((adhk_total[k] / adhk_total[k - 1] - 1) * 100, 2),
            STATUS.get(tahun, "Tetap"))


# --- Pendidikan: satuan pendidikan di bawah Kemendikdasmen (tidak termasuk madrasah) ---
# Tahun ajaran 2024/2025 disimpan sebagai 2024, 2025/2026 sebagai 2025.
for jenjang, awal, tabel in (("SD", 264, "4.1.3"), ("SMP", 270, "4.1.5"), ("SMA", 276, "4.1.7"), ("SMK", 279, "4.1.8")):
    for offset, kode, nama, satuan in (
        (0, "SEK", "Jumlah sekolah", "sekolah"),
        (1, "GURU", "Jumlah kepala sekolah dan pendidik", "orang"),
        (2, "MURID", "Jumlah peserta didik", "orang"),
    ):
        ind = indikator(f"{kode}_{jenjang}", f"{nama} {jenjang}", satuan, "Pendidikan", "netral", "Tabel " + tabel)
        for w, v in region_rows(awal + offset, 6).items():
            add(ind, w, 2024, num(v[4]))
            add(ind, w, 2025, num(v[5]))

# Angka partisipasi sekolah (persen penduduk kelompok umur yang masih sekolah), provinsi
usia = ("7–12", "13–15", "16–18", "19–24")
aps = [indikator(f"APS_{u.replace('–', '_')}", f"Angka partisipasi sekolah usia {u}", "persen",
                 "Pendidikan", "tinggi lebih baik", "Tabel 4.1.12") for u in usia]
for tahun, page in ((2023, 291), (2024, 292), (2025, 293)):
    bagian = PAGES[page - 1].split("Jumlah/Total")[-1]
    for ind, u in zip(aps, usia):
        m = re.search(rf"^\s*{u}\s+[\d,]+\s+([\d,]+)\s+[\d,]+", bagian, re.M)
        if not m:
            sys.exit(f"Halaman {page}: APS usia {u} tidak terbaca")
        add(ind, "DKI Jakarta", tahun, num(m.group(1)))

# --- Kesehatan ---
rs = indikator("RS", "Jumlah rumah sakit", "unit", "Kesehatan", "netral", "Tabel 4.2.21, 4.2.22")
tt = indikator("TT", "Jumlah tempat tidur rumah sakit", "tempat tidur", "Kesehatan", "tinggi lebih baik", "Tabel 4.2.21, 4.2.22")
pkm = indikator("PKM", "Jumlah puskesmas (kecamatan dan kelurahan)", "unit", "Kesehatan", "netral", "Tabel 4.2.21")
# Tabel 4.2.21 (2024): wilayah di kolom
urutan = ["Kepulauan Seribu", "Jakarta Selatan", "Jakarta Timur", "Jakarta Pusat", "Jakarta Barat", "Jakarta Utara", "DKI Jakarta"]


def per_wilayah(awalan):
    for line in PAGES[348].splitlines():
        if line.strip().startswith(awalan):
            angka = re.findall(r"(?<![\w.])\d[\d.]*(?=\s|$)", line.strip()[len(awalan):])
            if len(angka) >= 7:
                return [num(x) for x in angka[-7:]]
    sys.exit(f"Tabel 4.2.21: baris '{awalan}' tidak terbaca")


puskesmas = [a + b for a, b in zip(per_wilayah("District Public Health Centers"), per_wilayah("Village Public Health Centers"))]
for ind, nilai in ((rs, per_wilayah("1. Rumah Sakit")), (tt, per_wilayah("2. Tempat Tidur")), (pkm, puskesmas)):
    for w, x in zip(urutan, nilai):
        add(ind, w, 2024, x)
for line in PAGES[349].splitlines():
    c = cells(line)
    if len(c) == 7 and (c[0] in WID or c[0] == "Jumlah/Total"):
        w = "DKI Jakarta" if c[0] == "Jumlah/Total" else c[0]
        add(rs, w, 2025, num(c[5]))
        add(tt, w, 2025, num(c[6]))

keluhan = indikator("KELUHAN", "Penduduk dengan keluhan kesehatan sebulan terakhir", "persen", "Kesehatan", "rendah lebih baik", "Tabel 4.2.5")
for w, v in region_rows(327, 4).items():
    for tahun, x in zip(range(2022, 2026), v):
        add(keluhan, w, tahun, num(x))
jalan = indikator("BEROBAT", "Penduduk dengan keluhan yang berobat jalan", "persen", "Kesehatan", "netral", "Tabel 4.2.8")
for w, v in region_rows(334, 3).items():
    for tahun, x in zip(range(2023, 2026), v):
        add(jalan, w, tahun, num(x))
tanpa = indikator("TANPA_JAMKES", "Penduduk tanpa jaminan kesehatan", "persen", "Kesehatan", "rendah lebih baik", "Tabel 4.2.11")
for w, v in region_rows(338, 5).items():
    if v[-1] != "NA":
        add(tanpa, w, 2025, num(v[-1]))

# --- Pembanding nasional ---
# Disalin dari Tabel 14.x buku yang sama dan rilis resmi BPS (lihat data/README.md).
NASIONAL = {
    "IPM": {2022: 73.77, 2023: 74.39, 2024: 75.02, 2025: 75.90},
    "MSK_JML": {2022: 26161.16, 2023: 25898.55, 2024: 25219.20, 2025: 23854.56},
    "MSK_PCT": {2024: 9.03, 2025: 8.47},
    "TPT": {2024: 4.91, 2025: 4.85},
    "PDRB_G": {2024: 5.03, 2025: 5.11},
    "UHH": {2024: 74.15, 2025: 74.47},
    "HLS": {2024: 13.21, 2025: 13.30},
    "RLS": {2024: 8.85, 2025: 9.07},
    "PPK": {2024: 12341, 2025: 12802},
}
ids = {kode: n for n, kode, *_ in INDIKATOR}
for kode, data in NASIONAL.items():
    for tahun, x in data.items():
        add(ids[kode], "Indonesia", tahun, x)

def write(name, header, rows):
    with open(OUT / name, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    print(f"{name}: {len(rows)} baris")


OUT.mkdir(exist_ok=True)
luas = {}
for line in PAGES[87].splitlines():
    c = cells(line)
    if c and c[0] in WID:
        luas[c[0]] = num(c[-2])
write("dim_wilayah.csv", ["id_wilayah", "kode_bps", "nama_wilayah", "tingkat", "luas_km2"],
      [(*w, luas.get(w[2], "")) for w in WILAYAH])
write("dim_tahun.csv", ["tahun"], [(t,) for t in sorted({f[1] for f in FACT})])
write("dim_indikator.csv", ["id_indikator", "kode", "nama_indikator", "satuan", "kategori", "arah", "sumber"], INDIKATOR)
write("fact_indikator.csv", ["id_wilayah", "tahun", "id_indikator", "nilai", "status_data"], FACT)
write("dim_sektor.csv", ["id_sektor", "kode_lapangan_usaha", "nama_sektor"],
      [(n, *s) for n, s in enumerate(SEKTOR, 1)])
write("fact_pdrb_sektor.csv", ["id_wilayah", "tahun", "id_sektor", "pdrb_adhb_miliar", "pdrb_adhk_miliar", "status_data"],
      [(1, t, n, adhb[s[0]][k], adhk[s[0]][k], STATUS.get(t, "Tetap"))
       for n, s in enumerate(SEKTOR, 1) for k, t in enumerate(range(2021, 2026))])
