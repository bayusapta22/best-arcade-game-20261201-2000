// Deterministic screenshot scenes behind ?shot=start|play|surge|end&seed=N.
// Each scene plays the real rules forward from a fresh seeded world for a
// fixed number of steps, with a simple autopilot (chase the lowest core,
// dodge the nearest scrap), so every frame is what real play looks like
// and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { createWorld, updateWorld } from './world.js';

// The autopilot's input for one step. `skill` 1.0 is sharp; lower values
// react later and sloppier, which is how the `end` scene loses.
//
// The rule that makes it survive: once a scrap is lined up above the
// drone, the drone stays clear of that scrap's column until the scrap has
// passed the drone line — it never drifts back underneath a threat it just
// dodged. And it never chases a core that has scrap falling onto it.
function autopilotInput(world, skill) {
  const input = {
    left: false,
    right: false,
    mouseX: null,
    mouseActive: false,
    pressed: { enter: false, restart: false, pause: false, any: false },
  };
  const droneX = world.droneX;
  const horizon = 240 * skill + 120; // how far up it looks for threats
  const clear = 175; // keep this far from a threat's column
  let target = droneX;

  // The most urgent threat: the scrap closest to the drone line whose
  // column the drone is still inside.
  let threat = null;
  for (const item of world.items) {
    if (item.kind !== 'scrap') continue;
    const dy = PLAYER.y - item.y;
    if (dy < 0 || dy > horizon) continue;
    if (Math.abs(item.x - droneX) < clear && (!threat || item.y > threat.y)) threat = item;
  }
  if (threat) {
    // Step to the side with more room, far enough to clear the column.
    const roomRight = FIELD.width - PLAYER.halfWidth - droneX;
    const roomLeft = droneX - PLAYER.halfWidth;
    const away = threat.x <= droneX ? 1 : -1;
    const dir = away > 0 ? (roomRight > 150 ? 1 : -1) : (roomLeft > 150 ? -1 : 1);
    target = Math.max(PLAYER.halfWidth, Math.min(FIELD.width - PLAYER.halfWidth, threat.x + dir * clear));
  } else {
    // Chase the lowest core (or shield/surge), skipping any with scrap
    // falling onto it.
    let best = null;
    for (const item of world.items) {
      if (item.kind !== 'core' && item.kind !== 'shield' && item.kind !== 'surge') continue;
      let guarded = false;
      for (const scrap of world.items) {
        if (scrap.kind !== 'scrap') continue;
        if (Math.abs(scrap.x - item.x) < 80 && scrap.y < item.y && item.y - scrap.y < 240) {
          guarded = true;
          break;
        }
      }
      if (guarded) continue;
      if (!best || item.y > best.y) best = item;
    }
    if (best) target = best.x;
  }

  const dead = 6;
  if (target < droneX - dead) input.left = true;
  else if (target > droneX + dead) input.right = true;
  return input;
}

// Run `steps` fixed steps of autopilot play.
function simulate(world, steps, skill) {
  const events = [];
  for (let i = 0; i < steps; i++) {
    const input = autopilotInput(world, skill);
    updateWorld(world, input, STEP, events);
    if (world.state === 'over') break;
  }
  return events;
}

// Build the world for a named scene. Returns the world, ready to render.
export function buildShotScene(name, seed) {
  const world = createWorld(seed);
  if (name === 'start') {
    // Title screen, ~5 s of starfield drift.
    world.state = 'title';
    world.time = 5;
    return world;
  }

  world.state = 'play';
  if (name === 'play') {
    // ~26 s mid-wave: combo should be at x3 or better by now.
    simulate(world, Math.round(26 / STEP), 1.0);
    return world;
  }

  if (name === 'surge') {
    // Play until a surge star is active, then a few more seconds so the
    // surge bar and a near-miss flash are on screen.
    let steps = 0;
    while (world.surgeLeft <= 0 && world.state === 'play' && steps < Math.round(150 / STEP)) {
      const input = autopilotInput(world, 1.0);
      updateWorld(world, input, STEP, []);
      steps++;
    }
    // If the seed never dealt a surge in 150 s (it should), force one in:
    // drop a surge star right above the drone and let it fall in.
    if (world.surgeLeft <= 0 && world.state === 'play') {
      world.items.push({ kind: 'surge', x: world.droneX, y: PLAYER.y - 260, vy: 200, r: 14, spin: 0, angle: 0, phase: 0, zig: false, comet: false, passed: false, scored: false });
      simulate(world, Math.round(2 / STEP), 1.0);
    } else {
      simulate(world, Math.round(3 / STEP), 1.0);
    }
    return world;
  }

  if (name === 'end') {
    // Sloppy autopilot with a short horizon: it keeps up while the field
    // is slow, then gets caught once the waves speed up.
    simulate(world, Math.round(180 / STEP), 0.45);
    // If it somehow survived 3 minutes, stop dodging entirely.
    while (world.state === 'play') {
      const input = { left: false, right: false, mouseX: null, mouseActive: false, pressed: { enter: false, restart: false, pause: false, any: false } };
      updateWorld(world, input, STEP, []);
    }
    // Let the game-over screen settle: shake decayed, floats faded.
    world.shake = 0;
    world.floats = [];
    world.time += 1.2;
    return world;
  }

  // Unknown scene: title, as a safe default.
  world.state = 'title';
  world.time = 5;
  return world;
}
