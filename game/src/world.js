// The simulation: falling items, the drone, combo, waves, lives.
// Pure state + fixed-step update — no DOM, no canvas, no audio here, so
// the screenshot scenes can run the exact same rules headlessly.
import { FIELD, PLAYER, SPAWN, FALL, SCORE, RULES, STEP } from './config.js';
import { mulberry32, range, chance } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    time: 0,
    state: 'title', // title | play | pause | over
    score: 0,
    lives: RULES.startLives,
    combo: 0, // consecutive cores caught since the last hit
    bestCombo: 0,
    wave: 1,
    cores: 0, // total cores caught
    coresThisWave: 0,
    waveTime: 0, // seconds since the wave began
    surgeLeft: 0, // seconds of 2x points remaining
    invulnerableLeft: 0,
    spawnIn: 0.5, // seconds until the next spawn
    droneX: FIELD.width / 2,
    droneTilt: 0,
    items: [], // falling things: { kind, x, y, vy, r, spin, phase, zig, scored }
    floats: [], // floating "+10" / "RISKY" texts: { x, y, text, color, left }
    banner: '', // "WAVE 2" banner text, '' when none
    bannerLeft: 0,
    flash: 0, // near-miss flash, 0..1
    flashSide: 0, // -1 left / +1 right of the drone
    shake: 0, // screen shake on hit, px
    over: false,
    stars: makeStars(rng), // parallax starfield, seeded once per world
  };
}

// Three parallax layers of background stars, seeded so title and play
// frames match across runs with the same seed.
function makeStars(rng) {
  const layers = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 46 - layer * 12;
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * FIELD.width,
        y: rng() * FIELD.height,
        r: 0.6 + layer * 0.5 + rng() * 0.9,
        tw: rng() * Math.PI * 2,
        speed: 12 + layer * 26,
      });
    }
    layers.push(stars);
  }
  return layers;
}

function fallSpeed(world) {
  return FALL.baseSpeed * Math.pow(FALL.speedPerWave, world.wave - 1);
}

function spawnInterval(world) {
  return SPAWN.baseInterval / Math.pow(SPAWN.ratePerWave, world.wave - 1);
}

function spawnItem(world) {
  const { rng } = world;
  const roll = rng();
  let kind = 'core';
  if (roll < SPAWN.coreChance) kind = 'core';
  else if (roll < SPAWN.coreChance + SPAWN.scrapChance) kind = 'scrap';
  else if (roll < SPAWN.coreChance + SPAWN.scrapChance + SPAWN.shieldChance) kind = 'shield';
  else kind = 'surge';

  const x = range(rng, SPAWN.margin, FIELD.width - SPAWN.margin);
  const speed = fallSpeed(world);
  const item = {
    kind,
    x,
    y: -30,
    vy: speed * range(rng, 0.85, 1.15),
    r: kind === 'core' ? 15 : kind === 'scrap' ? 17 : 14,
    spin: range(rng, -1.6, 1.6),
    angle: range(rng, 0, Math.PI * 2),
    phase: range(rng, 0, Math.PI * 2),
    zig: false,
    comet: false,
    passed: false, // has it gone below the drone line (near-miss check)?
    scored: false,
  };
  if (kind === 'scrap') {
    if (world.wave >= 2 && chance(rng, 0.35)) item.zig = true;
    if (world.wave >= 3 && chance(rng, 0.25)) {
      item.comet = true;
      item.vy = FALL.cometSpeed * range(rng, 0.9, 1.1);
    }
  }
  world.items.push(item);
}

function multiplier(world) {
  const base = Math.max(1, Math.min(world.combo, SCORE.comboMax));
  return world.surgeLeft > 0 ? base * SCORE.surgeMultiplier : base;
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, left: 1.0 });
}

function advanceWave(world) {
  world.wave += 1;
  world.coresThisWave = 0;
  world.waveTime = 0;
  world.banner = `WAVE ${world.wave}`;
  world.bannerLeft = RULES.bannerSeconds;
}

function catchCore(world, item) {
  world.combo += 1;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
  const points = SCORE.coreBase * multiplier(world);
  world.score += points;
  world.cores += 1;
  world.coresThisWave += 1;
  addFloat(world, item.x, item.y, `+${points}`, '#ffd94d');
  if (world.coresThisWave >= RULES.coresPerWave) advanceWave(world);
}

function hitScrap(world, item) {
  world.lives -= 1;
  world.combo = 0;
  world.invulnerableLeft = RULES.invulnerableSeconds;
  world.shake = 14;
  addFloat(world, world.droneX, PLAYER.y - 44, '-1 LIFE', '#ff5a5a');
  if (world.lives <= 0) {
    world.lives = 0;
    world.state = 'over';
    world.over = true;
  }
}

function catchShield(world, item) {
  if (world.lives < RULES.maxLives) {
    world.lives += 1;
    addFloat(world, item.x, item.y, '+1 LIFE', '#6dff9e');
  } else {
    world.score += 25;
    addFloat(world, item.x, item.y, '+25', '#6dff9e');
  }
}

function catchSurge(world, item) {
  world.surgeLeft = SCORE.surgeSeconds;
  addFloat(world, item.x, item.y, 'SURGE x2!', '#ff7ae0');
}

// Move the drone from keyboard / mouse state. Returns the new x.
export function moveDrone(world, input, dt) {
  const half = PLAYER.halfWidth;
  let x = world.droneX;
  if (input.left) x -= PLAYER.speed * dt;
  if (input.right) x += PLAYER.speed * dt;
  if (input.mouseActive && input.mouseX !== null) {
    const target = Math.max(half, Math.min(FIELD.width - half, input.mouseX));
    const diff = target - x;
    const step = PLAYER.mouseSpeed * dt;
    x += Math.max(-step, Math.min(step, diff));
  }
  x = Math.max(half, Math.min(FIELD.width - half, x));
  world.droneTilt = Math.max(-0.22, Math.min(0.22, (x - world.droneX) * 0.02));
  world.droneX = x;
  return x;
}

// One fixed step of play. `events` collects sound cues for main.js:
// 'pickup' | 'hit' | 'risky' | 'shield' | 'surge' | 'wave' | 'over'.
export function updateWorld(world, input, dt, events) {
  if (world.state !== 'play') return;
  world.time += dt;
  world.waveTime += dt;
  if (world.surgeLeft > 0) world.surgeLeft = Math.max(0, world.surgeLeft - dt);
  if (world.invulnerableLeft > 0) world.invulnerableLeft = Math.max(0, world.invulnerableLeft - dt);
  if (world.bannerLeft > 0) world.bannerLeft = Math.max(0, world.bannerLeft - dt);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt / RULES.flashSeconds);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);

  // Wave advances on the clock too, not just on cores.
  if (world.waveTime >= RULES.waveTimeSeconds) advanceWave(world);

  moveDrone(world, input, dt);

  // Spawn.
  world.spawnIn -= dt;
  if (world.spawnIn <= 0) {
    spawnItem(world);
    world.spawnIn = spawnInterval(world) * range(world.rng, 0.8, 1.2);
  }

  // Fall + collide.
  const dx = world.droneX;
  const dy = PLAYER.y;
  for (let i = world.items.length - 1; i >= 0; i--) {
    const item = world.items[i];
    item.y += item.vy * dt;
    item.angle += item.spin * dt;
    if (item.zig) item.x += Math.sin(world.time * FALL.zigzagFreq + item.phase) * FALL.zigzagAmp * dt;
    if (item.comet) item.x += Math.sin(world.time * 1.4 + item.phase) * 26 * dt;
    item.x = Math.max(10, Math.min(FIELD.width - 10, item.x));

    const nearX = Math.abs(item.x - dx);
    const nearY = Math.abs(item.y - dy);
    const hit = nearX < PLAYER.halfWidth + item.r * 0.55 && nearY < PLAYER.halfHeight + item.r * 0.55;

    if (hit) {
      if (item.kind === 'core') {
        catchCore(world, item);
        events.push('pickup');
      } else if (item.kind === 'scrap') {
        if (world.invulnerableLeft <= 0) {
          hitScrap(world, item);
          events.push('hit');
          if (world.over) events.push('over');
        }
      } else if (item.kind === 'shield') {
        catchShield(world, item);
        events.push('shield');
      } else if (item.kind === 'surge') {
        catchSurge(world, item);
        events.push('surge');
      }
      world.items.splice(i, 1);
      continue;
    }

    // Near-miss: scrap slips past within 12 px of the drone's edge.
    if (!item.passed && item.y > dy + PLAYER.halfHeight + item.r) {
      item.passed = true;
      if (item.kind === 'scrap' && nearX < PLAYER.halfWidth + item.r + SCORE.nearMissPx) {
        world.score += SCORE.riskyBonus;
        world.flash = 1;
        world.flashSide = item.x < dx ? -1 : 1;
        addFloat(world, dx + world.flashSide * 58, dy - 30, `RISKY +${SCORE.riskyBonus}`, '#7ae0ff');
        events.push('risky');
      }
    }

    if (item.y > FIELD.height + 40) world.items.splice(i, 1);
  }

  // Floating texts drift up and fade.
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.y -= 42 * dt;
    f.left -= dt;
    if (f.left <= 0) world.floats.splice(i, 1);
  }

  // Wave banner event for the fanfare.
  if (world.bannerLeft > 0 && world.banner !== '' && !world.bannerPlayed) {
    world.bannerPlayed = true;
    events.push('wave');
  }
  if (world.bannerLeft <= 0) world.bannerPlayed = false;
}

// Reset for a fresh run, keeping the same seed's starfield.
export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  fresh.state = 'play';
  return fresh;
}

export { STEP };
