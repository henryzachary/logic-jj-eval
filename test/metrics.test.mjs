import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const { scoreItem, aggregate, scoreLines } = createRequire(import.meta.url)("../src/metrics.js");

const item = {
  id: "t",
  said: "we rolled six rounds and I kept losing the underhook in half guard but the hip bump sweep worked",
  gold: {
    rounds: 6,
    rpe: 7,
    problems: [{ match: "underhook", position: "halfbot" }],
    wins: [{ match: "hip bump", position: "closed" }],
    exhaustive: true,
  },
};

describe("scoreItem", () => {
  it("scores a correct log", () => {
    const s = scoreItem(item, {
      rounds: 6,
      rpe: 7,
      problems: [{ text: "Kept losing the underhook", position: "halfbot" }],
      wins: [{ text: "Hip bump sweep worked", position: "closed" }],
    });
    expect(s.fields).toEqual({ rounds: true, rpe: true });
    expect(s.lines.problems).toMatchObject({ tp: 1, fn: 0, fp: 0, posOk: 1, posTotal: 1 });
    expect(aggregate([s]).lineF1).toBe(1);
  });

  it("counts a wrong position, a miss and an extra line", () => {
    const s = scoreItem(item, {
      rounds: 5,
      rpe: 7,
      problems: [{ text: "Kept losing the underhook", position: "side" }, { text: "Got tired early", position: null }],
      wins: [],
    });
    expect(s.fields.rounds).toBe(false);
    expect(s.lines.problems).toMatchObject({ tp: 1, fp: 1, posOk: 0, posTotal: 1 });
    expect(s.lines.wins).toMatchObject({ tp: 0, fn: 1 });
    const a = aggregate([s]);
    expect(a.lineRecall).toBe(0.5);
    expect(a.positionAccuracy).toBe(0);
  });

  it("accepts an unplaced line when Logic asked with the right option", () => {
    const l = scoreLines([{ match: "underhook", position: "halfbot" }], [{ text: "Lost the underhook", position: null }], [
      { line: "Lost the underhook", options: ["halfbot", "closed"] },
    ]);
    expect(l.posOk).toBe(1);
  });

  it("flags words the student never said", () => {
    const s = scoreItem(item, { problems: [{ text: "Kept losing the underhook against a wrestler", position: null }], wins: [] });
    expect(s.invention.invented).toBeGreaterThan(0);
  });
});
