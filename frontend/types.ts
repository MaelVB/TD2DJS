export interface TowerState {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  range: number;
  damage: number;
  fireRate: number;
  level: number;
  cooldown: number;
}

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

export interface UnitState {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  speed: number;
  health: number;
  maxHealth: number;
  directionY: number;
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
