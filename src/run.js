// Runs the `structure` task over the labelled notes for every model x prompt
// variant, prints the metrics and saves the raw outputs to results/.
//
//   npm run eval:fake                                  free, checks the harness
//   npm run eval -- --models claude-haiku-5-5,claude-sonnet-5-5 --prompts minimal,guided
//   options: --repeats 3   --only author|synthetic
require("dotenv/config");
const fs = require("node:fs");
const path = require("node:path");
const { structure } = require("./model");
const { names } = require("./prompts");
const { scoreItem, aggregate } = require("./metrics");
const { items: all } = require("../data/structure.json");

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};
const pct = (x) => (x === null || x === undefined ? "  n/a" : `${(x * 100).toFixed(1).padStart(5)}%`);

async function runCell({ model, variant, items, repeats, useFake }) {
  const scores = [];
  const runs = [];
  let cost = 0;
  let failures = 0;
  for (const item of items)
    for (let r = 0; r < repeats; r++) {
      try {
        const out = await structure({ model, variant, said: item.said, useFake });
        scores.push(scoreItem(item, out.log));
        cost += out.cost;
        runs.push({ id: item.id, repeat: r, ms: out.ms, log: out.log });
      } catch (err) {
        failures++;
        runs.push({ id: item.id, repeat: r, error: String(err.message || err) });
      }
    }
  const ms = runs.filter((r) => r.ms).map((r) => r.ms).sort((a, b) => a - b);
  return { model, variant, calls: runs.length, failures, cost, latencyMedianMs: ms[Math.floor(ms.length / 2)] ?? null, ...aggregate(scores), runs };
}

async function main() {
  const useFake = process.argv.includes("--fake");
  const only = arg("only");
  const items = only ? all.filter((i) => i.source === only) : all;
  const models = useFake ? ["fake"] : (arg("models", "claude-haiku-5-5") || "").split(",").filter(Boolean);
  const variants = (arg("prompts", "guided") || "").split(",").filter(Boolean);
  for (const v of variants) if (!names.includes(v)) throw new Error(`unknown prompt "${v}"; choose from ${names.join(", ")}`);
  const repeats = Number(arg("repeats", 1));
  const results = [];
  for (const model of models)
    for (const variant of variants) {
      const r = await runCell({ model, variant, items, repeats, useFake });
      results.push(r);
      console.log(
        `${model.padEnd(20)} ${variant.padEnd(13)} recall ${pct(r.lineRecall)}  precision ${pct(r.linePrecision)}  position ${pct(r.positionAccuracy)}  ` +
          `rounds ${pct(r.fieldAccuracy.rounds.accuracy)}  rpe ${pct(r.fieldAccuracy.rpe.accuracy)}  invented ${pct(r.inventedWordRate)}  ` +
          `fail ${r.failures}/${r.calls}  $${r.cost.toFixed(4)}  ${r.latencyMedianMs}ms`,
      );
    }
  fs.mkdirSync(path.join(__dirname, "..", "results"), { recursive: true });
  const file = path.join(__dirname, "..", "results", `structure-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(file, JSON.stringify({ repeats, items: items.length, results }, null, 1));
  console.log(`\nSaved ${path.relative(process.cwd(), file)}`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
