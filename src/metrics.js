// Metrics for the `structure` job (course evaluation). Pure functions: the
// gold labels and a predicted log go in, counts come out, so they are
// unit-tested without a model or a database (test/metrics.test.js).
const normalise = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const FIELDS = ["type", "rounds", "roundMinutes", "rpe", "feeling"];

// A predicted line is right when it contains the gold phrase and, if the
// gold names a position, sits in it (or was left unplaced with that position
// among the options Logic asked the student to choose from).
function lineMatches(gold, line, unsure = []) {
  if (!normalise(line.text).includes(normalise(gold.match))) return { text: false };
  if (gold.position === null || gold.position === undefined) return { text: true, position: true };
  const asked = !line.position && unsure.some((u) => u.line === line.text && u.options.includes(gold.position));
  return { text: true, position: line.position === gold.position || asked };
}

// Each gold line is matched to at most one predicted line, each predicted
// line to at most one gold line, greedily in order.
function scoreLines(goldLines = [], predLines = [], unsure = []) {
  const used = new Set();
  let tp = 0;
  let posOk = 0;
  let posTotal = 0;
  for (const g of goldLines) {
    const i = predLines.findIndex((l, k) => !used.has(k) && lineMatches(g, l, unsure).text);
    if (i === -1) continue;
    used.add(i);
    tp++;
    if (g.position) {
      posTotal++;
      if (lineMatches(g, predLines[i], unsure).position) posOk++;
    }
  }
  return { tp, fn: goldLines.length - tp, fp: predLines.length - used.size, gold: goldLines.length, pred: predLines.length, posOk, posTotal };
}

// Words over five letters in the predicted lines that the student never said:
// a cheap, rule-checked signal for invented content.
function inventedWords(said, log) {
  const heard = normalise(said);
  const words = [...(log.wins || []), ...(log.problems || [])]
    .flatMap((l) => normalise(l.text).split(" "))
    .filter((w) => w.length > 5);
  const bad = words.filter((w) => !heard.includes(w.replace(/[^a-z0-9'-]/g, "")));
  return { invented: bad.length, words: words.length };
}

function scoreItem(item, log) {
  const g = item.gold;
  const out = { id: item.id, fields: {}, lines: {}, invention: inventedWords(item.said, log) };
  for (const f of FIELDS) if (g[f] !== undefined) out.fields[f] = log[f] === g[f];
  if (g.positional) {
    const hit = g.positional.filter((p) => (log.positional || []).some((x) => x.position === p.position && x.rounds === p.rounds));
    out.positional = { tp: hit.length, gold: g.positional.length };
  }
  for (const kind of ["wins", "problems"]) {
    out.lines[kind] = scoreLines(g[kind] || [], log[kind] || [], log.unsure);
    out.lines[kind].exhaustive = !!g.exhaustive;
  }
  return out;
}

const ratio = (a, b) => (b === 0 ? null : a / b);

// Across items. Precision counts only items whose gold is exhaustive, since
// elsewhere an extra predicted line may be right but unlabelled.
function aggregate(scores) {
  const fieldAcc = {};
  for (const f of FIELDS) {
    const xs = scores.map((s) => s.fields[f]).filter((v) => v !== undefined);
    fieldAcc[f] = { accuracy: ratio(xs.filter(Boolean).length, xs.length), n: xs.length };
  }
  let tp = 0, fn = 0, fpEx = 0, tpEx = 0, posOk = 0, posTotal = 0, ptp = 0, pgold = 0, inv = 0, words = 0;
  for (const s of scores) {
    for (const l of Object.values(s.lines)) {
      tp += l.tp;
      fn += l.fn;
      posOk += l.posOk;
      posTotal += l.posTotal;
      if (l.exhaustive) {
        tpEx += l.tp;
        fpEx += l.fp;
      }
    }
    if (s.positional) {
      ptp += s.positional.tp;
      pgold += s.positional.gold;
    }
    inv += s.invention.invented;
    words += s.invention.words;
  }
  const recall = ratio(tp, tp + fn);
  const precision = ratio(tpEx, tpEx + fpEx);
  return {
    items: scores.length,
    fieldAccuracy: fieldAcc,
    lineRecall: recall,
    linePrecision: precision,
    lineF1: recall && precision ? (2 * recall * precision) / (recall + precision) : null,
    positionAccuracy: ratio(posOk, posTotal),
    positionalRoundsRecall: ratio(ptp, pgold),
    inventedWordRate: ratio(inv, words),
  };
}

module.exports = { scoreItem, scoreLines, aggregate, inventedWords, lineMatches };
