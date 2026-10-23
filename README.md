# Logic: Evaluating LLMs on Spoken Jiu-Jitsu Training Notes

CSI-4130/5130 Artificial Intelligence, course project (solo).

**Status:** proposal and working harness (2026-10-23). Results are added as the work is done.

## Problem

Jiu-jitsu students learn from what happens in training, but most forget it within a day, and writing a good journal takes effort. **Logic**, the author's training-journal app, lowers that effort: the student says how a session went, and an LLM turns the speech into a structured log (what worked, what went wrong, which positions, rounds, effort).

The task is hard for an LLM because the output must stay *faithful* to the student's words, since an invented line or a wrong position makes the journal worse than none. This project asks:

1. Which model and prompt reads a spoken training note best, and at what cost and latency?
2. How much do the prompt's rules, the position list and schema-constrained output each contribute to accuracy and faithfulness?

## Scope

The product (Logic) is private and is not in this repository, as agreed with the instructor: only the publishable part is shared. This repository is a self-contained evaluation of one task from the product, turning a spoken note into a structured log (`structure`). It contains no product code, product prompts or product data. The prompts here were written for the course.

## Method

For each *model x prompt variant*, every labelled note is sent to the model, which must answer through a tool call whose schema is `src/schema.js` (type, rounds, round length, positional rounds, wins, problems, effort, feeling). The answer is validated with zod and scored against hand-made labels.

- **Models:** Claude Haiku, Sonnet and Opus (5.5 family); a non-Anthropic model and an open model if time allows (needs a small adapter; planned).
- **Prompt variants** (`src/prompts.js`): `minimal` (one sentence), `guided` (explicit rules plus the position list), `guided-nopos` (rules without the list). Planned: schema-constrained tool call vs plain JSON text.
- **Metrics** (`src/metrics.js`, unit-tested):
  - line recall and precision against labelled lines (precision on items whose labels are exhaustive);
  - position-tag accuracy on matched lines;
  - exact-match accuracy of type, rounds, round length, effort and feeling;
  - positional-round recall;
  - invented-word rate (words in the output the student never said);
  - schema failures, cost and median latency.
- **Qualitative analysis:** side-by-side examples of best and worst outputs and a taxonomy of the errors, in the report.

## Data

- The author's own spoken training notes from daily use of the app (16 entries after 14 days, growing), labelled by hand from what was said, never from a model's output. Own notes only; no other person's notes are included without written consent.
- Seven synthetic notes in `data/structure.json`, written for the harness (messy speech-to-text, a terse note, a beginner who names no positions, an injury mention, and others), each with the log a correct answer must produce.

`data/structure.json` documents the label format. `data/positions.json` is a short public position list (id and name).

## What was built for this course

Logic grew out of SystemBJJ, a tool the author built to make his own jiu-jitsu teaching more efficient, and was turned into a product for a wider audience of students. The product work began on 2026-10-06, after the course started on 2026-09-03; some of its components were adapted from SystemBJJ. Everything in this repository is new for the course: the evaluation harness, the metrics, the labelled data, the prompt variants, the model comparison and the report.

## Layout

```
data/       labelled notes (structure.json) and the position list
src/        schema, prompt variants, model call, fake model, metrics, runner
test/       unit tests for the metrics
results/    raw model outputs and metric tables, one JSON file per run
report/     final report (PDF), added by November 30
```

## Running it

Needs Node 22.

```bash
npm install
npm test                    # metric unit tests
npm run eval:fake           # free; checks the harness with a rule-based stand-in
cp .env.example .env        # add ANTHROPIC_API_KEY for real runs (costs a few cents)
npm run eval -- --models claude-haiku-5-5,claude-sonnet-5-5 --prompts minimal,guided --repeats 3
```

Each run prints one line per model and prompt and saves everything to `results/`.

## Schedule

| Date | Milestone |
| --- | --- |
| Oct 27 | Repository link submitted |
| Nov 8 | Dataset labelled; metrics checked |
| Nov 20 | All model and prompt runs finished |
| Nov 30 | Report and final repository state |
| Dec 1 and 3 | Presentation and demo |

Video presentation: _link added before the presentation._

## Citations and acknowledgements

- Anthropic Claude models and API (<https://www.anthropic.com>), through the `@anthropic-ai/sdk` package.
- Libraries: zod, dotenv, Vitest.
- SystemBJJ, the author's earlier private teaching tool: some components of the product were adapted from it. None of that code is in this repository.
- Related work to cite in the report: LLM-as-judge evaluation, structured-output reliability, and hallucination and faithfulness in summarisation (references to be added).
- Claude Code (Anthropic) was used as a coding assistant during development, as approved by the instructor.
