// Grey wolves: the night's threat. They spawn after dark at the map edge,
// stalk the player, circle at a short distance, then lunge. A campfire's
// light makes them hesitate; a spike wall hurts them when they touch it.
// An axe swing drives one off; a driven-off wolf drops meat.
import { clamp, dist, angleTo, makeRng } from './rng.js';
import { MAP_W, MAP_H, TILE } from './world.js';

export const WOLF_SPEED = 118;
export const WOLF_RADIUS = 15;

export function createWolf(x, y) {
  return {
    x, y, hp: 3,
    state: 'stalk', // stalk | circle | lunge | flee
    stateT: 0, angle: 0,
    lungeVx: 0, lungeVy: 0,
    attackCooldown: 0, flash: 0,
  };
}

export function spawnWolfPack(game, count) {
  const rng = makeRng((game.seed ^ 0x9e3779b9) + game.day * 7919);
  for (let i = 0; i < count; i++) {
    // Spawn at a random map edge, away from the player's view.
    const edge = Math.floor(rng() * 4);
    let x, y;
    if (edge === 0) { x = rng() * MAP_W * TILE; y = TILE * 2; }
    else if (edge === 1) { x = rng() * MAP_W * TILE; y = (MAP_H - 2) * TILE; }
    else if (edge === 2) { x = TILE * 2; y = rng() * MAP_H * TILE; }
    else { x = (MAP_W - 2) * TILE; y = rng() * MAP_H * TILE; }
    game.wolves.push(createWolf(x, y));
  }
}

export function updateWolves(game, dt) {
  const p = game.player;
  for (const w of game.wolves) {
    w.stateT += dt;
    w.attackCooldown = Math.max(0, w.attackCooldown - dt);
    w.flash = Math.max(0, w.flash - dt * 4);
    const d = dist(w.x, w.y, p.x, p.y);
    const nearFire = game.buildings.some(
      (b) => b.kind === 'campfire' && b.lit && dist(w.x, w.y, b.x, b.y) < 130,
    );

    if (w.state === 'stalk') {
      const a = angleTo(w.x, w.y, p.x, p.y);
      w.x += Math.cos(a) * WOLF_SPEED * dt;
      w.y += Math.sin(a) * WOLF_SPEED * dt;
      w.angle = a;
      if (d < 190) { w.state = 'circle'; w.stateT = 0; }
    } else if (w.state === 'circle') {
      // Strafe around the player, closing in unless a fire holds them back.
      const a = angleTo(p.x, p.y, w.x, w.y);
      const orbit = a + 0.9;
      const want = nearFire ? 175 : 105;
      const radial = clamp((d - want) / 60, -0.6, 0.6);
      w.x += (Math.cos(orbit) * 0.9 + Math.cos(a) * radial) * WOLF_SPEED * 0.8 * dt;
      w.y += (Math.sin(orbit) * 0.9 + Math.sin(a) * radial) * WOLF_SPEED * 0.8 * dt;
      w.angle = angleTo(w.x, w.y, p.x, p.y);
      if (w.stateT > 1.6 + Math.random() * 1.2 && !nearFire) {
        w.state = 'lunge'; w.stateT = 0;
        const la = angleTo(w.x, w.y, p.x, p.y);
        w.lungeVx = Math.cos(la) * 340; w.lungeVy = Math.sin(la) * 340;
      }
    } else if (w.state === 'lunge') {
      w.x += w.lungeVx * dt;
      w.y += w.lungeVy * dt;
      if (w.stateT > 0.45) { w.state = 'circle'; w.stateT = 0; }
      if (d < 34 && w.attackCooldown <= 0 && !p.dead) {
        p.health = clamp(p.health - 12, 0, 100);
        w.attackCooldown = 1.1;
        game.onPlayerHit();
      }
    } else if (w.state === 'flee') {
      const a = angleTo(p.x, p.y, w.x, w.y);
      w.x += Math.cos(a) * WOLF_SPEED * 1.5 * dt;
      w.y += Math.sin(a) * WOLF_SPEED * 1.5 * dt;
    }

    // Spike walls bite back.
    for (const b of game.buildings) {
      if (b.kind === 'spikes' && dist(w.x, w.y, b.x, b.y) < 42) {
        w.hp -= 1; w.flash = 1;
        w.x += (w.x - b.x) * 0.6; w.y += (w.y - b.y) * 0.6;
        if (w.hp <= 0) { w.state = 'flee'; w.hp = 1; }
      }
    }
  }
  // Wolves that fled far away despawn; the pack thins at dawn.
  game.wolves = game.wolves.filter((w) => {
    if (w.state === 'flee' && dist(w.x, w.y, p.x, p.y) > 700) return false;
    return true;
  });
}

export function hurtWolf(game, wolf, dmg) {
  wolf.hp -= dmg;
  wolf.flash = 1;
  if (wolf.hp <= 0) {
    wolf.state = 'flee';
    wolf.hp = 1;
    game.player.wolvesDrivenOff += 1;
    game.player.inv.meat += 1;
    game.toast('Wolf driven off! +1 meat');
    return true;
  }
  // A hurt wolf backs off and circles again.
  wolf.state = 'circle';
  wolf.stateT = 0;
  return false;
}
