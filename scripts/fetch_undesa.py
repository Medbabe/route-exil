"""Télécharge UN DESA, International Migrant Stock 2024 (destination x origine) -> raw/undesa/migrant_stock_2024_destination_origin.xlsx
Page source : https://www.un.org/development/desa/pd/content/international-migrant-stock
ATTENTION : l'URL ci-dessous n'a PAS pu être vérifiée (le site répond 403 aux accès automatisés depuis l'environnement de dev).
Si le script échoue : télécharger le fichier « Destination and origin » à la main depuis la page, le placer dans raw/undesa/ sous le nom
ci-dessus, puis lancer `python fetch_undesa.py --check` pour vérifier qu'il contient bien la feuille « Table 1 » et les lignes de la Mauritanie.
Usage : python fetch_undesa.py [--force] [--check] [--url URL]"""
import pathlib, sys, time, urllib.request
URL = "https://www.un.org/development/desa/pd/sites/www.un.org.development.desa.pd/files/undesa_pd_2024_ims_stock_by_sex_destination_and_origin.xlsx"
dest = pathlib.Path(__file__).resolve().parent.parent / "raw" / "undesa" / "migrant_stock_2024_destination_origin.xlsx"
if "--url" in sys.argv: URL = sys.argv[sys.argv.index("--url") + 1]

def verifier(path):
    """Contrôle sans pandas : le xlsx est une archive zip ; on cherche la feuille « Table 1 » et « Mauritania »."""
    import zipfile
    with zipfile.ZipFile(path) as z:
        wb = z.read("xl/workbook.xml").decode("utf-8", "ignore")
        textes = z.read("xl/sharedStrings.xml").decode("utf-8", "ignore")
    assert 'name="Table 1"' in wb, "feuille « Table 1 » absente"
    assert "Mauritania" in textes, "aucune ligne « Mauritania »"
    print("fichier valide : feuille « Table 1 » et Mauritanie présentes,", f"{path.stat().st_size:,} octets")

if "--check" in sys.argv:
    verifier(dest); raise SystemExit
dest.parent.mkdir(parents=True, exist_ok=True)
if dest.exists() and "--force" not in sys.argv:
    print("déjà présent :", dest.name); raise SystemExit
for essai in range(1, 4):
    try:
        req = urllib.request.Request(URL, headers={"User-Agent": "route-exil-student-project"})
        data = urllib.request.urlopen(req, timeout=180).read()
        if data[:2] != b"PK": raise ValueError("pas un fichier xlsx (page d'erreur ?)")
        tmp = dest.with_suffix(".tmp"); tmp.write_bytes(data)
        try: verifier(tmp)
        except Exception: tmp.unlink(); raise
        tmp.rename(dest); print("ok ->", dest, "| télécharge le", time.strftime("%Y-%m-%d")); break
    except Exception as e:
        print(f"  essai {essai}/3 : {type(e).__name__} {e}"); time.sleep(5 * essai)
else:
    raise SystemExit("Échec. Télécharger le fichier à la main (voir l'en-tête du script), puis : python fetch_undesa.py --check")
