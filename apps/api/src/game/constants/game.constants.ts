/**
 * Game configuration constants
 */
export const GAME_CONFIG = {
  // Map dimensions & grid
  GRID_COLS: 7,
  GRID_ROWS: 25,
  TILE_SIZE: 48,
  MAP_WIDTH: 7 * 48,
  MAP_HEIGHT: 25 * 48,
  PATH_WIDTH: 3,
  PATH_ROWS_PER_SIDE: 7,
  NEUTRAL_ROWS: 5,
  BASE_ROWS: 3,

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

export type TileType =
  | 'grass'
  | 'path'
  | 'spawn'
  | 'base-top'
  | 'base-bottom';

/**
 * Fixed 7x25 map layout:
 * - 3 rows of enemy base (top)
 * - 7 rows of path wrapped in grass (top side)
 * - 5 neutral rows used as the shared spawn band
 * - 7 rows of path wrapped in grass (bottom side)
 * - 3 rows of current player base (bottom)
 */
export const MAP_LAYOUT: TileType[][] = (() => {
  const makeRow = (cell: TileType): TileType[] =>
    Array(GAME_CONFIG.GRID_COLS).fill(cell);

  const makeCorridor = (cell: TileType): TileType[] => {
    const row = makeRow('grass');
    const start = Math.floor((GAME_CONFIG.GRID_COLS - GAME_CONFIG.PATH_WIDTH) / 2);
    for (let i = 0; i < GAME_CONFIG.PATH_WIDTH; i += 1) {
      row[start + i] = cell;
    }
    return row;
  };

  const rows: TileType[][] = [];

  // Enemy base (top)
  for (let i = 0; i < GAME_CONFIG.BASE_ROWS; i += 1) {
    rows.push(makeRow('base-top'));
  }

  // Enemy approach corridor
  for (let i = 0; i < GAME_CONFIG.PATH_ROWS_PER_SIDE; i += 1) {
    rows.push(makeCorridor('path'));
  }

  // Neutral spawn band
  for (let i = 0; i < GAME_CONFIG.NEUTRAL_ROWS; i += 1) {
    rows.push(makeCorridor('spawn'));
  }

  // Friendly approach corridor
  for (let i = 0; i < GAME_CONFIG.PATH_ROWS_PER_SIDE; i += 1) {
    rows.push(makeCorridor('path'));
  }

  // Friendly base (bottom)
  for (let i = 0; i < GAME_CONFIG.BASE_ROWS; i += 1) {
    rows.push(makeRow('base-bottom'));
  }

  return rows;
})();
