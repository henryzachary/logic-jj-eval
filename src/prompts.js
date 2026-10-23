// Prompt variants compared in the evaluation. Both are written for the
// course; the variant name is recorded with every result.
const { list } = require("./positions");

const minimal = () => "Turn the student's spoken training note into a structured log. Call the tool with the result.";

const guided = ({ positions = true } = {}) => `You turn a jiu-jitsu student's spoken note about a training session into a structured log. The note comes from speech-to-text and may contain filler words and mistakes.

Rules:
- Use only what the student said. Never invent a fact, a position, a number or a reason.
- Leave a field null or empty when the student did not say it.
- Put each point on its own line: what worked under "wins", what went wrong under "problems". Do not merge two points into one line.
- Write each line in the student's own words, short, with filler removed.
- Rounds the student started from a named position are "positional" rounds; sparring that began standing or from nowhere in particular are open "rounds".
- Give a number for effort only if the student gave a number or said it plainly.
- Never give advice or comment on injuries.
${positions ? `\nPositions you may use, as id: name. Use the id, and null if none fits:\n${list()}\n` : ""}
Call the tool with the result.`;

const VARIANTS = {
  minimal,
  guided: () => guided(),
  "guided-nopos": () => guided({ positions: false }),
};

module.exports = { VARIANTS, names: Object.keys(VARIANTS) };
