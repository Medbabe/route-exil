# La route de l'exil

> En un an, le nombre de Mauritaniens interpellés à la frontière américaine est passé de **340 à 15 290**.
> Ce projet raconte pourquoi, comment, et ce que cela dit du pays.

Projet final du module *Data Storytelling* (M2) — « Data Storytelling à la mauritanienne ».

## Ce que le projet montre

| | Constat (données DHS/OHSS, Banque mondiale, UN DESA) |
|---|---|
| **Combien, quand ?** | 340 (exercice 2022) → **15 290** (2023) → 7 600 (2024). Décollage en mars 2023, pic de 2 700 par mois en mai et juin 2023, 70 en novembre 2024. |
| **Propre à la Mauritanie ?** | Non en absolu (le Sénégal : 2 960 → 14 190), mais **oui par habitant** : pic de 53,8 pour 100 000 habitants contre 27,6 au Sénégal. |
| **Pourquoi ?** | L'économie ne s'est pas dégradée brutalement en 2023 (chômage des jeunes 23,2 %, PIB par habitant en hausse), sauf une poussée d'inflation en 2022. Le rôle de l'ouverture d'une route reste **à tester** (Google Trends et chronologie non collectés). |

L'hypothèse de départ (« ce n'est pas la misère seule : c'est l'ouverture puis la fermeture d'une route ») est donc *à moitié étayée*.

## Arborescence

```
raw/          données brutes, jamais modifiées (empreintes SHA-256 dans raw/MANIFEST.csv)
  ohss/       DHS/OHSS : interpellations Border Patrol (USBP) et postes-frontières (OFO)
  undesa/     UN DESA : International Migrant Stock 2024
  worldbank/  WDI : 9 indicateurs Mauritanie + population des pays de comparaison
clean/        tables propres lues par les figures et par le site
notebooks/    route_exil.ipynb : tout le pipeline, de raw/ au site
scripts/      téléchargement des sources (fetch_*.py) et données provisoires
figures/      figures (matplotlib), régénérées par le notebook
site/         page interactive React + D3 (scrollytelling)
```

---

# Guide pas à pas

Toutes les commandes se lancent depuis la **racine du projet** (le dossier qui contient ce README), sauf indication contraire.

## Étape 0 — Installer les outils (une seule fois)

| Outil | Pourquoi | Vérifier |
|---|---|---|
| Python 3.12 ou plus (testé en 3.14) | téléchargements et notebook | `python3 --version` |
| Node.js 20 ou plus | site interactif | `node --version` |

## Étape 1 — Télécharger les données brutes

Trois scripts, à lancer depuis le dossier `scripts/`. Chacun **garde les fichiers déjà présents** ; ajoute `--force` pour tout retélécharger.

```bash
cd scripts

python3 fetch_ohss.py          # DHS/OHSS : 2 fichiers xlsx → raw/ohss/
python3 fetch_worldbank.py     # Banque mondiale : 10 fichiers JSON → raw/worldbank/
python3 fetch_undesa.py        # UN DESA : 1 fichier xlsx → raw/undesa/

cd ..
```

Ce que tu dois voir :

| Script | Sortie attendue | Durée |
|---|---|---|
| `fetch_ohss.py` | `ok KHSM_Encounters_USBP_…xlsx` et `ok KHSM_Encounters_OFO_…xlsx` | quelques secondes |
| `fetch_worldbank.py` | 10 lignes `ok … lignes` | 1 à 3 minutes (l'API est lente, le script réessaie seul) |
| `fetch_undesa.py` | `ok -> …/migrant_stock_2024_destination_origin.xlsx` | quelques secondes |

**Si un téléchargement échoue :**

- **UN DESA** (le site répond souvent 403 aux accès automatisés) : télécharge à la main le fichier « Destination and origin » sur la [page UN DESA](https://www.un.org/development/desa/pd/content/international-migrant-stock), place-le dans `raw/undesa/` sous le nom `migrant_stock_2024_destination_origin.xlsx`, puis vérifie-le avec `python3 scripts/fetch_undesa.py --check` (message attendu : `fichier valide`).
- **Banque mondiale** (`TimeoutError`) : relance simplement la commande. Sans le fichier de population, le notebook prend des populations approximatives et le signale (`pop_source = approx`).
- **OHSS** : si le lien a changé (le nom contient `fy25m11`, soit exercice 2025, mois 11), copie le nouveau lien depuis la [page OHSS](https://ohss.dhs.gov/khsm/encounters-0) dans `scripts/fetch_ohss.py`.

Vérification : `ls raw/ohss raw/undesa raw/worldbank` doit lister 2 + 1 + 10 fichiers.

## Étape 2 — Créer l'environnement Python (une seule fois)

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

(Sous Windows : `.venv\Scripts\pip install -r requirements.txt`.)

## Étape 3 — Exécuter le notebook

Le notebook `notebooks/route_exil.ipynb` fait tout : il lit `raw/`, écrit `clean/` et `figures/`, et copie les tables vers le site.

**Option A — en ligne de commande (recommandé) :**

```bash
.venv/bin/jupyter nbconvert --to notebook --execute --inplace notebooks/route_exil.ipynb
```

Succès : la dernière ligne est `Writing … bytes to notebooks/route_exil.ipynb`. Compte quelques dizaines de secondes.

**Option B — de façon interactive :** ouvre `notebooks/route_exil.ipynb` dans VS Code (choisis le noyau `.venv`) ou lance `.venv/bin/jupyter lab`, puis *Run All*. Exécute les cellules **dans l'ordre**.

Le notebook comporte cinq parties : 1 inventaire et contrôle des chiffres · 2 mise en forme (exercice fiscal → mois calendaires, USBP + OFO) · 3 indicateurs (×45, taux pour 100 000 habitants) · 4 figures · 5 export vers le site.

Après exécution, tu dois avoir : `clean/` (une dizaine de CSV), `figures/` (4 PNG) et `raw/MANIFEST.csv`. Deux lignes « ignoré (absent de clean/) » sont **normales** à ce stade (Trends et chronologie, étape suivante).

## Étape 4 — Créer les données provisoires

```bash
python3 scripts/build_provisional.py
```

Elles produisent `trends_nicaragua.csv` et `evenements.csv`, **simulés**, pour que V6 s'affiche. Le site les marque d'un badge « Données provisoires ». À lancer **après** le notebook (le script lit `clean/mauritanie_mensuel.csv`).

## Étape 5 — Lancer le site

```bash
cd site
npm install            # une seule fois
npm run dev            # puis ouvrir l'adresse affichée (http://localhost:5173)
```

Pour une version publiable (GitHub Pages) : `npm run build` ; le dossier `site/dist/` contient le site, à base relative.

Utile : ajoute `?static` à l'adresse pour tout afficher sans animation (captures, impression) et `?theme=dark` pour le thème sombre.

## Tout refaire depuis zéro

```bash
rm -rf clean figures
cd notebooks && ../.venv/bin/jupyter nbconvert --to notebook --execute --inplace route_exil.ipynb && cd ..
python3 scripts/build_provisional.py
```

`clean/` et `figures/` sont recréés entièrement. `raw/` n'est jamais modifié.


## Sources

| Source | Contenu | Usage |
|---|---|---|
| [DHS / OHSS](https://ohss.dhs.gov/khsm/encounters-0) | Interpellations par mois et nationalité, depuis l'exercice 2000 | V1–V4 |
| Banque mondiale, API WDI | Chômage, PIB par habitant, transferts, inflation, population | V4, V5 |
| [UN DESA](https://www.un.org/development/desa/pd/content/international-migrant-stock) | Mauritaniens à l'étranger par pays de destination | V7 |

Données téléchargées le **28 novembre 2026**. Les fichiers CBP généraux ont été écartés : la Mauritanie y est classée « OTHER ».

