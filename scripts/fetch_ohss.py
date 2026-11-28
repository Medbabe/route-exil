"""Télécharge les deux tableaux OHSS (DHS) dans raw/ohss/ :
  - Border Patrol (USBP) et postes-frontières (OFO), interpellations par mois et nationalité, depuis l'exercice 2000.
Page source : https://ohss.dhs.gov/khsm/encounters-0
Les fichiers sont publiés avec un suffixe de version (fy25m11 = exercice 2025, mois 11) : si le lien change, copier le nouveau
depuis la page et mettre à jour FICHIERS. Usage : python fetch_ohss.py [--force] [--out DOSSIER]
Les fichiers existants sont gardés (raw/ ne se modifie jamais) ; --force pour les remplacer."""
import hashlib, pathlib, sys, time, urllib.request
BASE = "https://ohss.dhs.gov/sites/default/files/2025-01/"
FICHIERS = {  # nom local -> nom publié (encodé)
    "KHSM_Encounters_USBP_fy25m11.xlsx": "KHSM%20Encounters%20%28USBP%29%20fy25m11.xlsx",
    "KHSM_Encounters_OFO_fy25m11.xlsx": "KHSM%20Encounters%20%28OFO%29%20fy25m11.xlsx",
}
out = pathlib.Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else pathlib.Path(__file__).resolve().parent.parent / "raw" / "ohss"
out.mkdir(parents=True, exist_ok=True); force = "--force" in sys.argv

for local, distant in FICHIERS.items():
    dest = out / local
    if dest.exists() and not force:
        print("déjà présent :", dest.name); continue
    for essai in range(1, 6):
        try:
            req = urllib.request.Request(BASE + distant, headers={"User-Agent": "route-exil-student-project"})
            data = urllib.request.urlopen(req, timeout=120).read()
            if data[:2] != b"PK": raise ValueError("pas un fichier xlsx (page d'erreur ?)")
            dest.write_bytes(data); print(f"ok {dest.name} {len(data):,} octets sha256={hashlib.sha256(data).hexdigest()[:16]}"); break
        except Exception as e:
            print(f"  {local} essai {essai}/5 : {type(e).__name__} {e}"); time.sleep(5 * essai)
    else:
        raise SystemExit(f"Échec pour {local}.")
print("télécharge le", time.strftime("%Y-%m-%d"))
