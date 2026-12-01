// Drawing: the valley, its trees and rocks, the campfire's glow, the wolves,
// Ash and the axe — then the night itself, as a darkness overlay with holes
// of warm light cut around every fire and the player's torch.
import { TILE, MAP_W, MAP_H, tileAt } from './world.js';
import { dist } from './rng.js';

const TILE_COLORS = {
  0: ['#4a7c3a', '#527f3d', '#456f36'], // grass
  1: ['#3c6b31', '#416f35', '#385f2c'], // forest floor
  2: ['#2f6d8f', '#357a9e', '#2a6484'], // stream water
  3: ['#7a7d72', '#82857a', '#71746b'], // rock ground
};

export function drawWorld(ctx, game, cam, time) {
  const { world } = game;
  const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const x1 = Math.min(MAP_W - 1, Math.ceil((cam.x + 1280) / TILE) + 1);
  const y1 = Math.min(MAP_H - 1, Math.ceil((cam.y + 720) / TILE) + 1);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = world.tiles[ty][tx];
      const shades = TILE_COLORS[t];
      ctx.fillStyle = shades[(tx * 7 + ty * 13) % 3];
      ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      // Speckles so the ground is not flat colour.
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      if ((tx * 31 + ty * 17) % 5 === 0) ctx.fillRect(tx * TILE + 10, ty * TILE + 14, 6, 4);
      if ((tx * 11 + ty * 23) % 7 === 0) ctx.fillRect(tx * TILE + 28, ty * TILE + 30, 5, 5);
      if (t === 2) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        const wob = Math.sin(time * 1.4 + tx * 0.8 + ty) * 4;
        ctx.fillRect(tx * TILE + 8 + wob, ty * TILE + 20, 26, 3);
      }
    }
  }
}

export function drawNodes(ctx, game, time) {
  for (const n of game.world.nodes) {
    const sway = Math.sin(time * 1.1 + n.sway) * 2;
    if (n.kind === 'tree') {
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(n.x - 4, n.y - 2, 8, 22);
      ctx.fillStyle = '#2e6b34';
      ctx.beginPath();
      ctx.moveTo(n.x + sway - 20, n.y + 2);
      ctx.lineTo(n.x + sway, n.y - 34);
      ctx.lineTo(n.x + sway + 20, n.y + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a7d40';
      ctx.beginPath();
      ctx.moveTo(n.x + sway - 14, n.y - 12);
      ctx.lineTo(n.x + sway, n.y - 40);
      ctx.lineTo(n.x + sway + 14, n.y - 12);
      ctx.closePath(); ctx.fill();
      if (n.hp < n.maxHp) drawNodeHp(ctx, n);
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#6f747b';
      ctx.beginPath();
      ctx.moveTo(n.x - 18, n.y + 12);
      ctx.lineTo(n.x - 12, n.y - 14);
      ctx.lineTo(n.x + 10, n.y - 18);
      ctx.lineTo(n.x + 20, n.y + 12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9aa0a8';
      ctx.beginPath();
      ctx.moveTo(n.x - 12, n.y - 14);
      ctx.lineTo(n.x + 10, n.y - 18);
      ctx.lineTo(n.x + 12, n.y - 2);
      ctx.lineTo(n.x - 6, n.y - 2);
      ctx.closePath(); ctx.fill();
      if (n.hp < n.maxHp) drawNodeHp(ctx, n);
    } else {
      // Berry bush: green mound dotted with red berries.
      ctx.fillStyle = '#3f7a37';
      ctx.beginPath(); ctx.arc(n.x, n.y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(n.x - 12, n.y + 6, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(n.x + 12, n.y + 6, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d23b2e';
      for (let i = 0; i < 5; i++) {
        const bx = n.x - 12 + (i * 7) % 24;
        const by = n.y - 6 + (i * 11) % 14;
        ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      if (n.hp < n.maxHp) drawNodeHp(ctx, n);
    }
  }
}

function drawNodeHp(ctx, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(n.x - 16, n.y - 46, 32, 5);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(n.x - 15, n.y - 45, 30 * (n.hp / n.maxHp), 3);
}

export function drawBuildings(ctx, game, time) {
  for (const b of game.buildings) {
    if (b.kind === 'campfire') {
      // Stone ring.
      ctx.fillStyle = '#8a8f96';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * 20, b.y + Math.sin(a) * 14, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Logs and flame.
      ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x - 12, b.y + 6); ctx.lineTo(b.x + 12, b.y - 6);
      ctx.moveTo(b.x - 12, b.y - 6); ctx.lineTo(b.x + 12, b.y + 6);
      ctx.stroke();
      const flick = Math.sin(time * 9 + b.flicker) * 3;
      ctx.fillStyle = '#ff7b1c';
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y + 2);
      ctx.quadraticCurveTo(b.x + flick, b.y - 30, b.x + 10, b.y + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(b.x - 6, b.y + 2);
      ctx.quadraticCurveTo(b.x + flick * 0.5, b.y - 18, b.x + 6, b.y + 2);
      ctx.closePath(); ctx.fill();
    } else if (b.kind === 'spikes') {
      ctx.fillStyle = '#7a5a35';
      ctx.fillRect(b.x - 22, b.y - 8, 44, 16);
      ctx.fillStyle = '#c9a86a';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(b.x + i * 9 - 4, b.y - 6);
        ctx.lineTo(b.x + i * 9, b.y - 24);
        ctx.lineTo(b.x + i * 9 + 4, b.y - 6);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

export function drawPlayer(ctx, game, time) {
  const p = game.player;
  if (p.dead) return;
  const bob = p.moving ? Math.sin(time * 11) * 2 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a8642c';
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 11, 0, Math.PI * 2); ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath(); ctx.arc(p.x, p.y - 4 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3d9b0';
  ctx.beginPath(); ctx.arc(p.x + Math.cos(p.facing) * 3, p.y - 4 + bob + Math.sin(p.facing) * 3, 5, 0, Math.PI * 2); ctx.fill();
  // Axe, swung when the swing animation runs.
  const swing = p.swingAnim > 0 ? Math.sin((1 - p.swingAnim) * Math.PI) * 1.2 : 0;
  const ax = p.facing + 0.7 - swing;
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + bob);
  ctx.lineTo(p.x + Math.cos(ax) * 26, p.y + bob + Math.sin(ax) * 26);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(ax) * 28, p.y + bob + Math.sin(ax) * 28, 7, 0, Math.PI * 2);
  ctx.fill();
  // Torch glow in hand.
  if (game.torchLit) {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(p.x - Math.cos(p.facing) * 14, p.y - Math.sin(p.facing) * 14, 4, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawWolves(ctx, game, time) {
  for (const w of game.wolves) {
    const bob = Math.sin(time * 8 + w.x) * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(w.x, w.y + 12, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = w.flash > 0 ? '#d8d8d8' : '#5a5f6b';
    // Body.
    ctx.beginPath(); ctx.ellipse(w.x, w.y + bob, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    // Head toward the player.
    const hx = w.x + Math.cos(w.angle) * 18, hy = w.y + bob + Math.sin(w.angle) * 10;
    ctx.beginPath(); ctx.arc(hx, hy, 9, 0, Math.PI * 2); ctx.fill();
    // Ears.
    ctx.beginPath();
    ctx.moveTo(hx - 5, hy - 6); ctx.lineTo(hx - 2, hy - 14); ctx.lineTo(hx + 2, hy - 7);
    ctx.moveTo(hx + 3, hy - 7); ctx.lineTo(hx + 7, hy - 13); ctx.lineTo(hx + 8, hy - 5);
    ctx.fill();
    // Eyes glow at night.
    ctx.fillStyle = game.isNight ? '#ffdd55' : '#2b2b2b';
    ctx.beginPath(); ctx.arc(hx + Math.cos(w.angle) * 4 - 2, hy - 2, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + Math.cos(w.angle) * 4 + 3, hy - 1, 1.8, 0, Math.PI * 2); ctx.fill();
    // Tail.
    ctx.strokeStyle = w.flash > 0 ? '#d8d8d8' : '#4a4f5b'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w.x - Math.cos(w.angle) * 16, w.y + bob);
    ctx.lineTo(w.x - Math.cos(w.angle) * 28, w.y + bob - 6);
    ctx.stroke();
    if (w.hp < 3) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(w.x - 14, w.y - 26, 28, 4);
      ctx.fillStyle = '#ff5e4d';
      ctx.fillRect(w.x - 13, w.y - 25, 26 * (w.hp / 3), 2);
    }
  }
}

// The night: a darkness layer over the world, with radial light cut out
// around fires and the torch. Returns the darkness level (0 day .. 1 deep night).
export function darknessLevel(game) {
  const t = game.timeOfDay; // 0..1 across the day
  if (t < 0.42 || t > 0.96) return 0;
  if (t < 0.5) return (t - 0.42) / 0.08 * 0.85; // dusk falls
  if (t < 0.88) return 0.85; // deep night
  return (0.96 - t) / 0.08 * 0.85; // dawn breaks
}

export function drawNight(ctx, game) {
  const dark = darknessLevel(game);
  if (dark <= 0.02) return;
  const p = game.player;
  const lights = [];
  for (const b of game.buildings) {
    if (b.kind === 'campfire' && b.lit) lights.push({ x: b.x, y: b.y, r: 260 });
  }
  if (game.torchLit && !p.dead) lights.push({ x: p.x, y: p.y, r: 150 });
  // Full-screen darkness, then punch light holes with destination-out.
  const off = document.createElement('canvas');
  off.width = 1280; off.height = 720;
  const octx = off.getContext('2d');
  octx.fillStyle = `rgba(6,10,26,${dark})`;
  octx.fillRect(0, 0, 1280, 720);
  octx.globalCompositeOperation = 'destination-out';
  const cam = game.cam;
  for (const l of lights) {
    const sx = l.x - cam.x, sy = l.y - cam.y;
    const g = octx.createRadialGradient(sx, sy, 10, sx, sy, l.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = g;
    octx.beginPath(); octx.arc(sx, sy, l.r, 0, Math.PI * 2); octx.fill();
  }
  ctx.drawImage(off, 0, 0);
  // Moon glow at the top corner so the night reads as night, not a blackout.
  if (dark > 0.3) {
    ctx.fillStyle = `rgba(220,228,255,${0.10 * dark})`;
    ctx.beginPath(); ctx.arc(1180, 60, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(240,244,255,${0.85 * dark})`;
    ctx.beginPath(); ctx.arc(1180, 60, 24, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawAim(ctx, game) {
  const p = game.player;
  if (p.dead || game.mode !== 'play') return;
  const ax = p.x - game.cam.x + Math.cos(p.facing) * 34;
  const ay = p.y - game.cam.y + Math.sin(p.facing) * 34;
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ax, ay, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax - 11, ay); ctx.lineTo(ax - 4, ay);
  ctx.moveTo(ax + 4, ay); ctx.lineTo(ax + 11, ay);
  ctx.moveTo(ax, ay - 11); ctx.lineTo(ax, ay - 4);
  ctx.moveTo(ax, ay + 4); ctx.lineTo(ax, ay + 11);
  ctx.stroke();
}
