import * as d3 from "d3";
import { parseMois } from "./format";
export type Pt = { date: Date; v: number };
export type Ev = { date: Date; evenement: string; source: string };
const u = (f: string) => `${import.meta.env.BASE_URL}data/${f}`;
export async function loadAll() {
  const [mr, pays, causes, trends, dia, ev] = await Promise.all([
    d3.csv(u("mauritanie_mensuel.csv")), d3.csv(u("pays_pour_100k.csv")), d3.csv(u("causes_annuel.csv")),
    d3.csv(u("trends_nicaragua.csv")), d3.csv(u("diaspora.csv")), d3.csv(u("evenements.csv"))]);
  const mensuel: Pt[] = mr.map((d) => ({ date: parseMois(d.mois!)!, v: +d.interpellations! }));
  const parPays = d3.group(pays.map((d) => ({ pays: d.pays!, date: parseMois(d.mois!)!, v: +d.taux_100k! })), (d) => d.pays);
  return {
    mensuel, parPays,
    causes: causes.map((d) => ({ annee: +d.annee!, chomage: +d.chomage_jeunes_pct!, pib: +d.pib_hab_usd! })),
    trends: trends.map((d) => ({ date: parseMois(d.mois!)!, v: +d.indice! })) as Pt[],
    diaspora: dia.map((d) => ({ pays: d.pays!, n: +d.mauritaniens! })),
    evenements: ev.map((d) => ({ date: parseMois(d.date!)!, evenement: d.evenement!, source: d.source! })) as Ev[],
  };
}
export type Data = Awaited<ReturnType<typeof loadAll>>;
