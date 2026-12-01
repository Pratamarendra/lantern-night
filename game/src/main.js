// Boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. Screens:
// title, play, paused, game over and win.
//
// ?seed=N fixes the night's pattern. ?shot=start|play|night|end (with
// &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BITE,
  EVENT_BUILD,
  EVENT_COOK,
  EVENT_DAY,
  EVENT_EAT,
  EVENT_GATHER,
  EVENT_OVER,
  EVENT_WIN,
  createWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import {
  SCREEN_OVER,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
  SCREEN_WIN,
  createRenderer,
} from './render.js';
import {
  playBite,
  playBuild,
  playCook,
  playDay,
  playEat,
  playGather,
  playWin,
  unlockSound,
} from './sound.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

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

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.player.hurt = 0;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    unlockSound();
    announce('Playing. Gather wood and berries, build a fire, survive 3 days until dawn.');
  }

  function finishGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (won) {
      playWin();
      announce(`You survived! Score ${world.state.score}. Best ${best}.`);
    } else {
      announce(`Game over. ${world.state.deathReason} Score ${world.state.score}. Best ${best}.`);
    }
  }

  function handleFlags() {
    const flags = input.takeFlags();
    if (flags.confirm && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      startGame();
    } else if (flags.pause && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if ((flags.pause || flags.confirm) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0, y: 0 }, { gather: false, build: false, cook: false, eatBerry: false, eatMeal: false });
      return;
    }
    const move = input.takeMove(world.state.player);
    const actions = input.takeActions();
    const events = world.step(STEP, move, actions);
    if (events & EVENT_WIN) finishGame(true);
    else if (events & EVENT_OVER) finishGame(false);
    else {
      if (events & EVENT_GATHER) playGather();
      if (events & EVENT_BUILD) { playBuild(); announce('Campfire built. Wolves keep away.'); }
      if (events & EVENT_COOK) { playCook(); announce('Cooked a meal.'); }
      if (events & EVENT_EAT) playEat();
      if (events & EVENT_BITE) { playBite(); announce(`A wolf bit you! Health ${Math.ceil(world.state.health)}.`); }
      if (events & EVENT_DAY) { playDay(); announce(`Day ${world.state.day}.`); }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleFlags();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lantern Night. Press Space or click to start. Gather, build a fire, survive until dawn.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
