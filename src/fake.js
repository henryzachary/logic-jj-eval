// A free stand-in for a model, so the harness can be checked without a key.
// It reads obvious phrases with rules and is not meant to be good.
const { IDS } = require("./positions");

function fake(said) {
  const num = (re) => {
    const m = said.match(re);
    return m ? Number(m[1]) : null;
  };
  const sentences = said.split(/(?<=[.!?])\s+|,\s+(?=what went wrong|what worked)/i).filter(Boolean);
  const pick = (re) => sentences.filter((s) => re.test(s)).map((s) => ({ text: s.slice(0, 120), position: null }));
  return {
    type: /no.?gi/i.test(said) ? "nogi" : /\bgi\b/i.test(said) ? "gi" : null,
    rounds: num(/(\d+)\s+rounds/i),
    roundMinutes: num(/rounds? of (\d+)/i),
    positional: [],
    wins: pick(/worked|hit|got/i),
    problems: pick(/wrong|lost|kept|stuck/i),
    rpe: num(/\b(\d{1,2})\s*(?:out of 10|\/10)/i),
    feeling: /tired/i.test(said) ? "tired" : null,
    _positions: IDS.length,
  };
}

module.exports = { fake };
