"""Executive Dashboard Pembangunan Daerah - Provinsi DKI Jakarta.

Jalankan: streamlit run app.py
"""
from pathlib import Path

import altair as alt
import pandas as pd
import streamlit as st

DATA = Path(__file__).parent / "data" / "csv"
BIRU, ABU = "#2a78d6", "#8a8a86"
PROV, NAS = "DKI Jakarta", "Indonesia"

st.set_page_config(page_title="Executive Dashboard DKI Jakarta", page_icon="📊", layout="wide")


@st.cache_data
def muat():
    baca = lambda n: pd.read_csv(DATA / n, encoding="utf-8-sig")
    wil = baca("dim_wilayah.csv")
    fakta = baca("fact_indikator.csv").merge(baca("dim_indikator.csv"), on="id_indikator").merge(wil, on="id_wilayah")
    sektor = baca("fact_pdrb_sektor.csv").merge(baca("dim_sektor.csv"), on="id_sektor")
    return fakta, sektor, wil


fakta, sektor, wil = muat()
KABKOTA = wil[wil.tingkat.isin(["Kota", "Kabupaten"])].nama_wilayah.tolist()


def data(kode, wilayah=None):
    d = fakta[fakta.kode == kode]
    if wilayah is not None:
        d = d[d.nama_wilayah.isin([wilayah] if isinstance(wilayah, str) else wilayah)]
    return d.sort_values("tahun")


def nilai(kode, wilayah, tahun):
    d = data(kode, wilayah)
    d = d[d.tahun == tahun]
    return None if d.empty else float(d.nilai.iloc[0])


def fmt(x, desimal=2):
    """Format angka gaya Indonesia: 1.234,56"""
    if x is None or pd.isna(x):
        return "–"
    return f"{x:,.{desimal}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def kartu(kolom, label, kode, satuan="", desimal=2, rendah_baik=False, wilayah=PROV):
    """Kartu KPI: nilai terbaru, perubahan dari tahun lalu, dan posisi terhadap nasional."""
    d = data(kode, wilayah)
    tahun = int(d.tahun.max())
    kini, lalu, nas = nilai(kode, wilayah, tahun), nilai(kode, wilayah, tahun - 1), nilai(kode, NAS, tahun)
    delta = None if lalu is None else f"{'+' if kini >= lalu else '-'}{fmt(abs(kini - lalu), desimal)}"
    with kolom, st.container():
        st.metric(label, f"{fmt(kini, desimal)}{satuan}", delta,
                  delta_color="inverse" if rendah_baik else "normal", help=f"Data {tahun}. Perubahan dibanding {tahun - 1}.")
        if nas is not None:
            baik = kini < nas if rendah_baik else kini > nas
            status = "✅ Lebih baik" if baik else "⚠️ Lebih buruk"
            st.caption(f"{status} dari nasional ({fmt(nas, desimal)}{satuan})")


def tabel(df):
    with st.expander("Lihat tabel data"):
        st.dataframe(df, hide_index=True, use_container_width=True)


def ranking(kode, judul, satuan="", desimal=2, pembanding=(PROV, NAS), tahun=None):
    """Batang horizontal antar kab/kota, dengan garis pembanding provinsi/nasional."""
    d = data(kode, KABKOTA)
    tahun = tahun or int(d.tahun.max())
    d = d[d.tahun == tahun].assign(label=lambda x: x.nilai.map(lambda v: fmt(v, desimal) + satuan))
    acuan = [(w, nilai(kode, w, tahun)) for w in pembanding]
    acuan = pd.DataFrame([(w, v, f"{w}: {fmt(v, desimal)}{satuan}") for w, v in acuan if v is not None],
                         columns=["acuan", "nilai", "label"])
    y = alt.Y("nama_wilayah:N", sort="-x", title=None, axis=alt.Axis(labelLimit=160))
    ujung = max([d.nilai.max(), *acuan.nilai]) * 1.18
    batang = alt.Chart(d).mark_bar(color=BIRU, cornerRadiusEnd=4, height=18).encode(
        x=alt.X("nilai:Q", title=None, scale=alt.Scale(domain=[min(0, d.nilai.min() * 1.3), ujung])), y=y,
        tooltip=[alt.Tooltip("nama_wilayah:N", title="Wilayah"), alt.Tooltip("label:N", title=judul)])
    angka = batang.mark_text(align="left", dx=5).encode(text="label:N", color=alt.value("#52514e"))
    lapis = batang + angka
    if not acuan.empty:
        lapis += alt.Chart(acuan).mark_rule(strokeWidth=2, color=ABU).encode(
            x="nilai:Q", strokeDash=alt.StrokeDash("acuan:N", title="Garis acuan", legend=alt.Legend(orient="bottom")),
            tooltip=[alt.Tooltip("label:N", title="Acuan")])
    st.markdown(f"**{judul}, {tahun}**")
    st.altair_chart(lapis.properties(height=250), use_container_width=True)


def tren(kode, judul, desimal=2, wilayah=(PROV, NAS), nol=False):
    d = data(kode, list(wilayah))
    if d.empty:
        return
    d = d.assign(label=d.nilai.map(lambda v: fmt(v, desimal)))
    garis = alt.Chart(d).mark_line(strokeWidth=2, point=alt.OverlayMarkDef(size=70)).encode(
        x=alt.X("tahun:O", title=None, axis=alt.Axis(labelAngle=0)),
        y=alt.Y("nilai:Q", title=None, scale=alt.Scale(zero=nol)),
        color=alt.Color("nama_wilayah:N", title=None, legend=alt.Legend(orient="bottom"),
                        scale=alt.Scale(domain=list(wilayah), range=[BIRU, ABU][:len(wilayah)])),
        tooltip=[alt.Tooltip("nama_wilayah:N", title="Wilayah"), alt.Tooltip("tahun:O", title="Tahun"),
                 alt.Tooltip("label:N", title=judul)])
    st.markdown(f"**{judul}**")
    st.altair_chart(garis.properties(height=250), use_container_width=True)


def perlu_perhatian():
    """Daftar pengecualian otomatis untuk pimpinan."""
    catatan = []
    for kode, label, rendah_baik, satuan, des in (
        ("TPT", "Pengangguran", True, "%", 2), ("MSK_PCT", "Kemiskinan", True, "%", 2),
        ("IPM", "IPM", False, "", 2), ("PDRB_G", "Pertumbuhan ekonomi", False, "%", 2),
    ):
        tahun = int(data(kode, KABKOTA).tahun.max())
        d = data(kode, KABKOTA)
        d = d[d.tahun == tahun].set_index("nama_wilayah").nilai
        kota = d.drop("Kepulauan Seribu")
        terburuk = kota.idxmax() if rendah_baik else kota.idxmin()
        prov = nilai(kode, PROV, tahun)
        catatan.append({"Bidang": label, "Kota terlemah": terburuk, "Nilai kota": fmt(d[terburuk], des) + satuan,
                        "Kepulauan Seribu": fmt(d["Kepulauan Seribu"], des) + satuan,
                        "DKI Jakarta": fmt(prov, des) + satuan, "Tahun": str(tahun)})
    return pd.DataFrame(catatan)


# ---------------------------------------------------------------- halaman
def ringkasan():
    st.title("Ringkasan Eksekutif")
    st.caption("Provinsi DKI Jakarta, data 2025. Panah menunjukkan perubahan dari 2024; status membandingkan dengan angka nasional.")
    k = st.columns(4)
    kartu(k[0], "IPM", "IPM")
    kartu(k[1], "Pertumbuhan", "PDRB_G", "%")
    kartu(k[2], "Kemiskinan", "MSK_PCT", "%", rendah_baik=True)
    kartu(k[3], "Pengangguran", "TPT", "%", rendah_baik=True)

    tpt, tpt_nas = nilai("TPT", PROV, 2025), nilai("TPT", NAS, 2025)
    if tpt > tpt_nas:
        st.warning(f"**Prioritas:** pengangguran terbuka DKI Jakarta {fmt(tpt)}%, di atas nasional {fmt(tpt_nas)}% "
                   f"(selisih {fmt(tpt - tpt_nas)} poin persen), meskipun IPM dan kemiskinan lebih baik.")

    st.subheader("Wilayah yang perlu perhatian")
    st.caption("Kepulauan Seribu ditampilkan terpisah karena jauh lebih kecil dan hampir selalu jadi pencilan.")
    st.dataframe(perlu_perhatian(), hide_index=True, use_container_width=True, height=178)

    a, b = st.columns(2)
    with a:
        ranking("TPT", "Tingkat pengangguran terbuka", "%")
        tren("IPM", "IPM: DKI Jakarta dan Indonesia")
    with b:
        ranking("MSK_PCT", "Persentase penduduk miskin", "%")
        ranking("IPM", "Indeks Pembangunan Manusia")


def ekonomi():
    st.title("Ekonomi")
    tahun = st.sidebar.select_slider("Tahun", sorted(sektor.tahun.unique()), value=int(sektor.tahun.max()))
    k = st.columns(3)
    total, lalu = nilai("PDRB_ADHB", PROV, tahun), nilai("PDRB_ADHB", PROV, tahun - 1)
    k[0].metric(f"PDRB harga berlaku ({tahun})", f"Rp{fmt(total / 1000, 1)} triliun",
                None if lalu is None else f"+{fmt((total - lalu) / 1000, 1)} triliun")
    g, gn = nilai("PDRB_G", PROV, tahun), nilai("PDRB_G", NAS, tahun)
    k[1].metric(f"Pertumbuhan riil ({tahun})", f"{fmt(g)}%" if g is not None else "–")
    if gn is not None:
        k[1].caption(f"Nasional {fmt(gn)}%")
    s = sektor[sektor.tahun == tahun].sort_values("pdrb_adhb_miliar", ascending=False)
    k[2].metric("Sektor terbesar", f"{fmt(s.pdrb_adhb_miliar.iloc[0] / total * 100, 1)}%")
    k[2].caption(s.nama_sektor.iloc[0])
    if tahun >= 2024:
        st.caption("Data PDRB 2024 berstatus sementara, 2025 sangat sementara.")

    st.markdown(f"**Kontribusi lapangan usaha terhadap PDRB, {tahun}** (provinsi)")
    s = s.assign(porsi=s.pdrb_adhb_miliar / s.pdrb_adhb_miliar.sum() * 100)
    s = s.assign(label=s.porsi.map(lambda v: fmt(v, 1) + "%"))
    batang = alt.Chart(s).mark_bar(color=BIRU, cornerRadiusEnd=4).encode(
        x=alt.X("porsi:Q", title="% dari PDRB"),
        y=alt.Y("nama_sektor:N", sort="-x", title=None, axis=alt.Axis(labelLimit=360)),
        tooltip=[alt.Tooltip("nama_sektor:N", title="Sektor"), alt.Tooltip("label:N", title="Porsi")])
    st.altair_chart((batang + batang.mark_text(align="left", dx=4).encode(text="label:N", color=alt.value("#52514e")))
                    .properties(height=440), use_container_width=True)
    a, b = st.columns(2)
    with a:
        ranking("PDRB_G", "Pertumbuhan ekonomi", "%", tahun=tahun)
    with b:
        ranking("PDRBK_ADHB", "PDRB per kapita (ribu rupiah)", desimal=0, pembanding=(), tahun=tahun)
    st.info("Kepulauan Seribu kecil dan bergantung pada pertambangan migas, sehingga angkanya sering jadi pencilan.")
    tabel(s[["nama_sektor", "pdrb_adhb_miliar", "pdrb_adhk_miliar", "porsi"]])


def sosial():
    st.title("Kemiskinan dan Ketenagakerjaan")
    k = st.columns(3)
    kartu(k[0], "Kemiskinan", "MSK_PCT", "%", rendah_baik=True)
    kartu(k[1], "Pengangguran", "TPT", "%", rendah_baik=True)
    kartu(k[2], "Angkatan kerja", "TPAK", "%")
    a, b = st.columns(2)
    with a:
        ranking("MSK_PCT", "Persentase penduduk miskin", "%")
        tren("GK", "Garis kemiskinan DKI (rupiah/kapita/bulan)", 0, (PROV,))
        tren("P1", "Indeks kedalaman kemiskinan DKI", wilayah=(PROV,))
    with b:
        ranking("TPT", "Tingkat pengangguran terbuka", "%")
        tren("MSK_JML", "Jumlah penduduk miskin DKI (ribu jiwa)", wilayah=(PROV,))
        ranking("TPAK", "Tingkat partisipasi angkatan kerja", "%")
    tabel(fakta[fakta.kategori.isin(["Kemiskinan", "Ketenagakerjaan"])]
          [["nama_wilayah", "tahun", "nama_indikator", "nilai", "satuan"]])


def pendidikan():
    st.title("Pendidikan")
    k = st.columns(3)
    kartu(k[0], "Rata-rata lama sekolah", "RLS", " tahun")
    kartu(k[1], "Harapan lama sekolah", "HLS", " tahun")
    aps, aps_lalu = nilai("APS_16_18", PROV, 2025), nilai("APS_16_18", PROV, 2024)
    k[2].metric("Partisipasi sekolah usia 16–18 (2025)", f"{fmt(aps)}%", f"+{fmt(aps - aps_lalu)} dari 2024")

    aps_all = fakta[fakta.kode.str.startswith("APS_")].assign(usia=lambda x: x.kode.str[4:].str.replace("_", "–"))
    st.markdown("**Angka partisipasi sekolah menurut kelompok umur (%)**")
    st.altair_chart(alt.Chart(aps_all).mark_bar(cornerRadiusEnd=4).encode(
        x=alt.X("usia:N", sort=["7–12", "13–15", "16–18", "19–24"], title="Kelompok umur", axis=alt.Axis(labelAngle=0)),
        xOffset="tahun:O", y=alt.Y("nilai:Q", title=None),
        color=alt.Color("tahun:O", title="Tahun", scale=alt.Scale(range=["#a9cbf0", "#5b9be0", "#1c5aa6"])),
        tooltip=["tahun:O", "usia:N", alt.Tooltip("nilai:Q", format=".2f")]).properties(height=280),
        use_container_width=True)

    jenjang = st.radio("Jenjang", ["SD", "SMP", "SMA", "SMK"], horizontal=True)
    murid = data(f"MURID_{jenjang}", KABKOTA)
    guru = data(f"GURU_{jenjang}", KABKOTA)
    rasio = murid.merge(guru, on=["nama_wilayah", "tahun"], suffixes=("", "_g"))
    rasio = rasio[rasio.tahun == 2025].assign(rasio=lambda x: x.nilai / x.nilai_g)
    rasio = rasio.assign(label=rasio.rasio.map(lambda v: fmt(v, 1)))
    a, b = st.columns(2)
    with a:
        st.markdown(f"**Peserta didik per pendidik, {jenjang}, 2025/2026**")
        bar = alt.Chart(rasio).mark_bar(color=BIRU, cornerRadiusEnd=4, height=18).encode(
            x=alt.X("rasio:Q", title=None), y=alt.Y("nama_wilayah:N", sort="-x", title=None),
            tooltip=["nama_wilayah:N", alt.Tooltip("label:N", title="Rasio")])
        st.altair_chart((bar + bar.mark_text(align="left", dx=4).encode(text="label:N", color=alt.value("#52514e")))
                        .properties(height=250), use_container_width=True)
    with b:
        ranking(f"SEK_{jenjang}", f"Jumlah sekolah {jenjang}", desimal=0, pembanding=())
    st.caption("Hanya satuan pendidikan di bawah Kemendikdasmen; madrasah tidak termasuk. "
               "Pendidik termasuk kepala sekolah.")
    ranking("RLS", "Rata-rata lama sekolah (tahun)")


def kesehatan():
    st.title("Kesehatan")
    k = st.columns(4)
    kartu(k[0], "Umur harapan hidup", "UHH", " tahun")
    tt, pdd = nilai("TT", PROV, 2025), nilai("PDD", PROV, 2025)
    k[1].metric("Kasur RS/1.000", fmt(tt / pdd * 1000), help="Tempat tidur rumah sakit per 1.000 penduduk, 2025")
    kartu(k[2], "Ada keluhan", "KELUHAN", "%", rendah_baik=True)
    kartu(k[3], "Tanpa jaminan", "TANPA_JAMKES", "%", rendah_baik=True)

    rasio = data("TT", KABKOTA).merge(data("PDD", KABKOTA), on=["nama_wilayah", "tahun"], suffixes=("", "_p"))
    rasio = rasio[rasio.tahun == 2025].assign(r=lambda x: x.nilai / x.nilai_p * 1000)
    rasio = rasio.assign(label=rasio.r.map(fmt))
    a, b = st.columns(2)
    with a:
        st.markdown("**Tempat tidur RS per 1.000 penduduk, 2025**")
        bar = alt.Chart(rasio).mark_bar(color=BIRU, cornerRadiusEnd=4, height=18).encode(
            x=alt.X("r:Q", title=None), y=alt.Y("nama_wilayah:N", sort="-x", title=None),
            tooltip=["nama_wilayah:N", alt.Tooltip("label:N", title="Per 1.000 penduduk")])
        st.altair_chart((bar + bar.mark_text(align="left", dx=4).encode(text="label:N", color=alt.value("#52514e")))
                        .properties(height=250), use_container_width=True)
        ranking("UHH", "Umur harapan hidup (tahun)")
        tren("UHH", "Umur harapan hidup: DKI Jakarta dan Indonesia")
    with b:
        ranking("KELUHAN", "Penduduk dengan keluhan kesehatan", "%", pembanding=(PROV,))
        ranking("BEROBAT", "Yang berobat jalan", "%", pembanding=(PROV,))
        ranking("PKM", "Jumlah puskesmas", desimal=0, pembanding=())
    tabel(fakta[fakta.kategori == "Kesehatan"][["nama_wilayah", "tahun", "nama_indikator", "nilai", "satuan"]])


def tentang():
    st.title("Tentang data")
    st.markdown((DATA.parent / "README.md").read_text(encoding="utf-8"))
    pilihan = st.selectbox("Indikator", sorted(fakta.nama_indikator.unique()))
    d = fakta[fakta.nama_indikator == pilihan][["nama_wilayah", "tahun", "nilai", "satuan", "status_data", "sumber"]]
    st.dataframe(d, hide_index=True, use_container_width=True)
    st.download_button("Unduh CSV", d.to_csv(index=False).encode("utf-8-sig"), "indikator.csv", "text/csv")


HALAMAN = {"Ringkasan Eksekutif": ringkasan, "Ekonomi": ekonomi, "Kemiskinan & Kerja": sosial,
           "Pendidikan": pendidikan, "Kesehatan": kesehatan, "Tentang Data": tentang}
st.sidebar.title("DKI Jakarta")
st.sidebar.caption("Executive dashboard pembangunan daerah")
HALAMAN[st.sidebar.radio("Halaman", list(HALAMAN), label_visibility="collapsed")]()
st.sidebar.divider()
st.sidebar.caption("Sumber: BPS, Provinsi DKI Jakarta Dalam Angka 2026 dan rilis resmi BPS. Data sampai 2025.")
