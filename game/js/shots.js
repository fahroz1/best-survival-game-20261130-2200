// Screenshot staging: ?shot=title|day|night|build&seed=1 puts the game into a
// fixed, readable scene so every screenshot shows the survival game at its
// best — character, day or night, health and hunger, inventory, something
// gathered, something built, and a threat on screen. All from seeded RNG,
// so the same URL always renders the same frame.
import { RECIPES, placeBuilding } from './crafting.js';
import { createWolf } from './enemies.js';

export function applyShot(game, shot) {
  const p = game.player;
  if (shot === 'title') {
    game.mode = 'title';
    return;
  }
  game.mode = 'play';
  if (shot === 'day') {
    // Morning of day 1: Ash mid-gather at the clearing's edge, a half-chopped
    // pine and a berry bush nearby, inventory already holding the morning's haul.
    game.timeOfDay = 0.12;
    game.day = 1;
    p.x = game.world.spawn.x + 120; p.y = game.world.spawn.y + 40;
    p.facing = -0.5;
    p.inv = { wood: 6, stone: 4, berry: 3, meat: 0 };
    const tree = game.world.nodes.find((n) => n.kind === 'tree');
    if (tree) { tree.hp = 1; tree.x = p.x + 70; tree.y = p.y - 30; }
    const bush = game.world.nodes.find((n) => n.kind === 'berry');
    if (bush) { bush.x = p.x - 90; bush.y = p.y + 60; }
    p.swingAnim = 0.6;
    game.cam.x = p.x - 640; game.cam.y = p.y - 360;
  } else if (shot === 'night') {
    // Night of day 2: campfire lit, spike wall up, three wolves circling in
    // the dark, Ash low on hunger — the threat the game is about.
    game.timeOfDay = 0.68;
    game.day = 2;
    p.x = game.world.spawn.x; p.y = game.world.spawn.y;
    p.facing = 0.4;
    p.health = 62; p.hunger = 34; p.stamina = 80;
    p.inv = { wood: 3, stone: 1, berry: 1, meat: 2 };
    game.buildings = [];
    game.buildings.push({ kind: 'campfire', x: p.x - 90, y: p.y - 60, lit: true, flicker: 1 });
    game.buildings.push({ kind: 'spikes', x: p.x + 110, y: p.y + 40, lit: false, flicker: 0 });
    game.torchLit = true;
    game.wolves = [
      createWolf(p.x + 130, p.y + 10),
      createWolf(p.x - 150, p.y + 80),
      createWolf(p.x + 40, p.y - 170),
    ];
    for (const w of game.wolves) { w.state = 'circle'; w.stateT = 0.8; }
    p.daysSurvived = 1; p.wolvesDrivenOff = 2;
    game.cam.x = p.x - 640; game.cam.y = p.y - 360;
  } else if (shot === 'build') {
    // Late afternoon of day 1: campfire and spike wall already built around
    // the clearing, Ash about to raise a second wall, crafting help on screen.
    game.timeOfDay = 0.38;
    game.day = 1;
    p.x = game.world.spawn.x + 40; p.y = game.world.spawn.y + 30;
    p.facing = 0.9;
    p.health = 88; p.hunger = 71;
    p.inv = { wood: 9, stone: 6, berry: 4, meat: 1 };
    game.buildings = [];
    game.buildings.push({ kind: 'campfire', x: p.x - 70, y: p.y - 80, lit: true, flicker: 2 });
    game.buildings.push({ kind: 'spikes', x: p.x - 130, y: p.y + 90, lit: false, flicker: 0 });
    game.buildings.push({ kind: 'spikes', x: p.x + 150, y: p.y - 20, lit: false, flicker: 0 });
    game.showCraftHelp = true;
    game.cam.x = p.x - 640; game.cam.y = p.y - 360;
  }
  game.updateHud();
}
