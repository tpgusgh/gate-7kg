// NFD splits Hangul into letters, so a half-typed syllable ("대하") already finds "대한항공".
const flat = (s: string) => s.normalize("NFD").toLowerCase().replace(/[\s\-/()]/g, "");

/** Every typed word must appear somewhere; an empty query matches everything. */
export function matches(text: string, query: string): boolean {
  const hay = flat(text);
  return query.split(/\s+/).every((word) => hay.includes(flat(word)));
}
