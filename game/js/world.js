// The valley of Embervale: a tile map of grass, pine woods, water and rock,
// with gatherable nodes (trees, rocks, berry bushes) placed by seeded RNG.
import { makeRng, clamp } from './rng.js';

export const TILE = 48;
export const MAP_W = 48;
export const MAP_H = 36;

export function buildWorld(seed) {
  const rng = makeRng(seed);
  // 0 grass, 1 forest floor, 2 water, 3 rock ground
  const tiles = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      let t = 0;
      const n = rng();
      if (n < 0.16) t = 1;
      else if (n < 0.20) t = 2;
      else if (n < 0.23) t = 3;
      row.push(t);
    }
    tiles.push(row);
  }
  // A winding stream down the middle: carve water along a random walk.
  let sx = 8 + Math.floor(rng() * 10);
  for (let y = 0; y < MAP_H; y++) {
    tiles[y][sx] = 2;
    if (rng() < 0.5) tiles[y][clamp(sx + 1, 0, MAP_W - 1)] = 2;
    if (rng() < 0.4) sx = clamp(sx + (rng() < 0.5 ? -1 : 1), 2, MAP_W - 3);
  }
  // Clear a camp clearing near the centre so the player starts on open grass.
  const cx = Math.floor(MAP_W / 2), cy = Math.floor(MAP_H / 2);
  for (let y = cy - 3; y <= cy + 3; y++) {
    for (let x = cx - 4; x <= cx + 4; x++) {
      if (tiles[y] && tiles[y][x] !== undefined) tiles[y][x] = 0;
    }
  }

  const nodes = [];
  const nodeKinds = [
    { kind: 'tree', hp: 3, color: '#2e6b34', trunk: '#6b4a2f' },
    { kind: 'rock', hp: 4, color: '#8a8f96', trunk: '#6f747b' },
    { kind: 'berry', hp: 2, color: '#c0392b', trunk: '#3f7a37' },
  ];
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(rng() * MAP_W), y = Math.floor(rng() * MAP_H);
    const t = tiles[y][x];
    if (t === 2) continue; // nothing grows in the stream
    if (Math.abs(x - cx) < 4 && Math.abs(y - cy) < 3) continue; // keep the clearing open
    const def = nodeKinds[Math.floor(rng() * nodeKinds.length)];
    // Trees favour forest floor, rocks favour rock ground, berries anywhere grassy.
    if (def.kind === 'tree' && t === 3) continue;
    if (def.kind === 'rock' && t === 1) continue;
    nodes.push({
      kind: def.kind, hp: def.hp, maxHp: def.hp,
      x: x * TILE + TILE / 2 + (rng() - 0.5) * 14,
      y: y * TILE + TILE / 2 + (rng() - 0.5) * 14,
      sway: rng() * Math.PI * 2,
    });
  }
  return { tiles, nodes, spawn: { x: cx * TILE + TILE / 2, y: cy * TILE + TILE / 2 } };
}

export function tileAt(world, px, py) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return 3;
  return world.tiles[ty][tx];
}

// Water and the map edge block walking; everything else is open ground.
export function walkable(world, px, py) {
  const t = tileAt(world, px, py);
  return t !== 2 && px > TILE && py > TILE && px < MAP_W * TILE - TILE && py < MAP_H * TILE - TILE;
}
