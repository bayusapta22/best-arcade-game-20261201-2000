// All canvas drawing: background, drone, items, HUD, title, game over.
// Procedural shapes only — circles, polygons, glow via shadowBlur.
// Nothing here mutates the world; it only reads it.
import { FIELD, PLAYER, SCORE, RULES } from './config.js';

function star(ctx, cx, cy, points, outer, inner, rotation) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function heart(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -5);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#0b1030');
  g.addColorStop(0.55, '#141a4d');
  g.addColorStop(1, '#1d1450');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Parallax starfield, drifting slowly down, twinkling.
  for (let layer = 0; layer < world.stars.length; layer++) {
    for (const s of world.stars[layer]) {
      const y = (s.y + world.time * s.speed) % FIELD.height;
      const twinkle = 0.55 + 0.45 * Math.sin(world.time * 2 + s.tw);
      ctx.globalAlpha = twinkle * (0.5 + layer * 0.22);
      ctx.fillStyle = layer === 2 ? '#cfe4ff' : '#8fa8e8';
      ctx.beginPath();
      ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Faint horizon glow behind the drone lane.
  const hg = ctx.createRadialGradient(FIELD.width / 2, FIELD.height + 60, 60, FIELD.width / 2, FIELD.height + 60, 520);
  hg.addColorStop(0, 'rgba(64, 224, 255, 0.14)');
  hg.addColorStop(1, 'rgba(64, 224, 255, 0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawDrone(ctx, world) {
  const x = world.droneX;
  const y = PLAYER.y;
  const blink = world.invulnerableLeft > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.droneTilt);
  if (blink) ctx.globalAlpha = 0.35;

  // Thruster flame.
  const flame = 10 + Math.sin(world.time * 28) * 4;
  ctx.fillStyle = '#ff9a3d';
  ctx.shadowColor = '#ff7a1a';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(-9, 14);
  ctx.lineTo(0, 14 + flame);
  ctx.lineTo(9, 14);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // Hull: a sleek dart.
  ctx.fillStyle = '#19d3e6';
  ctx.shadowColor = '#19d3e6';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(30, 2);
  ctx.lineTo(42, 12);
  ctx.lineTo(16, 14);
  ctx.lineTo(0, 10);
  ctx.lineTo(-16, 14);
  ctx.lineTo(-42, 12);
  ctx.lineTo(-30, 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  // Cockpit + wing stripes.
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.ellipse(0, -4, 9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b5f7a';
  ctx.fillRect(-34, 4, 18, 3);
  ctx.fillRect(16, 4, 18, 3);
  ctx.restore();

  // Near-miss flash: a cyan arc on the side the scrap slipped past.
  if (world.flash > 0) {
    ctx.save();
    ctx.globalAlpha = world.flash;
    ctx.strokeStyle = '#7ae0ff';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#7ae0ff';
    ctx.shadowBlur = 16;
    const side = world.flashSide;
    ctx.beginPath();
    ctx.arc(x, y, 58, side < 0 ? Math.PI * 0.6 : -Math.PI * 0.6, side < 0 ? Math.PI * 1.4 : Math.PI * 0.4, side < 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawItem(ctx, item, time) {
  ctx.save();
  ctx.translate(item.x, item.y);
  if (item.kind === 'core') {
    const pulse = 1 + Math.sin(time * 6 + item.phase) * 0.08;
    ctx.rotate(item.angle * 0.15);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffd94d';
    ctx.shadowColor = '#ffb400';
    ctx.shadowBlur = 18;
    star(ctx, 0, 0, 5, 17, 7, -Math.PI / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3b0';
    star(ctx, 0, 0, 5, 9, 4, -Math.PI / 2);
    ctx.fill();
  } else if (item.kind === 'scrap') {
    ctx.rotate(item.angle);
    ctx.fillStyle = '#a4132e';
    ctx.shadowColor = '#ff2a4d';
    ctx.shadowBlur = 12;
    // Jagged shard.
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(13, -6);
    ctx.lineTo(18, 8);
    ctx.lineTo(6, 18);
    ctx.lineTo(-8, 14);
    ctx.lineTo(-18, 4);
    ctx.lineTo(-12, -12);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, -2);
    ctx.lineTo(0, 8);
    ctx.lineTo(-6, -1);
    ctx.closePath();
    ctx.fill();
    if (item.comet) {
      ctx.strokeStyle = 'rgba(255, 90, 90, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.lineTo(-14, 46);
      ctx.stroke();
    }
  } else if (item.kind === 'shield') {
    const pulse = 1 + Math.sin(time * 5 + item.phase) * 0.1;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#1d7a4a';
    ctx.strokeStyle = '#6dff9e';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#6dff9e';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#eafff1';
    ctx.fillRect(-2.5, -8, 5, 16);
    ctx.fillRect(-8, -2.5, 16, 5);
  } else if (item.kind === 'surge') {
    const pulse = 1 + Math.sin(time * 8 + item.phase) * 0.16;
    ctx.rotate(item.angle * 0.3);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff7ae0';
    ctx.shadowColor = '#ff2ad4';
    ctx.shadowBlur = 24;
    star(ctx, 0, 0, 6, 18, 7, -Math.PI / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffe3f7';
    star(ctx, 0, 0, 6, 9, 4, -Math.PI / 2);
    ctx.fill();
    // Orbiting ring so it reads as special at a glance.
    ctx.strokeStyle = 'rgba(255, 122, 224, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 24, time * 2, time * 2 + Math.PI * 1.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFloats(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px system-ui, sans-serif';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.left));
    ctx.fillStyle = f.color;
    ctx.shadowColor = f.color;
    ctx.shadowBlur = 10;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Lives: hearts, top-left.
  for (let i = 0; i < RULES.maxLives; i++) {
    const x = 34 + i * 34;
    heart(ctx, x, 34, 26, i < world.lives ? '#ff4d6d' : 'rgba(255, 77, 109, 0.22)');
  }

  // Score, top-centre.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255, 217, 77, 0.8)';
  ctx.shadowBlur = 14;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 46);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 66);
  ctx.restore();

  // Combo meter under the score.
  const mult = Math.max(1, Math.min(world.combo, SCORE.comboMax));
  const comboFrac = Math.min(world.combo, SCORE.comboMax) / SCORE.comboMax;
  const barW = 150;
  const barX = FIELD.width / 2 - barW / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(barX, 76, barW, 8);
  ctx.fillStyle = world.combo > 0 ? '#ffd94d' : 'rgba(255, 217, 77, 0.25)';
  ctx.shadowColor = '#ffb400';
  ctx.shadowBlur = world.combo > 0 ? 8 : 0;
  ctx.fillRect(barX, 76, barW * comboFrac, 8);
  ctx.shadowBlur = 0;
  ctx.textAlign = 'center';
  ctx.fillStyle = world.combo > 0 ? '#ffd94d' : 'rgba(255, 255, 255, 0.45)';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(world.combo > 0 ? `COMBO x${mult}` : 'COMBO x1', FIELD.width / 2, 104);
  ctx.restore();

  // Wave, top-right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, FIELD.width - 28, 40);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${world.coresThisWave} / ${RULES.coresPerWave} CORES`, FIELD.width - 28, 62);
  ctx.restore();

  // Surge timer bar, under the wave.
  if (world.surgeLeft > 0) {
    const w = 130;
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff7ae0';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`SURGE x2 — ${Math.ceil(world.surgeLeft)}s`, FIELD.width - 28, 92);
    ctx.fillStyle = 'rgba(255, 122, 224, 0.25)';
    ctx.fillRect(FIELD.width - 28 - w, 100, w, 7);
    ctx.fillStyle = '#ff7ae0';
    ctx.fillRect(FIELD.width - 28 - w, 100, w * (world.surgeLeft / SCORE.surgeSeconds), 7);
    ctx.restore();
  }

  // Wave banner.
  if (world.bannerLeft > 0 && world.banner !== '') {
    const a = Math.min(1, world.bannerLeft / 0.5);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.shadowColor = '#ffb400';
    ctx.shadowBlur = 24;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText(world.banner, FIELD.width / 2, FIELD.height / 2 - 60);
    ctx.restore();
  }
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(5, 8, 26, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Big star-crest above the title.
  ctx.save();
  ctx.translate(FIELD.width / 2, 150);
  ctx.rotate(Math.sin(world.time * 0.8) * 0.12);
  ctx.fillStyle = '#ffd94d';
  ctx.shadowColor = '#ffb400';
  ctx.shadowBlur = 30;
  star(ctx, 0, 0, 5, 52, 22, -Math.PI / 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#19d3e6';
  ctx.shadowBlur = 26;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('STARFALL', FIELD.width / 2, 300);
  ctx.fillStyle = '#ffd94d';
  ctx.shadowColor = '#ffb400';
  ctx.fillText('SALVAGE', FIELD.width / 2, 388);
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Catch the gold cores. Dodge the scrap.', FIELD.width / 2, 448);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Arrows / A D or mouse to fly  •  P pause  •  R restart', FIELD.width / 2, 486);
  ctx.fillText('Near-miss a scrap for a RISKY +5  •  Shield repairs  •  Surge star doubles points', FIELD.width / 2, 514);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#19d3e6';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER', FIELD.width / 2, 596);
  ctx.restore();
}

function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 26, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P to keep flying  •  R to restart', FIELD.width / 2, FIELD.height / 2 + 34);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 26, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#ff5a5a';
  ctx.shadowColor = '#ff2a4d';
  ctx.shadowBlur = 24;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 272);
  ctx.fillStyle = '#ffd94d';
  ctx.shadowColor = '#ffb400';
  ctx.shadowBlur = 18;
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText(String(world.score), FIELD.width / 2, 352);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffffff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(`Best combo  x${Math.max(1, Math.min(world.bestCombo, SCORE.comboMax))}      Wave ${world.wave}      Cores ${world.cores}`, FIELD.width / 2, 420);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#19d3e6';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 500);
  ctx.restore();
}

// One frame: background, items, drone, floats, HUD, and the screen overlay.
export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    // Deterministic wobble (sin of time), not Math.random: the same scene
    // must render the same pixels on every run.
    ctx.translate(Math.sin(world.time * 91) * world.shake * 0.5, Math.cos(world.time * 113) * world.shake * 0.5);
  }
  drawBackground(ctx, world);
  for (const item of world.items) drawItem(ctx, item, world.time);
  if (world.state !== 'title') drawDrone(ctx, world);
  drawFloats(ctx, world);
  if (world.state !== 'title') drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'pause') drawPause(ctx);
  if (world.state === 'over') drawGameOver(ctx, world);
  ctx.restore();
}
