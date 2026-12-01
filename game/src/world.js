// The survival rules: a lantern girl, Mira, in a rainy Seoul alley garden.
// She gathers wood, berries and stone, builds campfires, eats, and keeps
// the night wolves away until the dawn of day 4. One fixed step at a time,
// so the same seed always plays the same night.
import {
  BERRY_FOOD,
  BUSH_BERRIES,
  COLD_DAMAGE,
  DAY_LENGTH,
  DAYS_TO_WIN,
  FIRE_COST,
  FIRE_HEAL,
  FIRE_RADIUS,
  GATHER_RANGE,
  HUNGER_DAMAGE,
  HUNGER_DRAIN,
  MEAL_FOOD,
  NIGHT_START,
  PLAYER,
  RAIN_CHANCE,
  ROCK_STONE,
  TREE_WOOD,
  VIEW,
  WOLF_BITE,
  WOLF_SPEED,
} from './config.js';

export const EVENT_GATHER = 1;
export const EVENT_BUILD = 2;
export const EVENT_EAT = 4;
export const EVENT_BITE = 8;
export const EVENT_DAY = 16;
export const EVENT_WIN = 32;
export const EVENT_OVER = 64;
export const EVENT_COOK = 128;

export const KIND_TREE = 'tree';
export const KIND_BUSH = 'bush';
export const KIND_ROCK = 'rock';
export const KIND_FIRE = 'fire';
export const KIND_WOLF = 'wolf';

const WORLD_MARGIN = 70;

function scatter(random, count, kind, avoid) {
  const placed = [];
  for (let i = 0; i < count; i += 1) {
    let x = 0;
    let y = 0;
    let ok = false;
    for (let tries = 0; tries < 20 && !ok; tries += 1) {
      x = random.range(WORLD_MARGIN, VIEW.width - WORLD_MARGIN);
      y = random.range(150, VIEW.height - WORLD_MARGIN);
      ok = avoid.every((p) => Math.hypot(p.x - x, p.y - y) > 90);
      if (ok) placed.push({ kind, x, y, amount: kind === KIND_TREE ? TREE_WOOD : kind === KIND_BUSH ? BUSH_BERRIES : ROCK_STONE, active: true });
    }
  }
  return placed;
}

export function createWorld(random) {
  const world = {
    random,
    state: null,
    reset() {
      const start = { x: VIEW.width / 2, y: VIEW.height / 2 + 60 };
      const nodes = [
        ...scatter(random, 7, KIND_TREE, [start]),
        ...scatter(random, 6, KIND_BUSH, [start]),
        ...scatter(random, 5, KIND_ROCK, [start]),
      ];
      world.state = {
        player: { x: start.x, y: start.y, vx: 0, vy: 0, facing: 1, walk: 0, hurt: 0 },
        health: PLAYER.maxHealth,
        hunger: PLAYER.maxHunger,
        day: 1,
        time: 8, // day starts at 08:00; night falls at time >= NIGHT_START + 8
        elapsed: 0,
        raining: false,
        rainTimer: 0,
        stormToday: random.next() < RAIN_CHANCE,
        stormDone: false,
        nodes,
        fires: [],
        wolves: [],
        inventory: { wood: 0, berries: 0, stone: 0, meals: 0 },
        gathered: 0,
        built: 0,
        eaten: 0,
        score: 0,
        deathReason: '',
        message: '',
        messageTimer: 0,
        wolfTimer: 6,
      };
    },
    isNight() {
      const s = world.state;
      return s.time >= NIGHT_START;
    },
    nearestNode(maxRange) {
      const s = world.state;
      let best = null;
      let bestDist = maxRange;
      for (const n of s.nodes) {
        if (!n.active || n.amount <= 0) continue;
        const d = Math.hypot(n.x - s.player.x, n.y - s.player.y);
        if (d < bestDist) { bestDist = d; best = n; }
      }
      return best;
    },
    nearestFire() {
      const s = world.state;
      let best = Infinity;
      for (const f of s.fires) best = Math.min(best, Math.hypot(f.x - s.player.x, f.y - s.player.y));
      return best;
    },
    gather() {
      const s = world.state;
      const node = world.nearestNode(GATHER_RANGE + 20);
      if (!node) return 0;
      node.amount -= 1;
      s.gathered += 1;
      if (node.kind === KIND_TREE) s.inventory.wood += 1;
      if (node.kind === KIND_BUSH) s.inventory.berries += 1;
      if (node.kind === KIND_ROCK) s.inventory.stone += 1;
      if (node.amount <= 0) node.active = false;
      s.message = node.kind === KIND_TREE ? '+1 wood' : node.kind === KIND_BUSH ? '+1 berries' : '+1 stone';
      s.messageTimer = 1.2;
      return EVENT_GATHER;
    },
    buildFire() {
      const s = world.state;
      if (s.inventory.wood < FIRE_COST.wood || s.inventory.stone < FIRE_COST.stone) {
        s.message = 'Need 3 wood + 2 stone for a fire';
        s.messageTimer = 1.5;
        return 0;
      }
      if (s.fires.length >= 2) {
        s.message = 'Two fires are enough';
        s.messageTimer = 1.5;
        return 0;
      }
      s.inventory.wood -= FIRE_COST.wood;
      s.inventory.stone -= FIRE_COST.stone;
      s.fires.push({ kind: KIND_FIRE, x: s.player.x + 40 * s.player.facing, y: s.player.y + 10, life: 999 });
      s.built += 1;
      s.message = 'Campfire built! Wolves keep away. Press C to cook.';
      s.messageTimer = 2;
      return EVENT_BUILD;
    },
    cook() {
      const s = world.state;
      if (world.nearestFire() > FIRE_RADIUS + 40) {
        s.message = 'Stand by a campfire to cook';
        s.messageTimer = 1.5;
        return 0;
      }
      if (s.inventory.berries < 2) {
        s.message = 'Need 2 berries to cook a meal';
        s.messageTimer = 1.5;
        return 0;
      }
      s.inventory.berries -= 2;
      s.inventory.meals += 1;
      s.message = 'Cooked a warm meal (+45 hunger)';
      s.messageTimer = 1.5;
      return EVENT_COOK;
    },
    eat(kind) {
      const s = world.state;
      if (kind === 'berry' && s.inventory.berries > 0) {
        s.inventory.berries -= 1;
        s.hunger = Math.min(PLAYER.maxHunger, s.hunger + BERRY_FOOD);
        s.eaten += 1;
        return EVENT_EAT;
      }
      if (kind === 'meal' && s.inventory.meals > 0) {
        s.inventory.meals -= 1;
        s.hunger = Math.min(PLAYER.maxHunger, s.hunger + MEAL_FOOD);
        s.eaten += 1;
        return EVENT_EAT;
      }
      return 0;
    },
    spawnWolf() {
      const s = world.state;
      const edge = random.pick(['left', 'right', 'top']);
      const x = edge === 'left' ? 30 : edge === 'right' ? VIEW.width - 30 : random.range(100, VIEW.width - 100);
      const y = edge === 'top' ? 110 : random.range(140, VIEW.height - 60);
      s.wolves.push({ kind: KIND_WOLF, x, y, biteTimer: 0, hp: 1 });
    },
    step(dt, move, actions) {
      const s = world.state;
      let events = 0;
      s.elapsed += dt;
      s.time += dt;
      // Hunger always drains; starving hurts.
      s.hunger = Math.max(0, s.hunger - HUNGER_DRAIN * dt);
      if (s.hunger <= 0) s.health -= HUNGER_DAMAGE * dt;
      // One storm per day, mid-day or early night.
      if (s.stormToday && !s.stormDone && s.time > 25 && s.time < 55) {
        s.raining = true;
        s.rainTimer += dt;
        if (s.rainTimer > 14) { s.raining = false; s.stormDone = true; }
      }
      const nearFire = world.nearestFire() < FIRE_RADIUS;
      if (s.raining && !nearFire) s.health -= COLD_DAMAGE * dt;
      if (nearFire) s.health = Math.min(PLAYER.maxHealth, s.health + FIRE_HEAL * dt);
      if (s.player.hurt > 0) s.player.hurt -= dt;
      if (s.messageTimer > 0) s.messageTimer -= dt;
      // Movement (top-down, clamped to the garden).
      const p = s.player;
      const len = Math.hypot(move.x, move.y) || 1;
      const moving = move.x !== 0 || move.y !== 0;
      p.vx = (move.x / len) * PLAYER.speed * (moving ? 1 : 0);
      p.vy = (move.y / len) * PLAYER.speed * (moving ? 1 : 0);
      p.x = Math.max(30, Math.min(VIEW.width - 30, p.x + p.vx * dt));
      p.y = Math.max(120, Math.min(VIEW.height - 30, p.y + p.vy * dt));
      if (move.x !== 0) p.facing = move.x > 0 ? 1 : -1;
      if (moving) p.walk += dt * 10;
      // Actions pressed this step.
      if (actions.gather) events |= world.gather();
      if (actions.build) events |= world.buildFire();
      if (actions.cook) events |= world.cook();
      if (actions.eatBerry) events |= world.eat('berry');
      if (actions.eatMeal) events |= world.eat('meal');
      // Wolves hunt at night, more of them the later the day.
      if (world.isNight()) {
        s.wolfTimer -= dt;
        const cap = 1 + Math.floor(s.day / 2);
        if (s.wolfTimer <= 0 && s.wolves.length < cap) {
          world.spawnWolf();
          s.wolfTimer = Math.max(6, 16 - s.day * 2);
        }
      }
      for (const w of s.wolves) {
        const dx = p.x - w.x;
        const dy = p.y - w.y;
        const d = Math.hypot(dx, dy) || 1;
        const fireDist = s.fires.reduce((m, f) => Math.min(m, Math.hypot(f.x - w.x, f.y - w.y)), Infinity);
        if (fireDist < FIRE_RADIUS) {
          // A wolf will not cross the firelight: back away.
          w.x -= (dx / d) * WOLF_SPEED * 0.7 * dt;
          w.y -= (dy / d) * WOLF_SPEED * 0.7 * dt;
        } else {
          w.x += (dx / d) * WOLF_SPEED * dt;
          w.y += (dy / d) * WOLF_SPEED * dt;
        }
        w.biteTimer -= dt;
        if (d < 34 && w.biteTimer <= 0 && p.hurt <= 0) {
          s.health -= WOLF_BITE;
          p.hurt = 0.8;
          w.biteTimer = 1.4;
          s.message = 'A wolf bit you! (-12 health)';
          s.messageTimer = 1.5;
          events |= EVENT_BITE;
        }
      }
      s.wolves = s.wolves.filter((w) => w.x > -40 && w.x < VIEW.width + 40 && w.y > 60 && w.y < VIEW.height + 40);
      // Day rolls over at dawn; survive day 3 and you win.
      if (s.time >= DAY_LENGTH) {
        s.time = 0;
        s.day += 1;
        s.stormToday = random.next() < RAIN_CHANCE;
        s.stormDone = false;
        s.rainTimer = 0;
        s.wolves = [];
        events |= EVENT_DAY;
        if (s.day > DAYS_TO_WIN) {
          s.score = s.day * 100 + s.gathered * 10 + s.built * 25;
          return events | EVENT_WIN;
        }
        s.message = `Day ${s.day} — dawn breaks. ${DAYS_TO_WIN - s.day + 1} to go.`;
        s.messageTimer = 2.5;
      }
      s.score = (s.day - 1) * 100 + Math.floor(s.elapsed) + s.gathered * 10 + s.built * 25;
      if (s.health <= 0) {
        s.health = 0;
        s.deathReason = s.hunger <= 0
          ? 'You starved in the rain.'
          : s.raining
            ? 'The cold rain took you.'
            : 'The wolves got you.';
        return events | EVENT_OVER;
      }
      return events;
    },
  };
  world.reset();
  return world;
}
