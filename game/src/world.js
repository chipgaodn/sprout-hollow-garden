// The garden's rules and state, with no drawing and no browser in it: the beds, the
// crops, water and soil that carry between days, the seed shop and the harvest basket,
// the seasons and the day that ends cleanly. Actions return what happened as bit
// flags, so the caller can answer with a sound without the world knowing about screens.

import {
  BEDS, CROPS, MOISTURE_NEED, MOISTURE_NIGHT_LOSS, MOISTURE_WATERED,
  OBJECTIVE_BONUS, OBJECTIVE_TARGET, RAIN_CHANCE, SEASONS, SEASON_BONUS,
  SEASON_DAYS, START_COINS, START_SEEDS, TOTAL_DAYS,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_BUY = 8;
export const EVENT_ERROR = 16;
export const EVENT_DAY = 32;
export const EVENT_SEASON = 64;
export const EVENT_OVER = 128;
export const EVENT_OBJECTIVE = 256;

export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return null;
}

/** The season a day number falls in: 0 Spring, 1 Summer, 2 Autumn. */
export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / SEASON_DAYS));
}

/** Day inside its season, 1-based. */
export function dayOfSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** What a crop sells for today: half as much again in its own season. */
export function sellPrice(crop, day) {
  const bonus = crop.seasons.includes(SEASONS[seasonOf(day)].id) ? SEASON_BONUS : 0;
  return Math.round(crop.sell * (1 + bonus));
}

export function createWorld(random) {
  const state = {
    day: 1, coins: START_COINS, seeds: {}, harvested: {}, earned: 0,
    harvestedTotal: 0, objectiveDone: false, gameOver: false,
    tool: 'seed', selected: 'pea', plots: [], log: [], fx: [],
    pointer: { x: 0, y: 0, inside: false },
    banner: null, bannerTtl: 0, rained: false, best: 0,
  };
  for (let index = 0; index < BEDS.cols * BEDS.rows; index += 1) {
    state.plots.push({ crop: null, progress: 0, moisture: 50 });
  }

  function score() {
    return state.coins + state.harvestedTotal * 10;
  }

  function say(message) {
    state.log.unshift(message);
    if (state.log.length > 4) state.log.length = 4;
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.seeds = { ...START_SEEDS };
    state.harvested = {};
    for (const crop of CROPS) state.harvested[crop.id] = 0;
    state.earned = 0;
    state.harvestedTotal = 0;
    state.objectiveDone = false;
    state.gameOver = false;
    state.tool = 'seed';
    state.selected = 'pea';
    for (const plot of state.plots) {
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 50;
    }
    state.log = ['Welcome to Sprout Hollow!', 'Plant seeds, water them, harvest before Autumn ends.'];
    state.fx = [];
    state.banner = null;
    state.bannerTtl = 0;
    state.rained = false;
  }

  /** Which plot, if any, a point in the playfield falls on. */
  function plotAt(x, y) {
    const relX = x - BEDS.x;
    const relY = y - BEDS.y;
    if (relX < 0 || relY < 0) return -1;
    const col = Math.floor(relX / (BEDS.plotW + BEDS.gapX));
    const row = Math.floor(relY / (BEDS.plotH + BEDS.gapY));
    if (col >= BEDS.cols || row >= BEDS.rows) return -1;
    const inX = relX - col * (BEDS.plotW + BEDS.gapX);
    const inY = relY - row * (BEDS.plotH + BEDS.gapY);
    if (inX > BEDS.plotW || inY > BEDS.plotH) return -1;
    return row * BEDS.cols + col;
  }

  function plotCentre(index) {
    const col = index % BEDS.cols;
    const row = Math.floor(index / BEDS.cols);
    return {
      x: BEDS.x + col * (BEDS.plotW + BEDS.gapX) + BEDS.plotW / 2,
      y: BEDS.y + row * (BEDS.plotH + BEDS.gapY) + BEDS.plotH / 2,
    };
  }

  function plant(index) {
    const plot = state.plots[index];
    if (plot === null || plot.crop !== null) return EVENT_ERROR;
    if ((state.seeds[state.selected] ?? 0) <= 0) {
      say(`No ${cropById(state.selected).name} seeds — buy some below.`);
      return EVENT_ERROR;
    }
    state.seeds[state.selected] -= 1;
    plot.crop = state.selected;
    plot.progress = 0;
    const at = plotCentre(index);
    state.fx.push({ x: at.x, y: at.y - 20, text: cropById(state.selected).name, color: '#2b3a24', ttl: 1.2 });
    return EVENT_PLANT;
  }

  function water(index) {
    const plot = state.plots[index];
    if (plot === null) return EVENT_ERROR;
    plot.moisture = MOISTURE_WATERED;
    const at = plotCentre(index);
    state.fx.push({ x: at.x, y: at.y - 20, text: 'Watered', color: '#2f7fb8', ttl: 0.9 });
    return EVENT_WATER;
  }

  function harvest(index) {
    const plot = state.plots[index];
    if (plot === null || plot.crop === null) return EVENT_ERROR;
    const crop = cropById(plot.crop);
    if (plot.progress < crop.growDays) return EVENT_ERROR;
    const price = sellPrice(crop, state.day);
    state.coins += price;
    state.earned += price;
    state.harvested[crop.id] += 1;
    state.harvestedTotal += 1;
    plot.crop = null;
    plot.progress = 0;
    plot.moisture = Math.max(0, plot.moisture - 10);
    const at = plotCentre(index);
    state.fx.push({ x: at.x, y: at.y - 20, text: `+${price}c`, color: '#b8860b', ttl: 1.4 });
    let events = EVENT_HARVEST;
    if (!state.objectiveDone && state.harvestedTotal >= OBJECTIVE_TARGET) {
      state.objectiveDone = true;
      state.coins += OBJECTIVE_BONUS;
      say(`Objective complete! +${OBJECTIVE_BONUS}c bonus.`);
      events |= EVENT_OBJECTIVE;
    }
    return events;
  }

  /** Clicking a plot does what the tool in hand does; a ripe crop is always harvested. */
  function usePlot(index) {
    const plot = state.plots[index];
    if (plot === null) return 0;
    if (plot.crop !== null) {
      const crop = cropById(plot.crop);
      if (plot.progress >= crop.growDays) return harvest(index);
    }
    if (state.tool === 'can') return water(index);
    return plant(index);
  }

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (crop === null) return EVENT_ERROR;
    if (state.coins < crop.seedCost) {
      say(`Not enough coins for ${crop.name} seeds.`);
      return EVENT_ERROR;
    }
    state.coins -= crop.seedCost;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    return EVENT_BUY;
  }

  /** The day ends: crops drink or thirst overnight, rain may water everything, the
   * calendar turns, and a new season may arrive. */
  function endDay() {
    if (state.gameOver) return 0;
    const rain = random() < RAIN_CHANCE;
    state.rained = rain;
    let grew = 0;
    let ready = 0;
    let thirsty = 0;
    for (const plot of state.plots) {
      if (rain) plot.moisture = MOISTURE_WATERED;
      if (plot.crop === null) {
        plot.moisture = Math.max(0, plot.moisture - MOISTURE_NIGHT_LOSS / 2);
        continue;
      }
      const crop = cropById(plot.crop);
      if (plot.moisture >= MOISTURE_NEED || rain) {
        if (plot.progress < crop.growDays) {
          plot.progress += 1;
          grew += 1;
        }
      } else {
        thirsty += 1;
      }
      if (!rain) plot.moisture = Math.max(0, plot.moisture - MOISTURE_NIGHT_LOSS);
      if (plot.progress >= crop.growDays) ready += 1;
    }
    const oldSeason = seasonOf(state.day);
    state.day += 1;
    let events = EVENT_DAY;
    if (state.day > TOTAL_DAYS) {
      state.gameOver = true;
      say('Autumn ends — the season is over!');
      return events | EVENT_OVER;
    }
    const newSeason = seasonOf(state.day);
    if (newSeason !== oldSeason) {
      const season = SEASONS[newSeason];
      const bonus = CROPS.filter((c) => c.seasons.includes(season.id)).map((c) => c.name).join(' & ');
      state.banner = `${season.name} has arrived — ${bonus} earn +50%!`;
      state.bannerTtl = 3.2;
      say(`${season.name} begins. ${bonus} in season.`);
      events |= EVENT_SEASON;
    } else {
      const parts = [];
      if (rain) parts.push('Rain watered every bed');
      if (grew > 0) parts.push(`${grew} crop${grew === 1 ? '' : 's'} grew`);
      if (ready > 0) parts.push(`${ready} ready to harvest`);
      if (thirsty > 0) parts.push(`${thirsty} thirsty — water them`);
      say(parts.length > 0 ? `Day ${state.day}: ${parts.join(' · ')}` : `Day ${state.day} begins.`);
    }
    return events;
  }

  /** One frame of ambient time: floating texts rise and fade, banners pass. */
  function step(dt) {
    for (let i = state.fx.length - 1; i >= 0; i -= 1) {
      state.fx[i].ttl -= dt;
      state.fx[i].y -= 18 * dt;
      if (state.fx[i].ttl <= 0) state.fx.splice(i, 1);
    }
    if (state.bannerTtl > 0) {
      state.bannerTtl -= dt;
      if (state.bannerTtl <= 0) state.banner = null;
    }
  }

  /** Set one plot directly: the screenshot scenes stage real states this way. */
  function stagePlot(index, cropId, progress, moisture) {
    const plot = state.plots[index];
    plot.crop = cropId;
    plot.progress = progress;
    plot.moisture = moisture;
  }

  reset();
  return { state, reset, score, plotAt, plotCentre, plant, water, harvest, usePlot, buySeed, endDay, step, stagePlot };
}
