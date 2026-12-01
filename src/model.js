// One call to a model: the note goes in, a validated log comes out, with the
// time and tokens it took. Needs ANTHROPIC_API_KEY unless `fake` is set.
//
// Forcing the tool (tool_choice "tool") is refused by models that think on
// every call (Sonnet and Opus 5.5), so when a forced call is refused the
// same request is sent again with tool_choice "auto" and a line asking the
// model to answer only through the tool. Models that take the forced call
// (Haiku 5.5) are unchanged.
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

const TOOL = { name: "log_session", description: "Record the structured log", input_schema: jsonSchema() };
const ONLY_TOOL = "\n\nAnswer only by calling the log_session tool, once.";

// Models found this run to refuse a forced tool call, so later calls go
// straight to "auto" instead of failing first.
const noForce = new Set();

async function ask(model, system, said, forced) {
  return client.messages.create({
    model,
    max_tokens: 16000,
    system: forced ? system : system + ONLY_TOOL,
    messages: [{ role: "user", content: `Spoken note:\n"""${said}"""` }],
    tools: [TOOL],
    tool_choice: forced ? { type: "tool", name: "log_session" } : { type: "auto" },
  });
}

async function structure({ model, variant, said, useFake }) {
  const t0 = Date.now();
  if (useFake) return { log: log.parse(stripExtra(fake(said))), ms: Date.now() - t0, cost: 0 };
  client ??= new Anthropic();
  const system = VARIANTS[variant]();
  let res;
  if (noForce.has(model)) res = await ask(model, system, said, false);
  else {
    try {
      res = await ask(model, system, said, true);
    } catch (err) {
      if (!(err instanceof Anthropic.BadRequestError)) throw err;
      noForce.add(model);
      res = await ask(model, system, said, false);
    }
  }
  const block = res.content.find((b) => b.type === "tool_use");
  if (!block) throw new Error(`no tool call (stop_reason ${res.stop_reason})`);
  return { log: log.parse(block.input), ms: Date.now() - t0, cost: costOf(model, res.usage) };
}

const stripExtra = ({ _positions, ...rest }) => rest;

module.exports = { structure };
