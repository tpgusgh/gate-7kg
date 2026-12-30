import type { Airline, Bag } from "./fit";
import { ruleText } from "./words.ts";

export type SavedCheck = { airline: string; bag: string; dims: Bag["dims"]; weight: number | null; rule: string; at: string; small?: boolean };
const KEY = "gate-7kg-saved";

export const toSaved = (airline: Airline, bag: Bag, at: string, small = false): SavedCheck => ({ small, airline: airline.slug, bag: bag.slug, dims: bag.dims, weight: bag.weight, rule: ruleText(airline), at });

/** What changed on the site since this check was saved. The visitor's own suitcase never changes by itself. */
export function changes(s: SavedCheck, airline: Airline, bag: Bag): string[] {
  const out: string[] = [];
  if (s.rule !== ruleText(airline)) out.push("항공사 규정이 바뀌었어요");
  if (s.bag !== "my-bag" && (String(s.dims) !== String(bag.dims) || s.weight !== bag.weight)) out.push("캐리어 정보가 바뀌었어요");
  return out;
}

export function readSaved(): SavedCheck[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((s) => typeof s?.airline === "string" && typeof s?.bag === "string") : [];
  } catch { return []; }
}
/** False when the browser refuses storage, so the page can say so. */
export function writeSaved(list: SavedCheck[]): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20))); return true; } catch { return false; }
}

const pad = (n: number) => String(n).padStart(2, "0");
const text = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
const fold = (line: string) => line.match(/.{1,24}/gu)!.join("\r\n "); // calendar lines hold 75 bytes; Hangul takes 3

/** A calendar file that rings at 19:00 the evening before the flight, in the phone's own time zone. */
export function reminder(date: string, title: string, body: string, now: Date): string {
  const [y, m, d] = date.split("-").map(Number);
  const eve = new Date(Date.UTC(y, m - 1, d - 1));
  const day = `${eve.getUTCFullYear()}${pad(eve.getUTCMonth() + 1)}${pad(eve.getUTCDate())}`;
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//gate-7kg//KO", "BEGIN:VEVENT", `UID:${stamp}-${day}@gate-7kg`, `DTSTAMP:${stamp}`,
    `DTSTART:${day}T190000`, "DURATION:PT15M", `SUMMARY:${text(title)}`, `DESCRIPTION:${text(body)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(title)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].map((l) => (l ? fold(l) : l)).join("\r\n");
}
