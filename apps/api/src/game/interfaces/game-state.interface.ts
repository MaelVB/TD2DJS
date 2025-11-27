/**
 * Player state interface
 * Represents all the data associated with a player in the game
 */
import { TileType } from '../constants';

export interface PlayerState {
  id: string;
  nickname: string;
  baseHealth: number;
  gold: number;
  incomePerSecond: number;
  towers: TowerState[];
  color: string;
  side: 'top' | 'bottom';
}

/**
 * Tower state interface
 * Represents a defensive tower owned by a player
 */
export interface TowerState {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  range: number;
  damage: number;
  fireRate: number; // shots per second
  level: number;
  cooldown: number; // seconds until next shot
}

/**
 * Unit state interface
 * Represents an attacking unit moving toward the enemy base
 */
export interface UnitState {
  id: string;
  ownerId: string; // which player sent this unit
  x: number;
  y: number;
  speed: number;
  health: number;
  maxHealth: number;
  directionY: number; // +1 for down, -1 for up
}

/**
 * Game room interface
 * Contains the full server-authoritative game state
 */
export interface GameRoom {
  id: string;
  players: PlayerState[];
  units: UnitState[];
  width: number;
  height: number;
  map: MapState;
  isRunning: boolean;
  lastUpdateTime: number;
}

/**
 * Client game state interface
 * The filtered view of the game state sent to each client
 */
export interface MapState {
  cols: number;
  rows: number;
  tileSize: number;
  layout: TileType[][];
}

export interface ClientGameState {
  roomId: string;
  you: PlayerState;
  opponent: PlayerState;
  units: UnitState[];
  width: number;
  height: number;
  map: MapState;
  isRunning: boolean;
}
