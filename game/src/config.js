// Every tuning number, crop and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. Sprout Hollow: a 21-day garden (Spring, Summer, Autumn, 7 days each).

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Days in each season, and the seasons in order. */
export const SEASON_DAYS = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fce6e', sky: '#bfe3a8' },
  { id: 'summer', name: 'Summer', color: '#f2c94c', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', color: '#e07840', sky: '#f6c89a' },
];
export const TOTAL_DAYS = SEASON_DAYS * SEASONS.length;

/** A crop pays back on its own schedule: cheap fast sellers vs slow dear ones. */
export const CROPS = [
  {
    id: 'pea', name: 'Pea Shoot', key: '1',
    growDays: 3, seedCost: 2, sell: 6, seasons: ['spring'],
    leaf: '#5da24a', fruit: '#7ed957', desc: 'Quick vine, spring favourite',
  },
  {
    id: 'lettuce', name: 'Lettuce', key: '2',
    growDays: 2, seedCost: 2, sell: 5, seasons: ['spring'],
    leaf: '#7cc24f', fruit: '#a8e063', desc: 'Fastest crop of all',
  },
  {
    id: 'tomato', name: 'Tomato', key: '3',
    growDays: 4, seedCost: 4, sell: 12, seasons: ['summer'],
    leaf: '#3f8f3a', fruit: '#e5533d', desc: 'Summer classic, juicy',
  },
  {
    id: 'sunflower', name: 'Sunflower', key: '4',
    growDays: 5, seedCost: 5, sell: 16, seasons: ['summer'],
    leaf: '#4a8f3e', fruit: '#f7c948', desc: 'Tall, sunny, worth the wait',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '5',
    growDays: 6, seedCost: 8, sell: 24, seasons: ['autumn'],
    leaf: '#3e7d32', fruit: '#ef7d1a', desc: 'Slow giant, autumn gold',
  },
];

/** A crop in its season sells for half as much again. */
export const SEASON_BONUS = 0.5;

/** The season's goal: harvest this many crops before Autumn ends. */
export const OBJECTIVE_TARGET = 15;
export const OBJECTIVE_BONUS = 50;

/** Moisture 0-100. A plot below this at night grows nothing; watering fills it. */
export const MOISTURE_NEED = 25;
export const MOISTURE_NIGHT_LOSS = 30;
export const MOISTURE_WATERED = 100;
/** Chance a night brings rain that waters every plot. */
export const RAIN_CHANCE = 0.18;

/** Coins the gardener starts with, and seeds in the pocket on day one. */
export const START_COINS = 20;
export const START_SEEDS = { pea: 2, lettuce: 2, tomato: 0, sunflower: 0, pumpkin: 0 };

/** The beds: 6 columns by 4 rows of plots. */
export const BEDS = {
  cols: 6, rows: 4,
  x: 48, y: 84, plotW: 104, plotH: 88, gapX: 12, gapY: 12,
};

/** The top bar, the season panel and the bottom bar, in logical pixels. */
export const LAYOUT = {
  hudH: 64,
  rightPanel: { x: 764, y: 84, w: 468, h: 388 },
  bottomBar: { y: 492, h: 208 },
  shop: { x: 48, y: 508, cardW: 128, cardH: 150, gap: 10 },
  basket: { x: 764, y: 508, w: 252, h: 150 },
  tools: { x: 1032, y: 508, w: 200, h: 150 },
};

export const PALETTE = {
  backdrop: '#20301c',
  grass: '#79b657',
  grassDark: '#5d9c42',
  soilDry: '#a97e4f',
  soilWet: '#6e4f30',
  soilEdge: '#4a3520',
  hud: '#2c4a26',
  hudEdge: '#1d3018',
  panel: '#f7f3e3',
  panelEdge: '#d8cfae',
  card: '#fffdf4',
  cardEdge: '#cbbf92',
  text: '#2b3a24',
  textLight: '#f4f1de',
  muted: '#7a7f6a',
  coin: '#f2c94c',
  water: '#4fa8e0',
  ready: '#ffd94a',
  danger: '#d95f4b',
  accent: '#e07840',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-hollow.best';
