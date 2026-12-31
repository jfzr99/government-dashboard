import { ChevronRight } from "lucide-react";
import { DKI, KABKOTA } from "./data";
import { Card } from "./ui";

export type PageProps = { wil: number; setWil: (id: number) => void };

export function Wilayah({ wil, setWil }: PageProps) {
  return (
    <Card title={<><span className="badge bg-gold">{KABKOTA.length}</span>Kabupaten/Kota</>}
      action={wil !== DKI && <button className="ghost" onClick={() => setWil(DKI)}>Reset</button>}>
      <div className="flex flex-col gap-1">
        {KABKOTA.map((w) => (
          <button key={w.id} className="row" aria-pressed={wil === w.id} onClick={() => setWil(wil === w.id ? DKI : w.id)}>
            <ChevronRight size={14} className="mt-1 shrink-0 text-teal" />
            <span className="flex-1 text-left">{w.nama}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

export function Rincian() {
  const rows = [["Sumber", "BPS DKI Jakarta"], ["Tanggal rilis", "27 Feb 2026"], ["Revisi", "22 Sep 2026"], ["Periode data", "sampai 2025"]];
  return (
    <Card title="Rincian data">
      <dl className="m-0 grid grid-cols-[1fr_auto] gap-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents"><dt className="text-ink-3">{k}</dt><dd className="m-0 text-right">{v}</dd></div>
        ))}
      </dl>
    </Card>
  );
}
