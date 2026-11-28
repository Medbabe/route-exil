import * as d3 from "d3";
const loc = d3.formatLocale({ decimal: ",", thousands: " ", grouping: [3], currency: ["", " $"] });
export const fr = loc.format(",.0f");
export const fr1 = loc.format(",.1f");
export const MOIS = ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
export const parseMois = d3.timeParse("%Y-%m");
export const fmtMois = (d: Date) => `${MOIS[d.getMonth()]} ${d.getFullYear()}`;
