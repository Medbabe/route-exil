"""Télécharge toutes les données Banque mondiale (API WDI) dans raw/worldbank/ :
  - 9 indicateurs pour la Mauritanie  -> <INDICATEUR>.json   (chômage, PIB/hab., transferts, population…)
  - population des 7 pays du V4        -> SP.POP.TOTL_peers.json
Un appel par série, avec nouvelles tentatives (l'API est parfois lente). Usage : python fetch_worldbank.py
Les fichiers existants sont gardés ; ajouter --force pour tout retélécharger."""
import json, pathlib, sys, time, urllib.request
OUT = pathlib.Path(__file__).resolve().parent.parent / "raw" / "worldbank"; OUT.mkdir(parents=True, exist_ok=True)
INDICATEURS = ["SL.UEM.1524.ZS", "SL.UEM.TOTL.ZS", "NY.GDP.PCAP.CD", "BX.TRF.PWKR.CD.DT", "BX.TRF.PWKR.DT.GD.ZS",
               "FP.CPI.TOTL.ZG", "SP.POP.TOTL", "SM.POP.NETM", "SP.POP.1564.TO.ZS"]
PAYS = ["MRT", "SEN", "DZA", "MLI", "MAR"]

def get(pays, ind, essais=5):
    url = f"https://api.worldbank.org/v2/country/{pays}/indicator/{ind}?format=json&per_page=100&date=2000:2025"
    for i in range(1, essais + 1):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "route-exil-student-project"})
            return json.load(urllib.request.urlopen(req, timeout=120))[1]
        except Exception as e:
            print(f"  {pays} {ind} essai {i}/{essais} : {type(e).__name__} {e}"); time.sleep(5 * i)
    raise SystemExit(f"Échec pour {pays} {ind}.")

def save(nom, rows, ind):
    (OUT / nom).write_text(json.dumps([{"source": f"WDI {ind}", "telecharge": time.strftime("%Y-%m-%d")}, rows]), encoding="utf-8")
    print("ok", nom, len(rows), "lignes")

force = "--force" in sys.argv
for ind in INDICATEURS:
    if force or not (OUT / f"{ind}.json").exists():
        save(f"{ind}.json", get("MRT", ind), ind)
if force or not (OUT / "SP.POP.TOTL_peers.json").exists():
    rows = []
    for p in PAYS: rows += get(p, "SP.POP.TOTL")
    save("SP.POP.TOTL_peers.json", rows, "SP.POP.TOTL (7 pays)")
