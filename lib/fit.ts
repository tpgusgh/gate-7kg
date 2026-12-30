export type Dims = [number, number, number];

export type Bag = {
  slug: string;
  name: string;
  brand: string;
  dims: Dims | null; // height, width, depth in cm
  expandedDepth: number | null;
  weight: number | null; // empty, kg
  wheels: "included" | "unstated";
  shape: "hardshell" | "softside" | "frontopen"; // public/models/<shape>.glb
  source: string;
  checkedAt: string;
  genrank: string[]; // GenRank entity slugs that mean this product
  alias: string; // other spellings people type in the search
  via?: "search"; // read in a search engine's copy of the official page
  note?: string;
};

export type Airline = {
  slug: string;
  name: string;
  box: Dims | null;
  sum: number | null;
  mode: "any" | "all"; // when both box and sum exist
  weightKg: number;
  combined: boolean; // weight covers bag + personal item
  source: string;
  via: "page" | "search"; // read on the page itself, or in a search engine's copy of it
  checkedAt: string;
  note: string | null;
  iata: string[]; // flight number prefixes
  small?: { box: Dims; sum: number; source: string }; // tighter rule on planes under 100 seats
  alias: string;
};

export type Over = { side: "long" | "middle" | "short" | "sum"; cm: number };
export type Size = { fits: boolean; tight: boolean; over: Over[] };
export type Verdict = "fits" | "closed-only" | "too-big" | "unknown";
export type Result = {
  verdict: Verdict;
  size: Size | null;
  expanded: Size | null;
  leftKg: number | null;
};

const round = (n: number) => Math.round(n * 10) / 10;
const desc = (d: Dims) => [...d].sort((a, b) => b - a);

export function checkSize(dims: Dims, airline: Airline): Size {
  const rules: { over: Over[]; tight: boolean }[] = [];
  if (airline.box) {
    const limit = desc(airline.box);
    const gaps = desc(dims).map((d, i) => round(d - limit[i]));
    const sides = ["long", "middle", "short"] as const;
    rules.push({
      over: gaps.flatMap((cm, i) => (cm > 0 ? [{ side: sides[i], cm }] : [])),
      tight: gaps.some((g) => g === 0),
    });
  }
  if (airline.sum !== null) {
    const gap = round(dims[0] + dims[1] + dims[2] - airline.sum);
    rules.push({ over: gap > 0 ? [{ side: "sum", cm: gap }] : [], tight: gap === 0 });
  }
  const passed = rules.filter((r) => r.over.length === 0);
  const fits = airline.mode === "any" ? passed.length > 0 : passed.length === rules.length;
  return {
    fits,
    tight: fits && (airline.mode === "any" ? passed.every((r) => r.tight) : passed.some((r) => r.tight)),
    over: fits ? [] : rules.flatMap((r) => r.over),
  };
}

export function judge(bag: Bag, airline: Airline): Result {
  const leftKg = bag.weight === null ? null : round(airline.weightKg - bag.weight);
  if (!bag.dims) return { verdict: "unknown", size: null, expanded: null, leftKg };
  const size = checkSize(bag.dims, airline);
  const expanded =
    bag.expandedDepth === null ? null : checkSize([bag.dims[0], bag.dims[1], bag.expandedDepth], airline);
  const verdict = !size.fits ? "too-big" : expanded && !expanded.fits ? "closed-only" : "fits";
  return { verdict, size, expanded, leftKg };
}
