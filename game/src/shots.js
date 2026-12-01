// Screenshot scenes behind ?shot=start|play|night|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot — walk to the nearest resource and
// gather it, build a fire when the materials are ready, cook when
// berries are spare, and back away from wolves — so every frame is what
// a short game really looks like and the same seed gives the same frame.
import { FIRE_RADIUS, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN, KIND_WOLF } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 26;
const NIGHT_SECONDS = 58;
const END_LIMIT_SECONDS = 400;

/** Steer one step: walk toward the nearest useful thing, gather in range. */
function autopilot(state, world) {
  const p = state.player;
  const move = { x: 0, y: 0 };
  const actions = { gather: false, build: false, cook: false, eatBerry: false, eatMeal: false };
  // Flee the nearest wolf if it is close.
  let nearestWolf = null;
  let wolfDist = Infinity;
  for (const w of state.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < wolfDist) { wolfDist = d; nearestWolf = w; }
  }
  if (nearestWolf && wolfDist < 130) {
    const d = wolfDist || 1;
    move.x = (p.x - nearestWolf.x) / d;
    move.y = (p.y - nearestWolf.y) / d;
    return { move, actions };
  }
  // Build a fire as soon as we can afford one.
  if (state.inventory.wood >= 3 && state.inventory.stone >= 2 && state.fires.length === 0) {
    actions.build = true;
    return { move, actions };
  }
  // Cook a meal by the fire when berries are spare.
  if (state.fires.length > 0 && state.inventory.berries >= 4 && state.inventory.meals === 0) {
    actions.cook = true;
    return { move, actions };
  }
  if (state.hunger < 55 && state.inventory.meals > 0) actions.eatMeal = true;
  else if (state.hunger < 45 && state.inventory.berries > 0) actions.eatBerry = true;
  // Walk to the nearest gatherable node.
  const node = world.nearestNode(9999);
  if (!node) return { move, actions };
  const dx = node.x - p.x;
  const dy = node.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < 40) actions.gather = true;
  else { move.x = dx / d; move.y = dy / d; }
  return { move, actions };
}

/**
 * Set `world` to the named scene and return the screen to draw over it
 * and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'night' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, { gather: false, build: false, cook: false, eatBerry: false, eatMeal: false });
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'night' ? NIGHT_SECONDS : PLAY_SECONDS;
  let finished = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    const { move, actions } = autopilot(world.state, world);
    const events = world.step(STEP, move, actions);
    if (events & EVENT_OVER) { finished = EVENT_OVER; break; }
    if (events & EVENT_WIN) { finished = EVENT_WIN; break; }
  }
  if (finished === EVENT_WIN) return { screen: SCREEN_WIN, best: world.state.score };
  if (finished === EVENT_OVER || world.state.health <= 0) return { screen: SCREEN_OVER, best: world.state.score };
  return { screen: SCREEN_PLAY, best: world.state.score };
}
