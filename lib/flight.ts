import type { Airline } from "./fit";

export type Kind = "narrow" | "wide" | "small";
export type Flight = { code: string; airline: string | null; plane: string | null; kind: Kind | null; operator: string | null };
export type Trip = { flights: Flight[]; at: number; kind: Kind | null };

// Under-100-seat types are the ones ANA and JAL list on their baggage pages.
const PLANES: [RegExp, Kind, string][] = [
  [/\bATR[\s-]?(42|72)|\bAT[47]\b/, "small", "ATR"],
  [/\bDHC-?8|\bQ[24]00\b|\bDH4\b|\bDASH[\s-]?8/, "small", "DHC-8"],
  [/\bCRJ/, "small", "CRJ"],
  [/\b(EMBRAER|ERJ|E)[\s-]?1[79]0\b|\bE[79]0\b/, "small", "엠브라에르"],
  [/\b(BOEING|B)[\s-]?(737|738|739|38M)|보잉\s?737/, "narrow", "보잉 737"],
  [/\b(BOEING|B)[\s-]?7[678]\d|\b(BOEING|B)[\s-]?747|보잉\s?7[4678]\d/, "wide", "보잉 대형기"],
  [/\b(AIRBUS\s?)?A[\s-]?(319|320|321)|에어버스\s?A?32\d/, "narrow", "에어버스 A320 계열"],
  [/\b(AIRBUS\s?)?A[\s-]?(330|340|350|380)|에어버스\s?A?3[3458]0/, "wide", "에어버스 대형기"],
];

const squash = (s: string) => s.toUpperCase().replace(/[\s-]/g, "");

/** Reads flight numbers, the airline that really flies, and the plane type from a booking text. */
export function readTicket(text: string, airlines: Airline[]): Flight[] {
  const up = text.normalize("NFC").toUpperCase();
  const byCode = (c: string) => airlines.find((a) => a.iata.includes(c));
  const byName = (s: string) => airlines.find((a) => [a.name.replace(/\(.*/, ""), a.slug].some((n) => squash(s).includes(squash(n))));
  const only = /^\s*[A-Z\d]{2}[\s-]?\d{1,4}\s*$/.test(up); // a lone number may name an airline we do not cover
  const hits = [...up.matchAll(/(?<![A-Z\d])([A-Z]\d|\d[A-Z]|[A-Z]{2})[\s-]?(\d{1,4})(?![A-Z\d:])/g)].filter((m) => only || byCode(m[1]));

  if (!hits.length) {
    const named = byName(up);
    return named ? [{ code: named.name, airline: named.slug, operator: null, ...plane(up) }] : [];
  }
  const flights = new Map<string, Flight>();
  hits.forEach((m, i) => {
    const code = m[1] + Number(m[2]);
    const part = up.slice(m.index, hits[i + 1]?.index);
    const other = (part.match(/OPERATED BY\s+([^\n,)]+)/) ?? part.match(/운항\s?(?:사|항공사)?\s?[:：]\s?([^\n,)]+)/) ?? part.match(/([가-힣]+(?:항공|에어[가-힣]*))\s?운항/))?.[1].trim() ?? null;
    const old = flights.get(code);
    const seen = plane(part);
    if (old) { if (!old.kind) Object.assign(old, seen); return; }
    flights.set(code, { code, airline: (other ? byName(other) : byCode(m[1]))?.slug ?? null, operator: other, ...seen });
  });
  return [...flights.values()];
}

function plane(text: string): Pick<Flight, "plane" | "kind"> {
  const hit = PLANES.find(([rx]) => rx.test(text));
  return { plane: hit?.[2] ?? null, kind: hit?.[1] ?? null };
}

/** The rule that applies on this kind of plane. */
export const planeRule = (a: Airline, kind: Kind | null): Airline =>
  kind === "small" && a.small ? { ...a, box: a.small.box, sum: a.small.sum, mode: "all" } : a;

const KEY = "gate-7kg-flight";
// Only the parsed result is kept, for this tab. The pasted text can hold names and booking numbers.
export function saveFlight(trip: Trip) {
  try { sessionStorage.setItem(KEY, JSON.stringify(trip)); } catch {}
}
export function loadFlight(): Trip | null {
  try {
    const t = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    return t?.flights?.[t.at] ? t : null;
  } catch { return null; }
}
