// Tunables for Lantern Night: one rainy Seoul night, three days to survive.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'lantern-night-best-days';
export const DAYS_TO_WIN = 3;
export const DAY_LENGTH = 75; // seconds per day: 45 s daylight, 30 s night
export const NIGHT_START = 45;
export const PLAYER = {
  radius: 16,
  speed: 210,
  maxHealth: 100,
  maxHunger: 100,
};
export const HUNGER_DRAIN = 100 / 165; // hunger empties in ~165 s without food
export const HUNGER_DAMAGE = 4; // health lost per second while starving
export const FIRE_HEAL = 3; // health per second standing by a campfire
export const COLD_DAMAGE = 2; // health per second in rain away from fire
export const WOLF_BITE = 12;
export const WOLF_SPEED = 150;
export const FIRE_RADIUS = 130; // wolves will not enter this circle
export const FIRE_COST = { wood: 3, stone: 2 };
export const BERRY_FOOD = 15;
export const MEAL_FOOD = 45;
export const GATHER_RANGE = 46;
export const TREE_WOOD = 3;
export const BUSH_BERRIES = 2;
export const ROCK_STONE = 2;
export const RAIN_CHANCE = 0.35; // each day rolls one storm
