import { BookOpen, BriefcaseBusiness, GraduationCap, HeartPulse, LayoutDashboard, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, TrendingUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import logo from "./assets/logo-dki.svg";
import { DKI, KABKOTA, namaWilayah } from "./data";
import Ringkasan from "./Ringkasan";
import { Ekonomi, Kesehatan, Pendidikan, Sosial, Tentang } from "./Topics";

const GROUPS = [
  { title: "Utama", items: [{ id: "ringkasan", label: "Ringkasan Eksekutif", icon: LayoutDashboard, page: Ringkasan }] },
  {
    title: "Bidang",
    items: [
      { id: "ekonomi", label: "Ekonomi", icon: TrendingUp, page: Ekonomi },
      { id: "kemiskinan-kerja", label: "Kemiskinan & Kerja", icon: BriefcaseBusiness, page: Sosial },
      { id: "pendidikan", label: "Pendidikan", icon: GraduationCap, page: Pendidikan },
      { id: "kesehatan", label: "Kesehatan", icon: HeartPulse, page: Kesehatan },
    ],
  },
  { title: "Referensi", items: [{ id: "tentang-data", label: "Tentang Data", icon: BookOpen, page: Tentang }] },
];
const PAGES = GROUPS.flatMap((g) => g.items);

// Halaman dan filter wilayah disimpan di URL (#/halaman?w=3) supaya bisa dibagikan.
const readHash = () => {
  const [path, query] = location.hash.replace("#/", "").split("?");
  const w = Number(new URLSearchParams(query).get("w"));
  return { id: PAGES.some((p) => p.id === path) ? path : "ringkasan", wil: KABKOTA.some((k) => k.id === w) ? w : DKI };
};
const href = (id: string, wil: number) => `#/${id}${wil === DKI ? "" : `?w=${wil}`}`;

export default function App() {
  const [{ id, wil }, setRoute] = useState(readHash);
  const [dark, setDark] = useState(() => localStorage.getItem("theme") !== "light");
  const [drawer, setDrawer] = useState(false);
  const [mini, setMini] = useState(() => localStorage.getItem("sidebar") === "mini");

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => { localStorage.setItem("sidebar", mini ? "mini" : "full"); }, [mini]);
  useEffect(() => {
    const onHash = () => { setRoute(readHash()); setDrawer(false); };
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { scrollTo(0, 0); }, [id]);

  const current = PAGES.find((p) => p.id === id)!;
  const Page = current.page;
  const setWil = (w: number) => { location.hash = href(id, w); };

  return (
    <div className="shell">
      {drawer && <div className="backdrop" onClick={() => setDrawer(false)} />}
      <aside className={`sidebar ${drawer ? "open" : ""} ${mini ? "mini" : ""}`}>
        <div className="brand">
          <img className="brand-mark" src={logo} alt="Lambang Provinsi DKI Jakarta" />
          <span className="label">Dashboard Pembangunan<small>DKI Jakarta</small></span>
          <button aria-label="Tutup menu" onClick={() => setDrawer(false)} className="icon-btn ml-auto min-[1100px]:!hidden"><X size={18} /></button>
        </div>
        <nav aria-label="Halaman" className="flex flex-col gap-4">
          {GROUPS.map((g) => (
            <div key={g.title} className="flex flex-col gap-1">
              <p className="nav-group">{g.title}</p>
              {g.items.map(({ id: pid, label, icon: Icon }) => (
                <a key={pid} href={href(pid, wil)} aria-current={pid === id ? "page" : undefined} aria-label={label} data-tip={label} className="nav-link">
                  <Icon size={19} strokeWidth={1.5} /> <span className="label">{label}</span>
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1 pt-4">
          <button className="nav-link" onClick={() => setDark(!dark)} data-tip={dark ? "Tema terang" : "Tema gelap"} aria-label="Ganti tema">
            {dark ? <Sun size={19} strokeWidth={1.5} /> : <Moon size={19} strokeWidth={1.5} />}
            <span className="label">{dark ? "Tema terang" : "Tema gelap"}</span>
          </button>
          <button className="nav-link max-[1099px]:!hidden" onClick={() => setMini(!mini)} data-tip="Lebarkan" aria-label={mini ? "Lebarkan sidebar" : "Ciutkan sidebar"}>
            {mini ? <PanelLeftOpen size={19} strokeWidth={1.5} /> : <PanelLeftClose size={19} strokeWidth={1.5} />}
            <span className="label">Ciutkan</span>
          </button>
        </div>
      </aside>

      <div className="page">
        <div className="content">
          <header className="flex flex-wrap items-center gap-3">
            <button aria-label="Buka menu" aria-expanded={drawer} onClick={() => setDrawer(true)} className="icon-btn border border-line min-[1100px]:!hidden"><Menu size={18} /></button>
            <div className="min-w-0 flex-1 basis-56">
              <h1 className="m-0 text-2xl font-medium">{id === "ringkasan" ? "Kinerja Pembangunan DKI Jakarta" : current.label}</h1>
              <p className="m-0 text-xs text-ink-3">Sumber: BPS · data sampai 2025 · menampilkan <b className="text-ink-2">{namaWilayah(wil)}</b></p>
            </div>
            <label className="flex items-center gap-2 text-sm text-ink-2">
              Wilayah
              <select className="select" value={wil} onChange={(e) => setWil(Number(e.target.value))}>
                <option value={DKI}>DKI Jakarta (provinsi)</option>
                {KABKOTA.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}
              </select>
            </label>
            <span className="chip border border-line text-ink-2">Data publik</span>
          </header>
          <main key={id} className="stack enter">
            <Page wil={wil} setWil={setWil} />
          </main>
        </div>
      </div>
    </div>
  );
}
