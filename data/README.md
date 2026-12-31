# Data dashboard DKI Jakarta

Sumber: BPS Provinsi DKI Jakarta, *Provinsi DKI Jakarta Dalam Angka 2026* (rilis 27 Februari 2026, revisi 22 September 2026).
CSV dibuat ulang dengan `python data/build_csv.py`.

## Relasi (star schema)

| Tabel fakta | Kolom kunci | Dimensi |
|---|---|---|
| `fact_indikator` | id_wilayah, tahun, id_indikator | `dim_wilayah`, `dim_tahun`, `dim_indikator` |
| `fact_pdrb_sektor` | id_wilayah, tahun, id_sektor | `dim_wilayah`, `dim_tahun`, `dim_sektor` |

Di Power BI: saat impor, set locale tipe data ke **English (United States)** karena desimal memakai titik.

## Catatan pemakaian

- Jangan menjumlahkan `nilai` lintas indikator. Selalu filter satu indikator.
- `DKI Jakarta` (id_wilayah 1) adalah total provinsi. Keluarkan dari ranking, peta, dan penjumlahan kab/kota.
- PDRB provinsi diambil dari Tabel 13.1. Jumlah kab/kota lebih besar sekitar 0,5–0,8% daripada angka provinsi.
- Laju pertumbuhan provinsi (2022–2025) dihitung dari PDRB harga konstan, bukan disalin dari buku.
- Status `Sementara` (2024) dan `Sangat sementara` (2025) berlaku untuk data PDRB.
- Penduduk: Tabel 3.1.1 memberi label kolom 2020, 2025, 2026. Ringkasan "Statistik Kunci" di buku yang sama menulis 10.669,7 ribu untuk **2025**, padahal di Tabel 3.1.1 angka itu berlabel **2026**. Data di sini mengikuti Tabel 3.1.1, yang juga cocok dengan PDRB per kapita 2025.
- Gini ratio belum ada: tabelnya tercantum di daftar isi, tetapi tidak ditemukan dalam teks PDF.

## Pendidikan, kesehatan, dan nasional

- Sekolah, pendidik, dan peserta didik: Tabel 4.1.3, 4.1.5, 4.1.7, 4.1.8. Hanya di bawah Kemendikdasmen (tanpa madrasah). Tahun ajaran 2024/2025 disimpan sebagai 2024, 2025/2026 sebagai 2025.
- Angka partisipasi sekolah: Tabel 4.1.12 (provinsi).
- Kesehatan: Tabel 4.2.5, 4.2.8, 4.2.11, 4.2.21, 4.2.22. Puskesmas hanya 2024.
- Tabel jumlah tenaga kesehatan (4.2.20) tidak dipakai karena angkanya melonjak tidak wajar antartahun.
- Angka nasional IPM 2022–2025 dan jumlah penduduk miskin 2022–2025: Tabel 14.5 dan 14.4.
- Angka nasional lain diambil dari rilis BPS (dibaca lewat ringkasan pencarian web, cek ulang sebelum dikutip resmi):
  [kemiskinan Maret 2025](https://www.bps.go.id/id/pressrelease/2025/07/25/2518/persentase-penduduk-miskin-maret-2025-turun-menjadi-8-47-persen-.html),
  [TPT Agustus 2025](https://www.bps.go.id/id/pressrelease/2025/11/05/2479/tingkat-pengangguran-terbuka--tpt--sebesar-4-85-persen--rata-rata-upah-buruh-sebesar-3-33-juta-rupiah-.html),
  [pertumbuhan ekonomi 2025](https://www.bps.go.id/id/pressrelease/2026/02/05/2546/ekonomi-indonesia-tahun-2025-tumbuh-5-11-persen.html),
  [IPM 2025](https://www.bps.go.id/id/pressrelease/2025/11/05/2480/indeks-pembangunan-manusia--ipm--indonesia-tahun-2025-mencapai-75-90--meningkat-0-88-poin-dibandingkan-tahun-sebelumnya-yang-sebesar-75-02-.html).
  UHH nasional 2024 dan pengeluaran per kapita 2024 dihitung dari angka 2025 dikurangi kenaikannya.

## Menjalankan dashboard

```
pip install -r requirements.txt
streamlit run app.py
```

