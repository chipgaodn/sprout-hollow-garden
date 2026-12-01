// The screenshot scenes behind ?shot=cover|plant|harvest|season. Each one stages a
// real world state through the world's own API (reset, stagePlot, the public fields),
// so the frame is what a genuine game looks like at that moment and the same seed
// always gives the same frame. No randomness is used here at all.
import { SEASONS } from './config.js';
import { SCREEN_PLAY } from './render.js';

// [plot index, crop, progress, moisture] — rows run left to right, six plots a row.
const COVER_PLOTS = [
  [0, 'pea', 3, 90], [1, 'lettuce', 2, 100], [2, 'tomato', 2, 70], [3, 'sunflower', 3, 80],
  [4, 'pumpkin', 2, 45], [5, 'pea', 1, 100],
  [6, 'tomato', 4, 85], [7, 'sunflower', 4, 60], [8, 'lettuce', 1, 30], [9, 'pea', 2, 95],
  [10, 'pumpkin', 4, 70], [11, 'tomato', 1, 100],
  [13, 'pea', 0, 55], [14, 'lettuce', 2, 90], [15, 'sunflower', 5, 75], [16, 'pumpkin', 5, 65],
  [17, 'tomato', 3, 40],
  [18, 'pumpkin', 6, 80], [19, 'tomato', 2, 100], [20, 'pea', 3, 85],
  [22, 'lettuce', 1, 60], [23, 'sunflower', 2, 90],
];
const PLANT_PLOTS = [
  [0, 'pea', 0, 100], [1, 'pea', 0, 100], [2, 'lettuce', 1, 90], [3, 'lettuce', 0, 100],
  [6, 'pea', 1, 80], [7, 'lettuce', 1, 85], [8, 'pea', 0, 95],
  [13, 'lettuce', 0, 100], [14, 'pea', 1, 70],
];
const HARVEST_PLOTS = [
  [0, 'pumpkin', 6, 70], [1, 'tomato', 4, 80], [2, 'pumpkin', 6, 60], [3, 'sunflower', 5, 75],
  [4, 'tomato', 4, 90], [5, 'pumpkin', 5, 55],
  [6, 'tomato', 3, 85], [7, 'pumpkin', 6, 65], [8, 'sunflower', 4, 70], [9, 'tomato', 4, 95],
  [10, 'pumpkin', 4, 60], [11, 'lettuce', 2, 80],
  [12, 'tomato', 2, 75], [13, 'pumpkin', 3, 85], [15, 'sunflower', 5, 65],
  [18, 'pumpkin', 6, 70], [19, 'tomato', 4, 80], [20, 'sunflower', 3, 90],
  [22, 'pumpkin', 5, 60], [23, 'tomato', 4, 85],
];
const SEASON_PLOTS = [
  [0, 'tomato', 4, 70], [1, 'sunflower', 5, 60], [2, 'tomato', 3, 80], [3, 'pumpkin', 0, 100],
  [4, 'pumpkin', 1, 95], [5, 'sunflower', 4, 55],
  [6, 'pumpkin', 0, 100], [7, 'tomato', 4, 75], [8, 'pumpkin', 1, 90], [9, 'sunflower', 3, 65],
  [10, 'lettuce', 2, 70], [11, 'pumpkin', 0, 100],
  [12, 'pumpkin', 2, 85], [13, 'tomato', 2, 70], [14, 'sunflower', 2, 80],
  [18, 'pumpkin', 1, 95], [19, 'pumpkin', 0, 100], [20, 'tomato', 1, 75],
];

function applyPlots(world, plots) {
  for (const [index, crop, progress, moisture] of plots) world.stagePlot(index, crop, progress, moisture);
}

function setCounts(state, seeds, harvested, earned, harvestedTotal) {
  state.seeds = { ...seeds };
  state.harvested = { ...harvested };
  state.earned = earned;
  state.harvestedTotal = harvestedTotal;
}

/**
 * Set `world` to the named scene (cover, plant, harvest or season; any other name is
 * cover) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'plant') {
    state.day = 2;
    state.coins = 18;
    setCounts(state,
      { pea: 4, lettuce: 3, tomato: 2, sunflower: 0, pumpkin: 0 },
      { pea: 0, lettuce: 0, tomato: 0, sunflower: 0, pumpkin: 0 }, 0, 0);
    applyPlots(world, PLANT_PLOTS);
    state.tool = 'seed';
    state.selected = 'tomato';
    state.pointer = { x: 268, y: 300, inside: true };
    state.log = ['Day 2: 4 crops grew', 'Spring — Pea Shoot & Lettuce earn +50%', 'Plant seeds, water them, harvest before Autumn ends.'];
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    state.day = 19;
    state.coins = 120;
    setCounts(state,
      { pea: 1, lettuce: 2, tomato: 1, sunflower: 0, pumpkin: 2 },
      { pea: 6, lettuce: 4, tomato: 3, sunflower: 2, pumpkin: 1 }, 212, 16);
    applyPlots(world, HARVEST_PLOTS);
    state.tool = 'seed';
    state.selected = 'pumpkin';
    state.pointer = { x: 100, y: 128, inside: true };
    state.log = ['Day 19: 5 crops grew · 8 ready to harvest', 'Pumpkin harvest! +36c', 'Autumn — Pumpkin earns +50%'];
    return { screen: SCREEN_PLAY, best: 240 };
  }
  if (name === 'season') {
    state.day = 15;
    state.coins = 64;
    setCounts(state,
      { pea: 0, lettuce: 1, tomato: 2, sunflower: 1, pumpkin: 4 },
      { pea: 5, lettuce: 3, tomato: 4, sunflower: 2, pumpkin: 0 }, 148, 14);
    applyPlots(world, SEASON_PLOTS);
    state.tool = 'can';
    state.selected = 'pumpkin';
    state.pointer = { x: 380, y: 216, inside: true };
    state.banner = `${SEASONS[2].name} has arrived — Pumpkin earns +50%!`;
    state.bannerTtl = 3.2;
    state.log = ['Autumn begins. Pumpkin in season.', 'Day 15: 3 crops grew · 2 ready to harvest', 'Rain watered every bed'];
    return { screen: SCREEN_PLAY, best: 240 };
  }
  // Cover: a lush mid-summer garden, the can in hand over a bed.
  state.day = 12;
  state.coins = 86;
  setCounts(state,
    { pea: 3, lettuce: 2, tomato: 4, sunflower: 2, pumpkin: 1 },
    { pea: 4, lettuce: 3, tomato: 2, sunflower: 1, pumpkin: 0 }, 74, 10);
  applyPlots(world, COVER_PLOTS);
  state.tool = 'can';
  state.selected = 'tomato';
  state.pointer = { x: 500, y: 216, inside: true };
  state.log = ['Day 12: 6 crops grew · 4 ready to harvest', 'Summer — Tomato & Sunflower earn +50%', 'Water the thirsty beds before nightfall'];
  return { screen: SCREEN_PLAY, best: 240 };
}
