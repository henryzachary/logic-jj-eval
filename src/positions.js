const { positions } = require("../data/positions.json");

const IDS = positions.map((p) => p.id);
const list = () => positions.map((p) => `${p.id}: ${p.name}`).join("\n");

module.exports = { IDS, list };
