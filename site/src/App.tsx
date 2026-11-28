import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { Data, loadAll } from "./lib/data";
import { Curve, DataTable, Events, RouteMap, V1, V4, V5, V6, V7, legs } from "./components/Charts";
import { fmtMois, fr, fr1 } from "./lib/format";
import { STATIC } from "./lib/env";

const Badge = () => <span className="badge">Données provisoires — illustratives</span>;
const Src = ({ children, prov = true }: { children: React.ReactNode; prov?: boolean }) => (<p className="src">{prov && <Badge />} {children}</p>);

/** Progression 0→1 d'une section qui traverse la fenêtre (scrollytelling). */
function useProgress() {
  const ref = useRef<HTMLElement>(null); const [p, setP] = useState(STATIC ? 1 : 0);
  useEffect(() => {
    if (STATIC) return;
    const on = () => { const r = ref.current!.getBoundingClientRect(); const t = r.height - innerHeight;
      setP(t <= 0 ? 1 : Math.max(0, Math.min(1, -r.top / t))); };
    on(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, []);
  return [ref, p] as const;
}

/** Barre de lecture en haut de page + bascule clair/sombre (le sombre est un jeu de valeurs choisi, pas un simple retournement). */
function Chrome() {
  const [p, setP] = useState(0); const [theme, setTheme] = useState<string>(() => new URLSearchParams(location.search).get("theme") ?? localStorage.getItem("theme") ?? "auto");
  useEffect(() => { const on = () => setP(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)); on(); addEventListener("scroll", on, { passive: true }); return () => removeEventListener("scroll", on); }, []);
  useEffect(() => { if (theme === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.dataset.theme = theme; localStorage.setItem("theme", theme); }, [theme]);
  const dark = theme === "dark" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  return (<><div className="progress" style={{ transform: `scaleX(${p})` }} aria-hidden />
    <button className="theme" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Passer en thème clair" : "Passer en thème sombre"}>{dark ? "☀" : "☾"}</button></>);
}

export default function App() {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => { loadAll().then(setData); }, []);
  return data ? <Story data={data} /> : <main><p>Chargement…</p></main>;
}

function Story({ data }: { data: Data }) {
  const [routeRef, routeP] = useProgress(); const [curveRef, curveP] = useProgress();
  const total = d3.sum(legs, (l) => l.km);
  const fy = d3.rollups(data.mensuel, (v) => d3.sum(v, (d) => d.v), (d) => d.date.getFullYear() + (d.date.getMonth() >= 9 ? 1 : 0)).filter(([y]) => y >= 2019).sort((a, b) => a[0] - b[0]);
  const pics = [...data.parPays].map(([n, s]) => { const m = s.reduce((a, b) => (b.v > a.v ? b : a)); return [n, fr1(m.v), fmtMois(m.date)]; }).sort((a, b) => parseFloat(String(b[1]).replace(",", ".")) - parseFloat(String(a[1]).replace(",", ".")));
  return (<main>
    <Chrome />
    <header><p className="kicker">Data storytelling · migration mauritanienne</p><h1>La route de l'exil</h1>
      <p className="lede">En un an, le nombre de Mauritaniens interpellés à la frontière américaine est passé de 340 à 15 290. Pourquoi, comment, et ce que cela dit du pays.</p></header>

    <section className="act"><h2>En un an, 15 290 Mauritaniens interpellés à la frontière américaine, 45 fois plus que l'année précédente</h2>
      <V1 data={data} /><Src prov={false}>Source : DHS / OHSS (Border Patrol + postes-frontières), exercice fiscal 2023 (oct. 2022 – sept. 2023). « Interpellation » = rencontre enregistrée par les autorités américaines, pas une personne unique.</Src></section>

    <section className={STATIC ? "act" : "scrolly"} ref={routeRef as any}><div className={STATIC ? "" : "sticky"}><h2>Un voyage de près de {fr(Math.round(total / 1000) * 1000)} km à vol d'oiseau, de Nouakchott à la frontière américaine</h2>
      <RouteMap progress={routeP} />
      <ul className="legs">{legs.map((l) => <li key={l.to}>{l.from} → {l.to} : <b>{fr(l.km)} km</b> (à vol d'oiseau)</li>)}<li>Total à vol d'oiseau : <b>{fr(total)} km</b></li></ul>
      <Src prov={false}>Tracé schématique ; distances calculées en ligne droite (grand cercle). Durées et itinéraire réel à documenter.</Src></div></section>

    <section className={STATIC ? "act" : "scrolly"} ref={curveRef as any}><div className={STATIC ? "" : "sticky"}><h2>La courbe décolle en mars 2023 et retombe en un an</h2>
      <Curve data={data.mensuel} upTo={Math.min(1, curveP * 1.15)} />
      <DataTable caption="interpellations par exercice" head={["Exercice (oct.–sept.)", "Interpellations"]} rows={fy.map(([y, n]) => [String(y), fr(n)])} />
      <Events ev={data.evenements} />
      <p className="src"><Badge /> Chronologie des événements à sourcer (2 sources par ligne).</p>
      <Src prov={false}>Interpellations mensuelles de Mauritaniens, 2019–2024. Source : DHS / OHSS. Mois calendaires (exercice fiscal converti).</Src></div></section>

    <section className="act"><h2>Rapportée à sa population, la Mauritanie dépasse tous ses voisins de comparaison</h2><V4 data={data} />
      <DataTable caption="pic mensuel par pays" head={["Pays", "Pic pour 100 000 hab.", "Mois du pic"]} rows={pics} />
      <Src prov={false}>Interpellations mensuelles pour 100 000 habitants, même échelle pour chaque pays. Source : DHS / OHSS. Population : Banque mondiale (WDI, SP.POP.TOTL). En chiffres absolus, le Sénégal est presque au niveau de la Mauritanie en 2023.</Src></section>

    <section className="act"><h2>L'économie ne s'est pas dégradée en 2023 : elle n'explique pas le moment du départ</h2><V5 data={data} />
      <DataTable caption="chômage et PIB par habitant" head={["Année", "Chômage des jeunes (%)", "PIB par habitant (US$)"]} rows={data.causes.map((c) => [String(c.annee), fr1(c.chomage), fr(c.pib)])} />
      <Src prov={false}>Chômage des jeunes et PIB par habitant, 2010–2024 ; la vague de 2023 en fond grisé. Source : Banque mondiale (WDI). <i>Une coïncidence dans le temps n'est pas une cause.</i></Src></section>

    <section className="act"><h2>À vérifier : la rumeur précède-t-elle la vague ? (données Google Trends à collecter)</h2><V6 data={data} />
      <div className="legend" aria-hidden><span><i className="k" style={{ background: "var(--accent)" }} />Interpellations (indice, pic = 100)</span><span><i className="k dash" />Recherches « Nicaragua » (indice)</span></div>
      <Src>Recherches Google « Nicaragua » depuis la Mauritanie (indice 0–100) et interpellations ramenées à la même base. Titre à réécrire selon les vraies données.</Src></section>

    <section className="act"><h2>Les Mauritaniens vivent surtout au Sénégal et au Mali. Les États-Unis sont une destination nouvelle.</h2><V7 data={data} />
      <p className="note">Pour comparaison : <b>{fr(d3.sum(fy.filter(([y]) => y === 2023 || y === 2024), ([, n]) => n))} interpellations</b> de Mauritaniens à la frontière américaine en 2023 et 2024. Les États-Unis n'apparaissent pas dans les barres : UN DESA ne détaille pas ce pays, et des interpellations ne sont pas des personnes installées.</p>
      <DataTable caption="Mauritaniens à l'étranger" head={["Destination", "Mauritaniens"]} rows={data.diaspora.map((d) => [d.pays, fr(d.n)])} />
      <Src prov={false}>Chaque barre = nombre de Mauritaniens qui vivent dans ce pays en 2024 (UN DESA, International Migrant Stock 2024). France, Espagne et États-Unis ne sont pas détaillés : le total est sous-estimé.</Src></section>

    <footer><p>Données brutes figées le 28 novembre 2026. Vocabulaire : « migrants », « interpellations ». Les personnages types ne sont pas des personnes réelles.</p></footer>
  </main>);
}
