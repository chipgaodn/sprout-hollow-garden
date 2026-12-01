// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. Every plant is drawn from the crop's own shapes, so each crop is
// recognisable at every stage, and the beds stay the hero: a tidy HUD above, the
// season calendar and the shop below.

import {
  BEDS, CROPS, FIELD, FONT, LAYOUT, MOISTURE_NEED, OBJECTIVE_TARGET,
  PALETTE, SEASON_DAYS, SEASONS, TOTAL_DAYS,
} from './config.js';
import { cropById, dayOfSeason, seasonOf, sellPrice } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** A stable speck of decoration from an index, so the lawn never shifts between runs. */
function hash01(index, salt) {
  const v = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function lerpColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    view.ratio = ratio;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight ?? ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function leaf(x, y, rx, ry, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  /** Client pixels (relative to the canvas) into logical playfield pixels. */
  function toField(clientX, clientY) {
    return {
      x: (clientX * view.ratio - view.x) / view.scale,
      y: (clientY * view.ratio - view.y) / view.scale,
    };
  }

  // ---- the garden ----

  function drawLawn() {
    context.fillStyle = PALETTE.grass;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Mow stripes, and a few pebbles and wildflowers that never move.
    for (let band = 0; band < 8; band += 1) {
      if (band % 2 === 0) continue;
      context.fillStyle = PALETTE.grassDark;
      context.globalAlpha = 0.25;
      context.fillRect(0, band * 90, FIELD.width, 90);
      context.globalAlpha = 1;
    }
    for (let i = 0; i < 26; i += 1) {
      const x = 20 + hash01(i, 1) * 1240;
      const y = 70 + hash01(i, 2) * 620;
      if (x > 40 && x < 760 && y > 76 && y < 480) continue;
      if (x > 756 && x < 1240 && y > 76 && y < 480) continue;
      if (y > 484) continue;
      circle(x, y, 2 + hash01(i, 3) * 2, i % 3 === 0 ? '#ffffff' : '#ffd94a');
    }
  }

  /** Growth stage 0-3 from progress: 0 a seed, 3 ripe and ready. */
  function stageOf(plot, crop) {
    if (plot.progress <= 0) return 0;
    return Math.min(3, Math.floor((plot.progress / crop.growDays) * 4));
  }

  function drawCrop(plot, cx, baseY, now) {
    const crop = cropById(plot.crop);
    const stage = stageOf(plot, crop);
    const sway = Math.sin(now * 1.4 + cx * 0.05) * (stage === 3 ? 1.5 : 0.8);
    context.strokeStyle = crop.leaf;
    context.lineWidth = 3;
    context.lineCap = 'round';
    if (crop.id === 'sunflower') {
      const h = 14 + stage * 16;
      context.beginPath();
      context.moveTo(cx, baseY);
      context.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway * 2, baseY - h);
      context.stroke();
      leaf(cx - 8, baseY - h * 0.45, 9, 4, -0.6, crop.leaf);
      leaf(cx + 8, baseY - h * 0.7, 9, 4, 0.6, crop.leaf);
      if (stage >= 2) {
        const hx = cx + sway * 2;
        const hy = baseY - h - 8;
        for (let p = 0; p < 8; p += 1) {
          const a = (p / 8) * Math.PI * 2;
          leaf(hx + Math.cos(a) * 13, hy + Math.sin(a) * 13, 7, 3.5, a, '#f7c948');
        }
        circle(hx, hy, stage === 3 ? 11 : 7, '#7a4a21');
        if (stage === 3) {
          context.fillStyle = '#a06a2e';
          for (let d = 0; d < 5; d += 1) circle(hx - 4 + (d % 3) * 4, hy - 3 + Math.floor(d / 3) * 6, 1.2, '#a06a2e');
        }
      }
      return;
    }
    if (crop.id === 'pumpkin') {
      const h = 8 + stage * 7;
      context.beginPath();
      context.moveTo(cx - 26, baseY);
      context.quadraticCurveTo(cx, baseY - h, cx + 26, baseY - 2);
      context.stroke();
      leaf(cx - 14, baseY - 6, 10, 5, -0.5, crop.leaf);
      leaf(cx + 12, baseY - 8, 10, 5, 0.5, crop.leaf);
      if (stage >= 2) {
        circle(cx + sway, baseY - 12, stage === 3 ? 17 : 9, crop.fruit);
        context.strokeStyle = '#c85f0e';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(cx + sway, baseY - 26);
        context.lineTo(cx + sway, baseY - 2);
        context.stroke();
        context.beginPath();
        context.moveTo(cx + sway, baseY - 24);
        context.quadraticCurveTo(cx + sway + 6, baseY - 30, cx + sway + 9, baseY - 24);
        context.stroke();
      }
      return;
    }
    if (crop.id === 'lettuce') {
      if (stage === 0) {
        leaf(cx - 4, baseY - 4, 5, 2.5, -0.5, crop.leaf);
        leaf(cx + 4, baseY - 4, 5, 2.5, 0.5, crop.leaf);
        return;
      }
      const r = 6 + stage * 6;
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i - 2) * 0.55;
        leaf(cx + Math.cos(a) * r * 0.7, baseY - 4 - Math.abs(Math.sin(a)) * r * 0.6, r * 0.55, r * 0.32, a + 1.57, crop.leaf);
      }
      circle(cx, baseY - r * 0.55, r * 0.62, crop.fruit);
      return;
    }
    // Pea shoot and tomato share a bushy habit; the fruit tells them apart.
    const h = 10 + stage * 10;
    context.beginPath();
    context.moveTo(cx, baseY);
    context.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway * 1.5, baseY - h);
    context.stroke();
    leaf(cx - 8, baseY - h * 0.4, 9, 4, -0.7, crop.leaf);
    leaf(cx + 8, baseY - h * 0.65, 9, 4, 0.7, crop.leaf);
    leaf(cx - 6, baseY - h * 0.85, 7, 3.5, -0.4, crop.leaf);
    if (stage >= 2) {
      if (crop.id === 'pea') {
        roundRect(cx - 12, baseY - h - 8, 7, 16, 3);
        context.fillStyle = crop.fruit;
        context.fill();
        roundRect(cx + 5, baseY - h - 4, 7, 16, 3);
        context.fill();
      } else {
        circle(cx - 10, baseY - h - 2, stage === 3 ? 7 : 4, crop.fruit);
        circle(cx + 9, baseY - h - 8, stage === 3 ? 7 : 4, crop.fruit);
        circle(cx + 1, baseY - h - 14, stage === 3 ? 6 : 4, crop.fruit);
      }
    }
  }

  function drawPlot(plot, index, now, hover) {
    const col = index % BEDS.cols;
    const row = Math.floor(index / BEDS.cols);
    const x = BEDS.x + col * (BEDS.plotW + BEDS.gapX);
    const y = BEDS.y + row * (BEDS.plotH + BEDS.gapY);
    const wet = plot.moisture / 100;
    context.fillStyle = lerpColor(PALETTE.soilDry, PALETTE.soilWet, wet);
    roundRect(x, y, BEDS.plotW, BEDS.plotH, 10);
    context.fill();
    context.strokeStyle = hover ? '#ffffff' : PALETTE.soilEdge;
    context.lineWidth = hover ? 3 : 2;
    context.stroke();
    // Furrows in the soil.
    context.strokeStyle = 'rgba(0,0,0,0.18)';
    context.lineWidth = 2;
    for (let f = 1; f <= 2; f += 1) {
      context.beginPath();
      context.moveTo(x + 10, y + (BEDS.plotH / 3) * f);
      context.lineTo(x + BEDS.plotW - 10, y + (BEDS.plotH / 3) * f);
      context.stroke();
    }
    if (plot.moisture < MOISTURE_NEED && plot.crop !== null) {
      // Parched soil cracks when a crop is thirsty.
      context.strokeStyle = 'rgba(60,35,15,0.55)';
      context.beginPath();
      context.moveTo(x + 18, y + 14);
      context.lineTo(x + 30, y + 26);
      context.lineTo(x + 24, y + 38);
      context.moveTo(x + 78, y + 56);
      context.lineTo(x + 66, y + 68);
      context.stroke();
    }
    if (plot.crop !== null) {
      const crop = cropById(plot.crop);
      const ready = plot.progress >= crop.growDays;
      if (ready) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 4);
        context.strokeStyle = `rgba(255,217,74,${0.55 + pulse * 0.45})`;
        context.lineWidth = 3;
        roundRect(x + 2, y + 2, BEDS.plotW - 4, BEDS.plotH - 4, 9);
        context.stroke();
      }
      drawCrop(plot, x + BEDS.plotW / 2, y + BEDS.plotH - 14, now);
      if (ready || plot.moisture < MOISTURE_NEED) {
        const label = ready ? 'READY' : 'THIRSTY';
        const labelColor = ready ? '#fff3c4' : '#ffd9a8';
        context.font = `bold 13px ${FONT}`;
        const labelW = context.measureText(label).width + 12;
        context.fillStyle = 'rgba(43,58,36,0.72)';
        roundRect(x + BEDS.plotW / 2 - labelW / 2, y + 4, labelW, 18, 9);
        context.fill();
        text(label, x + BEDS.plotW / 2, y + 17, 13, labelColor, 'center', 'bold');
      }
    } else if (hover) {
      text('+ plant', x + BEDS.plotW / 2, y + BEDS.plotH / 2 + 5, 14, 'rgba(255,255,255,0.85)', 'center', 'bold');
    }
    // Moisture bar along the bottom of the plot.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fillRect(x + 8, y + BEDS.plotH - 8, BEDS.plotW - 16, 4);
    context.fillStyle = PALETTE.water;
    context.fillRect(x + 8, y + BEDS.plotH - 8, (BEDS.plotW - 16) * wet, 4);
  }

  // ---- the watering can, in hand ----

  function drawCan(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.rotate(-0.15);
    // Body.
    context.fillStyle = '#5b8c5a';
    roundRect(-22, -14, 44, 30, 8);
    context.fill();
    context.fillStyle = '#4a7a49';
    roundRect(-22, -14, 44, 10, 8);
    context.fill();
    // Spout with a rose.
    context.strokeStyle = '#4a7a49';
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(20, -4);
    context.lineTo(40, 6);
    context.stroke();
    context.fillStyle = '#7fb069';
    circle(43, 8, 6, '#7fb069');
    // Handle.
    context.strokeStyle = '#3d663c';
    context.lineWidth = 5;
    context.beginPath();
    context.arc(-22, 1, 12, Math.PI * 0.55, Math.PI * 1.5);
    context.stroke();
    // Droplets falling from the rose.
    context.fillStyle = PALETTE.water;
    circle(47, 18, 2.5, PALETTE.water);
    circle(52, 28, 2, PALETTE.water);
    circle(44, 38, 2, PALETTE.water);
    context.restore();
  }

  // ---- the top bar ----

  function drawHud(state) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, LAYOUT.hudH);
    context.fillStyle = PALETTE.hudEdge;
    context.fillRect(0, LAYOUT.hudH - 4, FIELD.width, 4);
    // Title and a sprout.
    leaf(34, 34, 10, 5, -0.6, '#8fce6e');
    leaf(42, 30, 10, 5, 0.6, '#a8e063');
    text('SPROUT HOLLOW', 56, 40, 26, PALETTE.textLight, 'left', 'bold');
    // Coins and score.
    circle(330, 32, 12, PALETTE.coin);
    text('c', 330, 37, 15, '#7a5b00', 'center', 'bold');
    text(`${state.coins}`, 348, 40, 24, PALETTE.textLight, 'left', 'bold');
    text(`Score ${scoreOf(state)}`, 420, 40, 20, '#cfe3b8', 'left');
    // Season calendar strip in the middle: the season's 7 days, today lit.
    const season = SEASONS[seasonOf(state.day)];
    text(`${season.name} · Day ${dayOfSeason(state.day)}/${SEASON_DAYS}`, 560, 26, 15, '#cfe3b8', 'left', 'bold');
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const cx = 560 + d * 34;
      const cy = 34;
      const isToday = d === dayOfSeason(state.day) - 1;
      const isPast = d < dayOfSeason(state.day) - 1;
      context.fillStyle = isToday ? season.color : 'rgba(255,255,255,0.14)';
      roundRect(cx, cy, 28, 22, 5);
      context.fill();
      text(`${d + 1}`, cx + 14, cy + 16, 13, isToday ? '#2b3a24' : PALETTE.textLight, 'center', isToday ? 'bold' : '');
      if (isPast) {
        context.strokeStyle = PALETTE.textLight;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(cx + 9, cy + 11);
        context.lineTo(cx + 13, cy + 15);
        context.lineTo(cx + 20, cy + 7);
        context.stroke();
      }
    }
    // Objective, right.
    text(`Harvest ${state.harvestedTotal}/${OBJECTIVE_TARGET}`, 1010, 26, 15, '#cfe3b8', 'left', 'bold');
    context.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(1010, 32, 210, 10, 5);
    context.fill();
    context.fillStyle = state.objectiveDone ? PALETTE.coin : '#8fce6e';
    roundRect(1010, 32, 210 * Math.min(1, state.harvestedTotal / OBJECTIVE_TARGET), 10, 5);
    context.fill();
    text(state.objectiveDone ? 'Objective done!' : 'before Autumn ends', 1010, 58, 13, '#cfe3b8', 'left');
  }

  function scoreOf(state) {
    return state.coins + state.harvestedTotal * 10;
  }

  // ---- the right panel: calendar, objective, log ----

  function drawRightPanel(state) {
    const p = LAYOUT.rightPanel;
    context.fillStyle = PALETTE.panel;
    roundRect(p.x, p.y, p.w, p.h, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    const season = SEASONS[seasonOf(state.day)];
    let y = p.y + 24;
    text('SEASON CALENDAR', p.x + 20, y, 16, PALETTE.muted, 'left', 'bold');
    y += 26;
    circle(p.x + 30, y - 5, 9, season.color);
    text(`${season.name} — Day ${state.day} of ${TOTAL_DAYS}`, p.x + 46, y, 22, PALETTE.text, 'left', 'bold');
    y += 20;
    text(`${SEASON_DAYS - dayOfSeason(state.day)} day${SEASON_DAYS - dayOfSeason(state.day) === 1 ? '' : 's'} left in ${season.name}`, p.x + 20, y, 14, PALETTE.muted, 'left');
    y += 22;
    // A row for each season: its 7 days, today ringed.
    for (let s = 0; s < SEASONS.length; s += 1) {
      const sSeason = SEASONS[s];
      text(sSeason.name, p.x + 20, y + 18, 15, s === seasonOf(state.day) ? PALETTE.text : PALETTE.muted, 'left', s === seasonOf(state.day) ? 'bold' : '');
      for (let d = 0; d < SEASON_DAYS; d += 1) {
        const dayNumber = s * SEASON_DAYS + d + 1;
        const cx = p.x + 110 + d * 48;
        const isToday = dayNumber === state.day;
        const isPast = dayNumber < state.day;
        context.fillStyle = isToday ? sSeason.color : isPast ? '#e8e2c8' : '#ffffff';
        context.strokeStyle = isToday ? '#2b3a24' : PALETTE.panelEdge;
        context.lineWidth = isToday ? 2.5 : 1.5;
        roundRect(cx, y, 42, 26, 6);
        context.fill();
        context.stroke();
        text(`${dayNumber}`, cx + 21, y + 19, 14, isToday ? '#2b3a24' : PALETTE.text, 'center', isToday ? 'bold' : '');
      }
      y += 32;
    }
    y += 2;
    const bonusCrops = CROPS.filter((c) => c.seasons.includes(season.id));
    text(`In season: ${bonusCrops.map((c) => c.name).join(' & ')} sell +50%`, p.x + 20, y, 15, '#b06a1e', 'left', 'bold');
    y += 12;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(p.x + 20, y);
    context.lineTo(p.x + p.w - 20, y);
    context.stroke();
    y += 18;
    text('OBJECTIVE', p.x + 20, y, 16, PALETTE.muted, 'left', 'bold');
    y += 20;
    text(`Harvest ${OBJECTIVE_TARGET} crops before Autumn ends.`, p.x + 20, y, 15, PALETTE.text, 'left');
    y += 10;
    context.fillStyle = '#e8e2c8';
    roundRect(p.x + 20, y, p.w - 40, 12, 6);
    context.fill();
    context.fillStyle = state.objectiveDone ? PALETTE.coin : '#8fce6e';
    roundRect(p.x + 20, y, (p.w - 40) * Math.min(1, state.harvestedTotal / OBJECTIVE_TARGET), 12, 6);
    context.fill();
    y += 34;
    text('GARDEN LOG', p.x + 20, y, 16, PALETTE.muted, 'left', 'bold');
    y += 18;
    for (let i = 0; i < state.log.length; i += 1) {
      text(`· ${state.log[i]}`, p.x + 20, y + i * 18, 13, i === 0 ? PALETTE.text : PALETTE.muted, 'left');
    }
  }

  // ---- the bottom bar: seed shop, harvest basket, tools ----

  function drawCropIcon(crop, x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    if (crop.id === 'sunflower') {
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        leaf(Math.cos(a) * 11, Math.sin(a) * 11, 6, 3, a, '#f7c948');
      }
      circle(0, 0, 9, '#7a4a21');
    } else if (crop.id === 'pumpkin') {
      circle(0, 0, 13, crop.fruit);
      context.strokeStyle = '#c85f0e';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, -12);
      context.lineTo(0, 12);
      context.stroke();
    } else if (crop.id === 'lettuce') {
      circle(0, 0, 13, crop.fruit);
      circle(-5, -4, 6, crop.leaf);
      circle(5, -4, 6, crop.leaf);
    } else if (crop.id === 'pea') {
      roundRect(-10, -12, 6, 14, 3);
      context.fillStyle = crop.fruit;
      context.fill();
      roundRect(4, -12, 6, 14, 3);
      context.fill();
      leaf(-8, 4, 7, 3.5, -0.5, crop.leaf);
      leaf(8, 4, 7, 3.5, 0.5, crop.leaf);
    } else {
      circle(-6, -2, 6, crop.fruit);
      circle(6, -6, 6, crop.fruit);
      circle(0, 6, 6, crop.fruit);
      leaf(-10, 6, 7, 3.5, -0.6, crop.leaf);
      leaf(10, 6, 7, 3.5, 0.6, crop.leaf);
    }
    context.restore();
  }

  function drawShop(state) {
    const s = LAYOUT.shop;
    text('SEED SHOP — click a card to pick it, B to buy', s.x, s.y - 8, 14, PALETTE.textLight, 'left', 'bold');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const x = s.x + i * (s.cardW + s.gap);
      const y = s.y;
      const selected = state.selected === crop.id && state.tool === 'seed';
      const inSeason = crop.seasons.includes(SEASONS[seasonOf(state.day)].id);
      context.fillStyle = PALETTE.card;
      roundRect(x, y, s.cardW, s.cardH, 10);
      context.fill();
      context.strokeStyle = selected ? '#4a8f3e' : PALETTE.cardEdge;
      context.lineWidth = selected ? 3 : 1.5;
      context.stroke();
      text(`[${crop.key}]`, x + 10, y + 18, 12, PALETTE.muted, 'left', 'bold');
      if (inSeason) text('★ +50%', x + s.cardW - 10, y + 18, 12, '#b06a1e', 'right', 'bold');
      drawCropIcon(crop, x + s.cardW / 2, y + 52, 1.15);
      text(crop.name, x + s.cardW / 2, y + 84, 15, PALETTE.text, 'center', 'bold');
      text(`${crop.growDays} days · sells ${sellPrice(crop, state.day)}c`, x + s.cardW / 2, y + 102, 12, PALETTE.muted, 'center');
      // Buy button and owned count.
      context.fillStyle = state.coins >= crop.seedCost ? '#4a8f3e' : '#b9b39a';
      roundRect(x + 10, y + 114, 62, 26, 6);
      context.fill();
      text(`Buy ${crop.seedCost}c`, x + 41, y + 132, 12, '#ffffff', 'center', 'bold');
      text(`× ${state.seeds[crop.id] ?? 0}`, x + s.cardW - 12, y + 132, 14, PALETTE.text, 'right', 'bold');
    }
  }

  function drawBasket(state) {
    const b = LAYOUT.basket;
    context.fillStyle = PALETTE.panel;
    roundRect(b.x, b.y, b.w, b.h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 1.5;
    context.stroke();
    text('HARVEST BASKET', b.x + 14, b.y + 22, 14, PALETTE.muted, 'left', 'bold');
    let y = b.y + 48;
    for (const crop of CROPS) {
      drawCropIcon(crop, b.x + 26, y - 4, 0.7);
      text(crop.name, b.x + 44, y, 14, PALETTE.text, 'left');
      text(`× ${state.harvested[crop.id] ?? 0}`, b.x + b.w - 14, y, 14, PALETTE.text, 'right', 'bold');
      y += 20;
    }
    text(`Earned from sales: ${state.earned}c`, b.x + 14, b.y + b.h - 12, 13, '#b06a1e', 'left', 'bold');
  }

  function drawTools(state) {
    const t = LAYOUT.tools;
    // Watering can button.
    const canActive = state.tool === 'can';
    context.fillStyle = canActive ? '#dcefc9' : PALETTE.card;
    roundRect(t.x, t.y, t.w, 62, 10);
    context.fill();
    context.strokeStyle = canActive ? '#4a8f3e' : PALETTE.cardEdge;
    context.lineWidth = canActive ? 3 : 1.5;
    context.stroke();
    drawCan(t.x + 34, t.y + 32, 0.85);
    text('Watering Can', t.x + 62, t.y + 28, 15, PALETTE.text, 'left', 'bold');
    text('W or click · waters soil', t.x + 62, t.y + 48, 12, PALETTE.muted, 'left');
    // End Day button.
    context.fillStyle = PALETTE.accent;
    roundRect(t.x, t.y + 74, t.w, 52, 10);
    context.fill();
    text('END DAY  →', t.x + t.w / 2, t.y + 99, 20, '#ffffff', 'center', 'bold');
    text(`Day ${state.day} → ${Math.min(state.day + 1, TOTAL_DAYS)}  (E / Space)`, t.x + t.w / 2, t.y + 118, 12, '#ffffff', 'center');
    text('1-5 seeds · W can · M mute · P pause', t.x, t.y + 146, 12, PALETTE.textLight, 'left');
  }

  // ---- floating texts, banner, panels ----

  function drawFx(state) {
    for (const fx of state.fx) {
      context.globalAlpha = Math.min(1, fx.ttl);
      text(fx.text, fx.x, fx.y, 15, fx.color, 'center', 'bold');
      context.globalAlpha = 1;
    }
  }

  function drawBanner(state) {
    if (state.banner === null) return;
    const alpha = Math.min(1, state.bannerTtl);
    context.globalAlpha = alpha;
    context.fillStyle = 'rgba(43,58,36,0.92)';
    // Across the beds only, so the season panel stays readable beside it.
    roundRect(BEDS.x, 300, BEDS.cols * BEDS.plotW + (BEDS.cols - 1) * BEDS.gapX, 64, 12);
    context.fill();
    text(state.banner, BEDS.x + (BEDS.cols * BEDS.plotW + (BEDS.cols - 1) * BEDS.gapX) / 2, 340, 24, '#ffe9a8', 'center', 'bold');
    context.globalAlpha = 1;
  }

  function drawPanel(title, lines, prompt, best) {
    const width = 640;
    const height = 150 + lines.length * 34;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(20,32,16,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.text, 'center', 'bold');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 112 + i * 34, 19, PALETTE.muted, 'center');
    }
    if (best !== null && best !== undefined) text(`Best score: ${best}`, FIELD.width / 2, y + height - 62, 18, PALETTE.text, 'center', 'bold');
    text(prompt, FIELD.width / 2, y + height - 30, 20, '#4a8f3e', 'center', 'bold');
  }

  /** Clickable zones in logical coordinates, for the loop's pointer handling. */
  function hitZones() {
    const s = LAYOUT.shop;
    const zones = { cards: [], buys: [], can: null, endDay: null };
    for (let i = 0; i < CROPS.length; i += 1) {
      const x = s.x + i * (s.cardW + s.gap);
      zones.cards.push({ crop: CROPS[i].id, x, y: s.y, w: s.cardW, h: s.cardH });
      zones.buys.push({ crop: CROPS[i].id, x: x + 10, y: s.y + 114, w: 62, h: 26 });
    }
    const t = LAYOUT.tools;
    zones.can = { x: t.x, y: t.y, w: t.w, h: 62 };
    zones.endDay = { x: t.x, y: t.y + 74, w: t.w, h: 52 };
    return zones;
  }

  /** Paint one frame: the lawn and beds, the HUD and panels, then the screen's overlay. */
  function draw(state, screen, best, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawLawn();
    const hover = state.pointer.inside ? state.pointer : null;
    for (let i = 0; i < state.plots.length; i += 1) {
      const col = i % BEDS.cols;
      const row = Math.floor(i / BEDS.cols);
      const px = BEDS.x + col * (BEDS.plotW + BEDS.gapX);
      const py = BEDS.y + row * (BEDS.plotH + BEDS.gapY);
      const isHover = hover !== null && hover.x >= px && hover.x <= px + BEDS.plotW && hover.y >= py && hover.y <= py + BEDS.plotH;
      drawPlot(state.plots[i], i, now, isHover);
    }
    drawHud(state);
    drawRightPanel(state);
    drawShop(state);
    drawBasket(state);
    drawTools(state);
    drawFx(state);
    drawBanner(state);
    // The watering can follows the pointer when it is the tool in hand.
    if (state.tool === 'can' && state.pointer.inside && screen === SCREEN_PLAY) {
      drawCan(state.pointer.x + 8, state.pointer.y - 6, 1);
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('SPROUT HOLLOW', [
        'Grow a garden through Spring, Summer and Autumn.',
        'Plant seeds, keep the soil wet, harvest ripe crops.',
        'In-season crops sell for +50%. Harvest 15 before Autumn ends!',
        'Click a bed to plant or water · 1-5 pick seeds · W watering can · E ends the day',
      ], 'Press Space or click to start', best);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to keep gardening', null);
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `Harvested ${state.harvestedTotal} crops · earned ${state.earned}c from sales`,
        `Final score: ${scoreOf(state)}${state.objectiveDone ? ' — objective complete!' : ''}`,
        state.harvestedTotal >= OBJECTIVE_TARGET ? 'A fine harvest. The hollow will remember it.' : 'The beds rest until next spring.',
      ];
      drawPanel("Season's End", lines, 'Press R to plant again', best);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField, hitZones, drawCropIcon };
}
