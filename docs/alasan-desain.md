# Alasan susunan dashboard

Catatan untuk presentasi. Diperbarui tiap langkah build.

## Prinsip dan penerapannya

| Prinsip | Di dashboard | Kenapa |
|---|---|---|
| Sedikit KPI utama | IPM sebagai angka besar, empat indikator kunci di bawahnya | Pimpinan bisa membaca kondisi dalam waktu singkat |
| Urutan baca kiri ke kanan | Kiri: ringkasan. Tengah: tren. Kanan: rincian dan wilayah | Dari "bagaimana kondisinya" ke "sejak kapan" lalu "di mana" |
| Angka selalu punya pembanding | Perubahan dari tahun lalu dan status terhadap nasional | Angka tunggal tidak menunjukkan baik atau buruk |
| Pecah per unit di bawahnya | Daftar kabupaten/kota sebagai filter | Menunjukkan wilayah yang perlu tindakan |
| Aksesibel (WCAG 2.2 AA) | Teks minimal 14px, fokus keyboard, ikon dan teks selain warna | Dipakai oleh semua pegawai; tema terang tersedia untuk proyektor dan cetak |
| Bisa ditelusuri | Sumber, periode, tanggal rilis, definisi indikator | Keputusan publik harus bisa diperiksa asal angkanya |
| Jujur soal data | Data sementara ditandai, data kosong tidak ditampilkan sebagai nol | Mencegah salah kesimpulan |

Rujukan: [ClearPoint](https://clearpointstrategy.com/blog/kpi-dashboard-best-practices),
[Harvard GovLab](https://govlab.hks.harvard.edu/blog/five-elements-include-every-performance-dashboard),
[Nebraska DOT](https://dotspot.nebraska.gov/media/pwzdbro4/dashboard-design-guide.pdf),
[UK Government Analysis Function](https://analysisfunction.civilservice.gov.uk/policy-store/top-tips-for-designing-dashboards/).
Aturan tampilan mengikuti spesifikasi "UI Build Spec" bagian 10.

## Susunan halaman

Spesifikasi awal hanya satu layar. Dibuat enam halaman supaya dashboard lebih lengkap, dengan urutan dari umum ke rinci.

| Halaman | Menjawab pertanyaan | Susunan |
|---|---|---|
| Ringkasan Eksekutif | Bagaimana kondisi daerah secara umum? | Tiga kolom sesuai spesifikasi |
| Ekonomi, Kemiskinan & Kerja, Pendidikan, Kesehatan | Apa yang terjadi di bidang ini, dan di wilayah mana? | Baris KPI, grafik, lalu filter wilayah dan sumber di kanan |
| Tentang Data | Angkanya dari mana? | Definisi, tabel, unduhan, batasan |

Alasannya: semua halaman topik memakai susunan yang sama, sehingga pembaca tidak perlu belajar ulang. Pimpinan cukup membaca halaman pertama; staf bisa masuk ke halaman topik.

## Pemetaan komponen spesifikasi ke data DKI Jakarta (usulan)

Spesifikasi dibuat untuk dashboard satu undang-undang. Data sentimen dan media sosial tidak ada di data BPS, jadi isinya diganti.

| Komponen spesifikasi | Isi di dashboard ini |
|---|---|
| Sentiment Rate | IPM, dengan histogram kecil antarwilayah |
| Social Media Sentiment (gauge) | Struktur PDRB per sektor, total di tengah |
| Engagement 2 × 2 | Pertumbuhan, kemiskinan, pengangguran, harapan hidup |
| Lima tab metrik | IPM, Pertumbuhan, Kemiskinan, Pengangguran, Harapan hidup |
| Grafik batang bertumpuk | Di Ringkasan: tren DKI vs nasional. Batang bertumpuk PDRB ada di halaman Ekonomi |
| Details | Sumber, rilis, revisi, periode |
| Execution Rate | Partisipasi sekolah usia 16–18 |
| Federal Entities | Enam kabupaten/kota |
| Related Laws | Rilis resmi BPS |
| + New Simulation | Dihapus, tidak ada simulasi |

## Scorecard wilayah (paling atas di Ringkasan)

Urutan baca halaman: wilayah mana yang tertinggal dan di bidang apa, baru kemudian rincian tiap indikator.

- **Acuan:** tiap sel dibandingkan dengan rata-rata DKI, lalu dengan nasional. Tidak memakai target karena target resmi belum dikumpulkan.
- **Penanda:** simbol ▼ / ▼▼ selain warna, supaya terbaca tanpa membedakan warna.
- **Urutan:** jumlah indikator yang tertinggal, tanpa skor gabungan berbobot, karena bobotnya tidak punya dasar resmi.
- **Indikator:** IPM, rata-rata lama sekolah, harapan hidup, pengeluaran per kapita, pertumbuhan, kemiskinan, pengangguran. PDRB per kapita tidak dipakai karena mencerminkan tempat produksi, bukan kesejahteraan warga.
- **Keterbatasan:** Kepulauan Seribu berpenduduk kecil; infrastruktur belum dinilai.

## Interaksi

| Interaksi | Gunanya |
|---|---|
| Filter wilayah (pilihan di header, daftar, atau klik batang) | Satu pilihan berlaku di semua halaman dan tersimpan di URL |
| Tab metrik | Melihat tren satu indikator tanpa pindah halaman |
| Tooltip dan "Lihat tabel" | Angka persis tersedia tanpa memadati grafik |
| Tombol info | Definisi indikator di tempat angka itu dibaca |
| Sidebar bisa diciutkan | Memberi ruang saat presentasi |

Tema gelap dijadikan default atas pilihan pemilik dashboard, berbeda dari spesifikasi bagian 10.

## Batasan

Peran pengguna, log audit, dan pengecekan izin di server (bagian 10) butuh backend. Versi ini statis dan hanya berisi data publik, jadi belum ada.
