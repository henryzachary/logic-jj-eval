// The shape every model must answer in. Fields a student did not mention are
// null or empty; the model is never asked to guess them.
const { z } = require("zod");
const { IDS } = require("./positions");

const line = z.object({
  text: z.string().describe("One point, in the student's own words, short"),
  position: z.enum(IDS).nullable().describe("The position it happened in, or null if unclear"),
});

const log = z.object({
  type: z.enum(["gi", "nogi", "open_mat", "drilling"]).nullable(),
  rounds: z.int().nullable().describe("Open rounds, if said"),
  roundMinutes: z.int().nullable().describe("Minutes per open round, if said"),
  positional: z.array(z.object({ position: z.enum(IDS), rounds: z.int() })).max(8),
  wins: z.array(line).max(5),
  problems: z.array(line).max(5),
  rpe: z.int().nullable().describe("How hard, 0 to 10, only if said"),
  feeling: z.enum(["great", "good", "ok", "tired", "sore", "hurt"]).nullable(),
});

module.exports = { log, jsonSchema: () => z.toJSONSchema(log) };
