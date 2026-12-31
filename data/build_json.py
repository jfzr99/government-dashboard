"""Ubah data/csv menjadi web/src/data.json yang dipakai dashboard."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
read = lambda n: list(csv.DictReader(open(ROOT / "data" / "csv" / n, encoding="utf-8-sig")))

kode = {r["id_indikator"]: r for r in read("dim_indikator.csv")}
ind = {r["kode"]: {"nama": r["nama_indikator"], "satuan": r["satuan"], "kategori": r["kategori"],
                   "sumber": r["sumber"], "v": {}} for r in kode.values()}
for f in read("fact_indikator.csv"):
    ind[kode[f["id_indikator"]]["kode"]]["v"].setdefault(f["id_wilayah"], {})[f["tahun"]] = float(f["nilai"])

sektor = {r["id_sektor"]: {"nama": r["nama_sektor"], "v": {}} for r in read("dim_sektor.csv")}
for f in read("fact_pdrb_sektor.csv"):
    sektor[f["id_sektor"]]["v"][f["tahun"]] = float(f["pdrb_adhb_miliar"])

out = {"wilayah": [{"id": int(r["id_wilayah"]), "nama": r["nama_wilayah"]} for r in read("dim_wilayah.csv")],
       "ind": ind, "sektor": list(sektor.values())}
(ROOT / "web" / "src" / "data.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(ind), "indikator")
