// Starfall Salvage — tuning constants. One place for every number the
// game balances on, so a tweak here is a tweak everywhere.
export const FIELD = {
  width: 1280,
  height: 720,
};

export const PLAYER = {
  y: 652, // drone flight line, near the bottom of the field
  halfWidth: 42, // collision half-width of the drone body
  halfHeight: 15,
  speed: 620, // px per second, keyboard
  mouseSpeed: 1400, // px per second, chasing the pointer
  radius: 34, // collision circle used for near-miss checks
};

export const SPAWN = {
  baseInterval: 0.62, // seconds between spawns at wave 1
  ratePerWave: 1.1, // spawn rate +10% per wave
  coreChance: 0.62, // share of spawns that are star-cores
  scrapChance: 0.3, // share that are scrap
  shieldChance: 0.04, // rare: shield cell
  surgeChance: 0.04, // rare: surge star
  margin: 36, // keep spawns inside the field edges
};

export const FALL = {
  baseSpeed: 175, // px per second at wave 1
  speedPerWave: 1.08, // fall speed +8% per wave
  cometSpeed: 330, // fast comet variant, from wave 3
  zigzagAmp: 46, // sideways swing of zigzag scrap, from wave 2
  zigzagFreq: 2.4, // swings per second
};

export const SCORE = {
  coreBase: 10, // points per core before the combo multiplier
  comboMax: 5, // multiplier caps at x5
  riskyBonus: 5, // near-miss scrap bonus
  nearMissPx: 12, // scrap within this of the drone counts as a near-miss
  surgeSeconds: 10, // how long a surge star doubles points
  surgeMultiplier: 2,
};

export const RULES = {
  startLives: 3,
  maxLives: 3,
  coresPerWave: 25, // cores caught to advance a wave
  waveTimeSeconds: 30, // or this many seconds to advance a wave
  invulnerableSeconds: 1.4, // grace after a hit so one scrap can't double-hit
  bannerSeconds: 1.8, // "WAVE 2" banner lifetime
  flashSeconds: 0.35, // RISKY flash lifetime
};

export const STEP = 1 / 60; // fixed simulation step, seconds
