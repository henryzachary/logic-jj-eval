# Logic: Evaluating LLMs on Spoken Jiu-Jitsu Training Notes

CSI-4130/5130 Artificial Intelligence, course project (solo).

**Product context:** this evaluation is part of Ozu Jiu-Jitsu, live on the US App Store: https://apps.apple.com/us/app/ozu-jiu-jitsu/id6826702189 (the product code is private, as agreed with the instructor).

**Status:** complete (2026-12-01). Report: [report/report.pdf](report/report.pdf). Video presentation: https://drive.google.com/file/d/1pMX4CWsfuVveT8ireQOEa8zPZMbTd2KR/view

## Problem

Jiu-jitsu students learn from what happens in training, but most forget it within a day, and writing a good journal takes effort. **Logic**, the author's training-journal app, lowers that effort: the student says how a session went, and an LLM turns the speech into a structured log (what worked, what went wrong, which positions, rounds, effort).

The task is hard for an LLM because the output must stay *faithful* to the student's words, since an invented line or a wrong position makes the journal worse than none. This project asks:

1. Which model and prompt reads a spoken training note best, and at what cost and latency?
2. How much do the prompt's rules, the position list and schema-constrained output each contribute to accuracy and faithfulness?

## Scope

The product (Logic) is private and is not in this repository, as agreed with the instructor: only the publishable part is shared. This repository is a self-contained evaluation of one task from the product, turning a spoken note into a structured log (`structure`). It contains no product code, product prompts or product data. The prompts here were written for the course.

## Method

For each *model x prompt variant*, every labelled note is sent to the model, which must answer through a tool call whose schema is `src/schema.js` (type, rounds, round length, positional rounds, wins, problems, effort, feeling). The answer is validated with zod and scored against hand-made labels.

- **Models:** Claude Haiku, Sonnet and Opus (5.5 family). Sonnet and Opus 5.5 refuse a forced tool call, so for them `src/model.js` sends the same request with `tool_choice` "auto" and one line asking for an answer only through the tool.
- **Prompt variants** (`src/prompts.js`): `minimal` (one sentence, the baseline), `guided` (explicit rules plus the position list), `guided-nopos` (rules without the list).
- **Metrics** (`src/metrics.js`, unit-tested):
  - line recall and precision against labelled lines (precision on items whose labels are exhaustive);
  - position-tag accuracy on matched lines;
  - exact-match accuracy of type, rounds, round length, effort and feeling;
  - positional-round recall;
  - invented-word rate (words in the output the student never said);
  - schema failures, cost and median latency.
- **Qualitative analysis:** side-by-side examples of best and worst outputs and a taxonomy of the errors, in the report.

## Results (2026-12-01)

7 labelled notes x 3 repeats = 21 calls per row.

| Model | Prompt | Invented words | Failed calls | Cost, 21 calls | Median latency |
| --- | --- | --- | --- | --- | --- |
| Haiku 5.5 | minimal (baseline) | 9.6% | 3 of 21 | $0.0058 | 1.11 s |
| Haiku 5.5 | guided | 3.7% | 0 of 21 | $0.0078 | 1.26 s |
| Haiku 5.5 | guided-nopos | 3.5% | 1 of 21 | $0.0067 | 1.21 s |
| Sonnet 5.5 | minimal (baseline) | 2.6% | 0 of 21 | $0.1333 | 1.75 s |
| Sonnet 5.5 | guided | 2.6% | 0 of 21 | $0.1651 | 1.74 s |
| Sonnet 5.5 | guided-nopos | 0.0% | 2 of 21 | $0.1456 | 2.29 s |
| Opus 5.5 | minimal (baseline) | 0.0% | 0 of 21 | $0.3061 | 3.55 s |
| Opus 5.5 | guided | 0.0% | 0 of 21 | $0.3602 | 3.89 s |
| Opus 5.5 | guided-nopos | 0.0% | 0 of 21 | $0.3341 | 3.67 s |

Line recall, precision, position accuracy and effort accuracy were 100% in every row; round count 100% except Sonnet guided (83.3%). The guided prompt cut Haiku's invented words from 9.6% to 3.7% and its failed calls from 3 to 0; Opus invented none. Results from production use of the app (lines kept, time to log, cost) are in the report.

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
report/     final report (PDF)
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
| Dec 1 | Model and prompt runs, report and final repository state |
| Dec 1 | Presentation and demo |

Video presentation: https://drive.google.com/file/d/1pMX4CWsfuVveT8ireQOEa8zPZMbTd2KR/view

## Citations and acknowledgements

- Anthropic Claude models and API (<https://www.anthropic.com>), through the `@anthropic-ai/sdk` package.
- Libraries: zod, dotenv, Vitest.
- SystemBJJ, the author's earlier private teaching tool: some components of the product were adapted from it. None of that code is in this repository.
- Related work: Maynez et al. (2020), faithfulness in abstractive summarization; Lewis et al. (2020), retrieval-augmented generation; Zheng et al. (2023), LLM-as-a-judge. Full list in the report.
- Claude Code (Anthropic) was used as a coding assistant during development, as approved by the instructor. Claude (Anthropic) was used to organise the report and slides from the project's documentation.
