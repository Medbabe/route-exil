"""Tables PROVISOIRES restantes : Google Trends (non exporté) et chronologie (à sourcer). Le reste vient des notebooks."""
import csv, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = [ROOT / "clean", ROOT / "site" / "public" / "data"]
def write(name, header, rows):
    for d in OUT:
        d.mkdir(parents=True, exist_ok=True)
        with open(d / name, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f); w.writerow(header); w.writerows(rows)
with open(ROOT / "clean" / "mauritanie_mensuel.csv", encoding="utf-8") as f:
    mr = [(r["mois"], int(float(r["interpellations"]))) for r in csv.DictReader(f)]  # vraies données (notebook 02)
# --- Google Trends (ILLUSTRATIF) : indice 0-100, avance de ~6 semaines sur la courbe
tr={}
for i,(m,v) in enumerate(mr):
    nxt = mr[i+2][1] if i+2<len(mr) else v
    tr[m]=min(100,round(nxt/2700*100))
write("trends_nicaragua.csv",["mois","indice","provisoire"],[(m,tr[m],1) for m,_ in mr if "2021-01"<=m<="2024-12"])

# --- Chronologie (dates et libellés À VÉRIFIER, 2 sources chacune)
ev=[("2023-03","Début de la vague : premières arrivées groupées à la frontière","À SOURCER"),
    ("2023-05","Pic mensuel : 2 700 interpellations","DHS/OHSS (provisoire)"),
    ("2023-06","Pic mensuel : 2 700 interpellations","DHS/OHSS (provisoire)"),
    ("2024-01","Retombée de la vague : durcissement des contrôles (à confirmer)","À SOURCER")]
write("evenements.csv",["date","evenement","source"],ev)
print("ok")
