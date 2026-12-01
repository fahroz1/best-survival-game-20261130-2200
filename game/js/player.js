// Ash, the wanderer: movement, health, hunger, stamina and the inventory.
// Hunger drains over time; starving drains health. Eating restores hunger.
// Standing near a lit campfire slowly heals. Sprinting spends stamina.
import { clamp, dist } from './rng.js';
import { walkable } from './world.js';

export const PLAYER_SPEED = 175;
export const PLAYER_RADIUS = 16;

export function createPlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y,
    vx: 0, vy: 0,
    facing: 0, // radians, where the axe swings
    moving: false, sprinting: false,
    health: 100, hunger: 100, stamina: 100,
    axeCooldown: 0, swingAnim: 0,
    inv: { wood: 0, stone: 0, berry: 0, meat: 0 },
    daysSurvived: 0, wolvesDrivenOff: 0,
    dead: false,
  };
}

export function updatePlayer(p, input, world, buildings, dt) {
  if (p.dead) return;
  // Movement from keys; sprint only while stamina remains.
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  p.sprinting = !!input.sprint && p.stamina > 1 && (mx !== 0 || my !== 0);
  const speed = PLAYER_SPEED * (p.sprinting ? 1.55 : 1);
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) p.facing = Math.atan2(my, mx);
  const nx = p.x + mx * speed * dt;
  const ny = p.y + my * speed * dt;
  if (walkable(world, nx, p.y)) p.x = nx;
  if (walkable(world, p.x, ny)) p.y = ny;

  if (p.sprinting) p.stamina = clamp(p.stamina - 26 * dt, 0, 100);
  else p.stamina = clamp(p.stamina + 14 * dt, 0, 100);

  p.axeCooldown = Math.max(0, p.axeCooldown - dt);
  p.swingAnim = Math.max(0, p.swingAnim - dt * 3);

  // Hunger always drains; faster while sprinting. Starving eats health.
  p.hunger = clamp(p.hunger - (1.1 + (p.sprinting ? 0.9 : 0)) * dt, 0, 100);
  if (p.hunger <= 0) p.health = clamp(p.health - 2.5 * dt, 0, 100);

  // Warmth: a lit campfire nearby slowly mends wounds.
  let nearFire = false;
  for (const b of buildings) {
    if (b.kind === 'campfire' && b.lit && dist(p.x, p.y, b.x, b.y) < 150) { nearFire = true; break; }
  }
  if (nearFire && p.health < 100) p.health = clamp(p.health + 3 * dt, 0, 100);
  if (p.health <= 0) p.dead = true;
}

export function eatBerry(p) {
  if (p.inv.berry <= 0 || p.hunger >= 100) return false;
  p.inv.berry -= 1;
  p.hunger = clamp(p.hunger + 22, 0, 100);
  p.health = clamp(p.health + 3, 0, 100);
  return true;
}

export function cookMeat(p, buildings) {
  if (p.inv.meat <= 0) return false;
  let nearFire = false;
  for (const b of buildings) {
    if (b.kind === 'campfire' && b.lit && dist(p.x, p.y, b.x, b.y) < 160) { nearFire = true; break; }
  }
  if (!nearFire) return 'nofire';
  p.inv.meat -= 1;
  p.hunger = clamp(p.hunger + 45, 0, 100);
  p.health = clamp(p.health + 8, 0, 100);
  return true;
}
