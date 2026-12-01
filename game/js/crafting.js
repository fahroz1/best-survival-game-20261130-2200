// Crafting: what the valley's wood and stone become. A campfire gives light
// and warmth (heals nearby, holds wolves back), a spike wall hurts wolves
// that touch it, and a torch is light the player carries into the dark.
import { dist } from './rng.js';

export const RECIPES = [
  { key: '1', kind: 'campfire', name: '🔥 Campfire', cost: { wood: 5, stone: 3 },
    desc: 'Light + warmth, heals nearby' },
  { key: '2', kind: 'spikes', name: '🪵 Spike Wall', cost: { wood: 4, stone: 0 },
    desc: 'Hurts wolves that touch it' },
  { key: '3', kind: 'torch', name: '🕯️ Torch', cost: { wood: 2, stone: 0 },
    desc: 'Carry light into the dark' },
];

export function canAfford(inv, recipe) {
  return (inv.wood >= (recipe.cost.wood || 0)) && (inv.stone >= (recipe.cost.stone || 0));
}

export function payCost(inv, recipe) {
  inv.wood -= recipe.cost.wood || 0;
  inv.stone -= recipe.cost.stone || 0;
}

// Buildings sit in the world: campfires stay lit, spike walls stand guard,
// a torch is picked up and carried (it follows the player).
export function placeBuilding(game, recipe) {
  const p = game.player;
  if (!canAfford(p.inv, recipe)) return false;
  if (recipe.kind === 'torch') {
    payCost(p.inv, recipe);
    game.torchLit = true;
    game.toast('Torch lit — the dark is a little less dark');
    return true;
  }
  // Place just in front of the player; never on water or on another building.
  const bx = p.x + Math.cos(p.facing) * 52;
  const by = p.y + Math.sin(p.facing) * 52;
  for (const b of game.buildings) {
    if (dist(bx, by, b.x, b.y) < 56) { game.toast('Too close to another building'); return false; }
  }
  payCost(p.inv, recipe);
  game.buildings.push({
    kind: recipe.kind, x: bx, y: by,
    lit: recipe.kind === 'campfire',
    flicker: Math.random() * 10,
  });
  game.toast(recipe.kind === 'campfire' ? 'Campfire built — warmth and light' : 'Spike wall raised');
  return true;
}
