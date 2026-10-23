// One call to a model: the note goes in, a validated log comes out, with the
// time and tokens it took. Needs ANTHROPIC_API_KEY unless `fake` is set.
const Anthropic = require("@anthropic-ai/sdk");
const { log, jsonSchema } = require("./schema");
const { VARIANTS } = require("./prompts");
const { fake } = require("./fake");
const prices = require("./prices.json");

let client;
const costOf = (model, usage) => {
  const p = prices[model];
  return p ? ((usage.input_tokens || 0) * p.input + (usage.output_tokens || 0) * p.output) / 1e6 : 0;
};

async function structure({ model, variant, said, useFake }) {
  const t0 = Date.now();
  if (useFake) return { log: log.parse(stripExtra(fake(said))), ms: Date.now() - t0, cost: 0 };
  client ??= new Anthropic();
  const res = await client.messages.create({
    model,
    max_tokens: 2000,
    system: VARIANTS[variant](),
    messages: [{ role: "user", content: `Spoken note:\n"""${said}"""` }],
    tools: [{ name: "log_session", description: "Record the structured log", input_schema: jsonSchema() }],
    tool_choice: { type: "tool", name: "log_session" },
  });
  const block = res.content.find((b) => b.type === "tool_use");
  if (!block) throw new Error(`no tool call (stop_reason ${res.stop_reason})`);
  return { log: log.parse(block.input), ms: Date.now() - t0, cost: costOf(model, res.usage) };
}

const stripExtra = ({ _positions, ...rest }) => rest;

module.exports = { structure };
