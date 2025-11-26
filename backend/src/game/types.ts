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

export interface UnitState {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  speed: number;
  health: number;
  maxHealth: number;
  directionY: number; // +1 for down, -1 for up
}

export interface GameRoom {
  id: string;
  players: PlayerState[];
  units: UnitState[];
  width: number;
  height: number;
  isRunning: boolean;
  lastUpdateTime: number;
}

export interface ClientGameState {
  roomId: string;
  you: PlayerState;
  opponent: PlayerState;
  units: UnitState[];
  width: number;
  height: number;
  isRunning: boolean;
}
