// Embervale — Survive the Long Night. Game state, the main loop, input,
// gathering and combat, the day-night cycle, and the HUD. Plain canvas 2D,
// no libraries, no network.
import { buildWorld, walkable, tileAt } from './world.js';
import { createPlayer, updatePlayer, eatBerry, cookMeat } from './player.js';
import { updateWolves, spawnWolfPack, hurtWolf, WOLF_RADIUS } from './enemies.js';
import { RECIPES, canAfford, placeBuilding } from './crafting.js';
import { drawWorld, drawNodes, drawBuildings, drawPlayer, drawWolves, drawNight, drawAim, darknessLevel } from './render.js';
import { sfx, toggleMute } from './audio.js';
import { applyShot } from './shots.js';
import { dist, clamp, makeRng } from './rng.js';

const DAY_LENGTH = 150; // seconds per full day (long enough to gather, short enough to fear the dark)
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot') || '';

const game = {
  seed,
  world: buildWorld(seed),
  player: null,
  wolves: [],
  buildings: [],
  torchLit: false,
  day: 1,
  timeOfDay: 0.08, // 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight
  isNight: false,
  nightSpawned: false,
  mode: 'title', // title | play | pause | over
  cam: { x: 0, y: 0 },
  time: 0,
  lastTick: performance.now(),
  showCraftHelp: false,
  toastTimer: null,
  onPlayerHit() { sfx.hurt(); flashRed(); },
};

game.player = createPlayer(game.world.spawn);

const input = { up: false, down: false, left: false, right: false, sprint: false };

function flashRed() {
  canvas.style.boxShadow = 'inset 0 0 90px rgba(255,40,20,0.55)';
  setTimeout(() => { canvas.style.boxShadow = 'none'; }, 180);
}

game.toast = function (msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(game.toastTimer);
  game.toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
};

// ---- gathering and combat ----

function nearestNode(maxDist) {
  const p = game.player;
  let best = null, bestD = maxDist;
  for (const n of game.world.nodes) {
    const d = dist(p.x, p.y, n.x, n.y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function nearestWolf(maxDist) {
  const p = game.player;
  let best = null, bestD = maxDist;
  for (const w of game.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d < bestD) { best = w; bestD = d; }
  }
  return best;
}

function swingAxe() {
  const p = game.player;
  if (game.mode !== 'play' || p.dead || p.axeCooldown > 0) return;
  p.axeCooldown = 0.38;
  p.swingAnim = 1;
  // A wolf in reach is the priority: drive it off.
  const wolf = nearestWolf(72);
  if (wolf) {
    sfx.chop();
    hurtWolf(game, wolf, 1);
    game.updateHud();
    return;
  }
  const node = nearestNode(78);
  if (!node) return;
  node.hp -= 1;
  sfx.chop();
  if (node.hp <= 0) {
    if (node.kind === 'tree') { p.inv.wood += 3; game.toast('+3 wood'); }
    if (node.kind === 'rock') { p.inv.stone += 3; game.toast('+3 stone'); }
    if (node.kind === 'berry') { p.inv.berry += 4; game.toast('+4 berries'); }
    sfx.pickup();
    game.world.nodes = game.world.nodes.filter((n) => n !== node);
  }
  game.updateHud();
}

// ---- day and night ----

function phaseName(t) {
  if (t < 0.08) return 'Dawn';
  if (t < 0.38) return 'Morning';
  if (t < 0.5) return 'Afternoon';
  if (t < 0.58) return 'Dusk';
  if (t < 0.9) return 'Night';
  return 'Deep Night';
}

function advanceTime(dt) {
  game.timeOfDay += dt / DAY_LENGTH;
  const wasNight = game.isNight;
  game.isNight = game.timeOfDay >= 0.5 && game.timeOfDay < 0.92;
  if (game.timeOfDay >= 1) {
    game.timeOfDay = 0;
    game.day += 1;
    game.player.daysSurvived = game.day - 1;
    game.nightSpawned = false;
    sfx.dawn();
    game.toast(`Day ${game.day} — the valley wakes`);
  }
  if (game.isNight && !game.nightSpawned) {
    game.nightSpawned = true;
    const pack = 2 + Math.min(3, game.day);
    spawnWolfPack(game, pack);
    sfx.growl();
    game.toast(`Night falls — ${pack} wolves prowl the dark`);
  }
  if (wasNight && !game.isNight && game.wolves.length > 0) {
    game.wolves = [];
    game.toast('Dawn breaks — the wolves melt away');
  }
}

// ---- HUD ----

const INV_DEFS = [
  { key: 'wood', icon: '🪵', name: 'Wood' },
  { key: 'stone', icon: '🪶', name: 'Stone' },
  { key: 'berry', icon: '🫐', name: 'Berries' },
  { key: 'meat', icon: '🍖', name: 'Meat' },
];

game.updateHud = function () {
  const p = game.player;
  const set = (id, v) => {
    document.getElementById(id).style.width = `${clamp(v, 0, 100)}%`;
    document.getElementById(id.replace('Fill', 'Num')).textContent = Math.round(v);
  };
  set('healthFill', p.health);
  set('hungerFill', p.hunger);
  set('staminaFill', p.stamina);
  document.getElementById('dayLabel').textContent = `Day ${game.day}`;
  document.getElementById('phaseLabel').textContent = phaseName(game.timeOfDay);
  document.getElementById('sunMoon').textContent = game.isNight ? '🌙' : '☀';
  document.getElementById('score').textContent =
    `Survived ${p.daysSurvived} day${p.daysSurvived === 1 ? '' : 's'} · ${p.wolvesDrivenOff} wolves driven off`;
  document.getElementById('inventory').innerHTML = INV_DEFS.map((d) =>
    `<div class="slot"><div class="icon">${d.icon}</div><div class="count">${p.inv[d.key]}</div><div class="name">${d.name}</div></div>`,
  ).join('');
  document.getElementById('craftBar').innerHTML = RECIPES.map((r) => {
    const afford = canAfford(p.inv, r);
    const cost = Object.entries(r.cost).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${k}`).join(' + ') || 'free';
    return `<div class="craft ${afford ? '' : 'cant'}"><b><span class="key">${r.key}</span>${r.name}</b><span class="cost">${cost}</span><br>${r.desc}</div>`;
  }).join('');
  document.getElementById('hint').style.display =
    game.showCraftHelp ? 'none' : '';
};

// ---- overlays ----

function showOverlay(html) {
  const el = document.getElementById('overlay');
  el.innerHTML = html;
  el.classList.add('show');
}

function showTitle() {
  showOverlay(`
    <h1>EMBERVALE</h1>
    <h2>Survive the Long Night</h2>
    <p>You are Ash, a lone wanderer in a valley of pine woods, cold streams
    and hungry wolves. Gather by day, build by dusk, and hold the fire
    through the night — how many days can you last?</p>
    <div class="big">Click or press Enter to begin</div>
    <div class="keys">WASD move · Click / Space axe · E eat berries · Q cook meat at a fire<br>
    1 campfire · 2 spike wall · 3 torch · P pause · M mute</div>`);
}

function showGameOver() {
  const p = game.player;
  showOverlay(`
    <h1>THE VALE CLAIMS YOU</h1>
    <h2>Night ${game.day} · ${p.daysSurvived} day${p.daysSurvived === 1 ? '' : 's'} survived · ${p.wolvesDrivenOff} wolves driven off</h2>
    <p>The fire burns low and the wolves close in. Embervale keeps its wanderers.</p>
    <div class="big">Press R to try again</div>`);
  sfx.gameover();
}

function startGame() {
  document.getElementById('overlay').classList.remove('show');
  game.mode = 'play';
  game.updateHud();
}

function restart() {
  game.world = buildWorld(game.seed + game.day);
  game.player = createPlayer(game.world.spawn);
  game.wolves = [];
  game.buildings = [];
  game.torchLit = false;
  game.day = 1;
  game.timeOfDay = 0.08;
  game.isNight = false;
  game.nightSpawned = false;
  game.showCraftHelp = false;
  startGame();
  game.toast('A new dawn in Embervale');
}

// ---- input ----

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
};

window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code] !== undefined) {
    input[KEYMAP[e.code]] = true;
    e.preventDefault();
  }
  if (e.code === 'Space') { swingAxe(); e.preventDefault(); }
  if (e.code === 'KeyE') {
    if (eatBerry(game.player)) { sfx.eat(); game.toast('Ate berries (+22 hunger)'); game.updateHud(); }
    else game.toast(game.player.inv.berry > 0 ? 'Already full' : 'No berries — pick the red bushes');
  }
  if (e.code === 'KeyQ') {
    const r = cookMeat(game.player, game.buildings);
    if (r === true) { sfx.eat(); game.toast('Cooked meat (+45 hunger)'); game.updateHud(); }
    else if (r === 'nofire') game.toast('Need a lit campfire nearby to cook');
    else game.toast('No meat — drive off a wolf first');
  }
  if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
    const recipe = RECIPES.find((r) => r.key === e.code.slice(-1));
    if (recipe && game.mode === 'play') {
      if (placeBuilding(game, recipe)) { sfx.craft(); game.updateHud(); }
      else game.toast('Not enough wood and stone');
    }
  }
  if (e.code === 'KeyP') {
    if (game.mode === 'play') { game.mode = 'pause'; showOverlay('<h1>PAUSED</h1><p>Press P to keep surviving.</p>'); }
    else if (game.mode === 'pause') { startGame(); }
  }
  if (e.code === 'KeyM') game.toast(toggleMute() ? 'Muted' : 'Sound on');
  if (e.code === 'Enter' && game.mode === 'title') startGame();
  if (e.code === 'KeyR' && game.mode === 'over') restart();
});

window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
});

canvas.addEventListener('mousedown', (e) => {
  if (game.mode === 'title') { startGame(); return; }
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (1280 / rect.width);
  const my = (e.clientY - rect.top) * (720 / rect.height);
  const p = game.player;
  p.facing = Math.atan2(my - 360, mx - 640);
  swingAxe();
});

canvas.addEventListener('mousemove', (e) => {
  if (game.mode !== 'play') return;
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (1280 / rect.width);
  const my = (e.clientY - rect.top) * (720 / rect.height);
  game.player.facing = Math.atan2(my - 360, mx - 640);
});

// ---- main loop ----

function frame(now) {
  const dt = Math.min(0.05, (now - game.lastTick) / 1000);
  game.lastTick = now;
  game.time += dt;

  if (game.frozen) {
    // Screenshot staging: paint the fixed scene, advance nothing.
  } else if (game.mode === 'play' && !game.player.dead) {
    advanceTime(dt);
    updatePlayer(game.player, input, game.world, game.buildings, dt);
    updateWolves(game, dt);
    if (game.player.dead) {
      game.mode = 'over';
      showGameOver();
    }
  }

  // Camera follows the player, clamped to the valley.
  const p = game.player;
  game.cam.x = clamp(p.x - 640, 0, 48 * 48 - 1280);
  game.cam.y = clamp(p.y - 360, 0, 36 * 48 - 720);

  ctx.save();
  ctx.translate(-Math.round(game.cam.x), -Math.round(game.cam.y));
  drawWorld(ctx, game, game.cam, game.time);
  drawNodes(ctx, game, game.time);
  drawBuildings(ctx, game, game.time);
  drawWolves(ctx, game, game.time);
  drawPlayer(ctx, game, game.time);
  ctx.restore();
  drawAim(ctx, game);
  drawNight(ctx, game);

  // HUD clock refreshes every frame (cheap text writes).
  if (game.mode === 'play') {
    document.getElementById('dayLabel').textContent = `Day ${game.day}`;
    document.getElementById('phaseLabel').textContent = phaseName(game.timeOfDay);
    document.getElementById('sunMoon').textContent = game.isNight ? '🌙' : '☀';
  }
  requestAnimationFrame(frame);
}

// ---- boot ----

game.updateHud();
if (shot) {
  applyShot(game, shot);
  if (shot !== 'title') {
    document.getElementById('overlay').classList.remove('show');
    game.mode = 'play';
    // Freeze the staged scene: screenshots must be deterministic.
    game.frozen = true;
  } else {
    showTitle();
  }
} else {
  showTitle();
}
// In screenshot mode the loop still runs (so the canvas paints), but the
// staged state is never advanced by input or time.
requestAnimationFrame(frame);
