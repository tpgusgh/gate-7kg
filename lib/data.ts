import airlinesJson from "@/data/airlines.json";
import bagsJson from "@/data/bags.json";
import genrankJson from "@/data/genrank.json";
import { judge, type Airline, type Bag, type Result } from "./fit";

export const airlines = airlinesJson as unknown as Airline[];
export const bags = bagsJson as unknown as Bag[];
export const genrank = genrankJson as {
  question: { slug: string; text: string; category: string };
  week: string;
  fromWeek: string;
  models: string[];
  trials: number;
  products: Record<string, { mentions: number; pages: string[]; models: string[]; thisWeek: string[] }>;
};

const GENRANK = "https://www.genrank.com/ko-kr";
export const questionUrl = `${GENRANK}/q/${genrank.question.slug}`;
export const categoryUrl = `${GENRANK}/c/${genrank.question.category}`;
export const productUrl = (page: string) => `${GENRANK}/e/${encodeURIComponent(page)}`;
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const fullName = (b: Bag) => `${b.brand} ${b.name}`.trim();
// The visitor's own suitcase. These are only the numbers the form starts with.
export const myBag: Bag = {
  slug: "my-bag", name: "내 캐리어", brand: "", dims: [55, 40, 20], expandedDepth: null, weight: 3,
  wheels: "included", shape: "hardshell", source: "", checkedAt: "", genrank: [], alias: "",
};
export const recommended = bags.filter((b) => (genrank.products[b.slug]?.mentions ?? 0) > 0);

const order: Record<Result["verdict"], number> = { fits: 0, "closed-only": 0, unknown: 1, "too-big": 2 };
export const judged = (airline: Airline, list: Bag[] = recommended) =>
  list
    .map((bag) => ({ bag, result: judge(bag, airline) }))
    .sort((a, b) => order[a.result.verdict] - order[b.result.verdict] || (b.result.leftKg ?? 0) - (a.result.leftKg ?? 0));
export const canBoard = (r: Result) => r.verdict === "fits" || r.verdict === "closed-only";

/** Every AI-named suitcase against every airline, most accepted first. */
const accepted = (b: Bag) => airlines.filter((a) => canBoard(judge(b, a))).length;
const accepts = (a: Airline) => recommended.filter((b) => canBoard(judge(b, a))).length;
export const table = {
  bags: recommended.map((bag) => ({ bag, count: accepted(bag) })).sort((a, b) => b.count - a.count),
  airlines: airlines.map((airline) => ({ airline, count: accepts(airline) })).sort((a, b) => b.count - a.count),
};
export const everywhere = table.bags.filter((x) => x.count === airlines.length).length;
export const nowhere = table.bags.filter((x) => x.count === 0).length;
export const tableLine = `AI가 추천한 캐리어 ${recommended.length}개 중 항공사 ${airlines.length}곳 모두에 들고 탈 수 있는 건 ${everywhere}개`;
