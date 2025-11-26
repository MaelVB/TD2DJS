/**
 * Game configuration constants
 */
export const GAME_CONFIG = {
  // Map dimensions
  MAP_WIDTH: 800,
  MAP_HEIGHT: 600,

  // Player starting values
  STARTING_BASE_HEALTH: 30,
  STARTING_GOLD: 100,
  INCOME_PER_SECOND: 5,
  MAX_GOLD: 999,

  // Costs
  TOWER_COST: 40,
  UNIT_COST: 30,
  BASE_UPGRADE_COST: 50,
  UPGRADE_COST_INCREMENT: 30,

  // Tower stats
  TOWER_INITIAL_RANGE: 120,
  TOWER_INITIAL_DAMAGE: 6,
  TOWER_INITIAL_FIRE_RATE: 1.2,
  TOWER_RANGE_INCREMENT: 10,
  TOWER_DAMAGE_INCREMENT: 4,
  TOWER_FIRE_RATE_INCREMENT: 0.2,

  // Unit stats
  UNIT_SPEED: 60,
  UNIT_HEALTH: 40,
  UNIT_BASE_DAMAGE: 2,

  // Game loop
  TICK_RATE: 30, // ticks per second
  BROADCAST_INTERVAL: 0.1, // seconds
  MAX_DELTA_TIME: 0.1, // seconds
} as const;
