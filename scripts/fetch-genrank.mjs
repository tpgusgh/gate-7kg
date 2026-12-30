// Weekly: reads one GenRank question and writes data/genrank.json.
// Any failure exits non-zero before writing, so last week's file stays.
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const QUESTION = "carry-suitcases-frequent-flyers-ko";
const root = new URL("../", import.meta.url);

async function get(path, key) {
  const res = await fetch(`https://www.genrank.com/api/v2${path}${path.includes("?") ? "&" : "?"}language=ko`, {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`GenRank ${path}: HTTP ${res.status}`);
  return res.json();
}

export function summarize(data, bags) {
  if (!data?.week_start || !data.models?.length || !data.responses?.length || !data.entities?.length || !data.cells_4w?.cells?.length)
    throw new Error("GenRank answer is empty or has changed shape");
  const names = new Map(data.models.map((m) => [m.model_id, m.name]));
  const slugOf = new Map(data.entities.map((e) => [e.id, e.slug]));
  const products = {};
  for (const bag of bags) {
    const mine = new Set(bag.genrank);
    const perModel = new Map();
    const pages = new Set(); // which GenRank product pages these mentions come from
    for (const c of data.cells_4w.cells) {
      if (!mine.has(slugOf.get(c.entity_id))) continue;
      const slug = slugOf.get(c.entity_id);
      if (c.mentions > 0) pages.add(slug);
      // One answer can name two spellings of a product, so take the larger count per model, never the sum.
      const old = perModel.get(c.model_id) ?? 0;
      perModel.set(c.model_id, Math.max(old, c.mentions));
    }
    products[bag.slug] = {
      mentions: [...perModel.values()].reduce((a, b) => a + b, 0),
      pages: [...pages].sort((a, b) => b.length - a.length), // the longest name is the most specific page
      models: [...perModel].filter(([, n]) => n > 0).map(([id]) => names.get(id) ?? id),
      thisWeek: data.responses
        .filter((r) => r.entities.some((e) => mine.has(e.slug)))
        .map((r) => names.get(r.model_id) ?? r.model_id),
    };
  }
  if (!Object.values(products).some((p) => p.mentions > 0)) throw new Error("No known suitcase in the GenRank answer");
  const trials = new Map();
  for (const c of data.cells_4w.cells) trials.set(c.model_id, Math.max(trials.get(c.model_id) ?? 0, c.trials));
  return {
    question: { slug: data.question.slug, text: data.question.text, category: data.question.categories[0] },
    week: data.week_start,
    fromWeek: data.cells_4w.from_week,
    models: data.models.map((m) => m.name),
    trials: [...trials.values()].reduce((a, b) => a + b, 0),
    products,
  };
}

// A week can list several runs, including small manual re-runs that fail. Only the scheduled ones measure the index.
export function weekIsFinal(runs, week) {
  const scheduled = runs.filter((r) => r.week_start === week && r.trigger_type === "scheduled");
  return scheduled.length > 0 && scheduled.every((r) => r.status === "completed");
}

async function main() {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error("GENRANK_API_KEY is not set");
  const bags = JSON.parse(readFileSync(new URL("data/bags.json", root), "utf8"));
  const data = await get(`/questions/${QUESTION}/results`, key);
  const { runs } = await get("/runs", key);
  if (!weekIsFinal(runs, data.week_start)) throw new Error(`Week ${data.week_start} is not final, keeping last week's file`);
  const target = new URL("data/genrank.json", root);
  const temp = new URL("data/genrank.json.tmp", root);
  writeFileSync(temp, JSON.stringify(summarize(data, bags), null, 2) + "\n");
  renameSync(temp, target);
  console.log(`Saved week ${data.week_start}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
