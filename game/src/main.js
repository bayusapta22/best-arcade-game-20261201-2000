// Boot, game loop, screen state machine. Wires ?shot= for the screenshot
// scenes and keyboard/mouse play for a human.
import { FIELD, STEP } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { render } from './render.js';
import { createInput, bindInput, clearPressed } from './input.js';
import {
  createAudio,
  unlockAudio,
  playPickup,
  playHit,
  playRisky,
  playShield,
  playSurge,
  playWave,
  playGameOver,
} from './audio.js';
import { buildShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const audio = createAudio();
const input = createInput();
bindInput(input, canvas);

function playSound(audio, event, world) {
  switch (event) {
    case 'pickup':
      playPickup(audio, world.combo);
      break;
    case 'hit':
      playHit(audio);
      break;
    case 'risky':
      playRisky(audio);
      break;
    case 'shield':
      playShield(audio);
      break;
    case 'surge':
      playSurge(audio);
      break;
    case 'wave':
      playWave(audio);
      break;
    case 'over':
      playGameOver(audio);
      break;
    default:
      break;
  }
}

if (shot) {
  // Screenshot mode: build the scene synchronously and paint exactly one
  // frame. No loop, no audio, no waiting — the frame is deterministic.
  const world = buildShotScene(shot, seed);
  render(ctx, world);
  document.title = `Starfall Salvage — ${shot}`;
} else {
  // Interactive mode: a fresh seed every run, so no two games play alike.
  // (Screenshot scenes use their own fixed seeds in shots.js.)
  const freshSeed = () => (Date.now() % 2147483646) + 1;
  let world = createWorld(freshSeed());
  world.state = 'title';
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;

    // Edge-triggered keys first.
    if (input.pressed.any) unlockAudio(audio);
    if (input.pressed.enter && world.state === 'title') {
      world.state = 'play';
    } else if (input.pressed.restart) {
      world = createWorld(freshSeed());
      world.state = 'play';
    } else if (input.pressed.pause && (world.state === 'play' || world.state === 'pause')) {
      world.state = world.state === 'play' ? 'pause' : 'play';
    } else if (input.pressed.any && world.state === 'over') {
      world = createWorld(freshSeed());
      world.state = 'play';
    }
    clearPressed(input);

    if (world.state === 'play') {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        const events = [];
        updateWorld(world, input, STEP, events);
        for (const event of events) playSound(audio, event, world);
        accumulator -= STEP;
        if (world.state !== 'play') break;
      }
    } else if (world.state === 'title' || world.state === 'over') {
      // Keep the starfield drifting behind the title / game-over screens.
      world.time += elapsed;
    }

    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
