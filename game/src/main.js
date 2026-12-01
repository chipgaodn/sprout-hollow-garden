// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and season's end.
//
// ?seed=N fixes the garden's rain. ?shot=cover|plant|harvest|season (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUY, EVENT_DAY, EVENT_ERROR, EVENT_HARVEST, EVENT_OBJECTIVE, EVENT_OVER, EVENT_PLANT, EVENT_SEASON, EVENT_WATER } from './world.js';
import { ACTION_BUY, ACTION_CAN, ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_SEED_1, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Play the sound an event flag asks for; errors get a dull buzz. */
function soundFor(events) {
  if (events & EVENT_ERROR) audio.error();
  if (events & EVENT_PLANT) audio.plant();
  if (events & EVENT_WATER) audio.water();
  if (events & EVENT_HARVEST) audio.harvest();
  if (events & EVENT_BUY) audio.buy();
  if (events & EVENT_OBJECTIVE) audio.coin();
  if (events & EVENT_SEASON) audio.season();
  else if (events & EVENT_DAY) audio.day();
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    // A fixed clock, so the staged frame is the same every run.
    renderer.draw(world.state, scene.screen, scene.best, 1.0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    onPointerDown(clientX, clientY) {
      const field = renderer.toField(clientX, clientY);
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PLAY) handleClick(field);
    },
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest before Autumn ends.');
  }

  function endSeason() {
    screen = SCREEN_OVER;
    const score = world.score();
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(`Season's end. Score ${score}. Best ${best}.`);
  }

  function endDay() {
    const events = world.endDay();
    soundFor(events);
    if (events & EVENT_OVER) endSeason();
  }

  /** A click: a shop card, a buy button, the can, End Day, or a bed. */
  function handleClick(field) {
    const zones = renderer.hitZones();
    for (const buy of zones.buys) {
      if (field.x >= buy.x && field.x <= buy.x + buy.w && field.y >= buy.y && field.y <= buy.y + buy.h) {
        soundFor(world.buySeed(buy.crop));
        return;
      }
    }
    for (const card of zones.cards) {
      if (field.x >= card.x && field.x <= card.x + card.w && field.y >= card.y && field.y <= card.y + card.h) {
        world.state.selected = card.crop;
        world.state.tool = 'seed';
        return;
      }
    }
    const can = zones.can;
    if (field.x >= can.x && field.x <= can.x + can.w && field.y >= can.y && field.y <= can.y + can.h) {
      world.state.tool = world.state.tool === 'can' ? 'seed' : 'can';
      return;
    }
    const end = zones.endDay;
    if (field.x >= end.x && field.x <= end.x + end.w && field.y >= end.y && field.y <= end.y + end.h) {
      endDay();
      return;
    }
    const plot = world.plotAt(field.x, field.y);
    if (plot >= 0) soundFor(world.usePlot(plot));
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & ACTION_RESTART && screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) endDay();
    else if (actions & ACTION_CAN) {
      world.state.tool = world.state.tool === 'can' ? 'seed' : 'can';
    } else if (actions & ACTION_BUY) {
      soundFor(world.buySeed(world.state.selected));
    }
    for (let i = 0; i < 5; i += 1) {
      if (actions & (ACTION_SEED_1 << i)) {
        world.state.selected = ['pea', 'lettuce', 'tomato', 'sunflower', 'pumpkin'][i];
        world.state.tool = 'seed';
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    // The pointer, mapped into the playfield, is where the can is held.
    const pointer = input.pointer;
    const field = renderer.toField(pointer.x, pointer.y);
    world.state.pointer = { x: field.x, y: field.y, inside: pointer.inside };
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE) {
      while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_TITLE)) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, now / 1000);
  }

  // Leaving the tab pauses a running game rather than letting a day pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sprout Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Debug hook for automated play-tests (read-only state inspection).
window.__world = world;
