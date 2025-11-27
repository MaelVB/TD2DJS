import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  GameRoom,
  PlayerState,
  TowerState,
  UnitState,
  ClientGameState,
} from './interfaces';
import { GAME_CONFIG, MAP_LAYOUT, TileType } from './constants';

/**
 * Game Service
 * Manages the server-authoritative game state and game loop
 * Implements OnModuleDestroy to clean up intervals
 */
@Injectable()
export class GameService implements OnModuleDestroy {
  private readonly logger = new Logger(GameService.name);
  private room: GameRoom | null = null;
  private broadcastCallbacks: Array<
    (playerId: string, state: ClientGameState) => void
  > = [];
  private tickInterval: NodeJS.Timeout;
  private broadcastAccumulator = 0;

  constructor() {
    this.tickInterval = setInterval(
      () => this.tick(),
      1000 / GAME_CONFIG.TICK_RATE,
    );
    this.logger.log(
      `Game Service initialized with ${GAME_CONFIG.TICK_RATE} tick/s game loop`,
    );
  }

  /**
   * Clean up interval when module is destroyed
   */
  onModuleDestroy() {
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.logger.log('Game loop stopped');
    }
  }

  /**
   * Register a callback used by the gateway to broadcast to sockets
   * This allows the service to communicate with connected clients
   */
  onBroadcast(cb: (playerId: string, state: ClientGameState) => void): void {
    this.broadcastCallbacks.push(cb);
  }

  /**
   * Ensure a game room exists, creating one if necessary
   */
  private ensureRoom(): GameRoom {
    if (!this.room) {
      this.room = {
        id: 'room1',
        players: [],
        units: [],
        width: GAME_CONFIG.MAP_WIDTH,
        height: GAME_CONFIG.MAP_HEIGHT,
        map: {
          cols: GAME_CONFIG.GRID_COLS,
          rows: GAME_CONFIG.GRID_ROWS,
          tileSize: GAME_CONFIG.TILE_SIZE,
          layout: MAP_LAYOUT,
        },
        isRunning: false,
        lastUpdateTime: Date.now(),
      };
    }
    return this.room;
  }

  /**
   * Handle a player joining the game
   * Assigns players to top or bottom side
   * Starts the game when both players are ready
   */
  joinGame(
    socketId: string,
    nickname: string,
  ): { room: GameRoom; player: PlayerState } {
    const room = this.ensureRoom();
    if (room.players.length >= 2) {
      // Reset for simplicity if both players already played
      this.logger.log('Room full, resetting for new match');
      this.resetRoom();
    }

    const side: 'top' | 'bottom' = room.players.length === 0 ? 'bottom' : 'top';
    const color = side === 'bottom' ? '#3b82f6' : '#ef4444';
    const player: PlayerState = {
      id: socketId,
      nickname,
      baseHealth: GAME_CONFIG.STARTING_BASE_HEALTH,
      gold: GAME_CONFIG.STARTING_GOLD,
      incomePerSecond: GAME_CONFIG.INCOME_PER_SECOND,
      towers: [],
      color,
      side,
    };
    room.players.push(player);

    if (room.players.length === 2) {
      room.isRunning = true;
      room.lastUpdateTime = Date.now();
      this.logger.log('Match ready - starting game loop');
    }

    return { room, player };
  }

  /**
   * Handle a player leaving the game
   * Resets the room if no players remain
   */
  leave(socketId: string): void {
    if (!this.room) return;
    this.room.players = this.room.players.filter((p) => p.id !== socketId);
    if (this.room.players.length === 0) {
      this.resetRoom();
    }
  }

  /**
   * Place a tower on the map
   * Validates position and deducts gold if successful
   */
  placeTower(playerId: string, x: number, y: number): boolean {
    const room = this.ensureRoom();
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return false;
    const snapped = this.snapToCell(x, y, room);
    if (!snapped || !this.isOnPlayerSide(player, snapped.snappedY)) return false;
    if (!this.canBuildOn(snapped.cell, player)) return false;
    if (player.gold < GAME_CONFIG.TOWER_COST) return false;

    player.gold -= GAME_CONFIG.TOWER_COST;

    const tower: TowerState = {
      id: randomUUID(),
      ownerId: player.id,
      x: snapped.snappedX,
      y: snapped.snappedY,
      range: GAME_CONFIG.TOWER_INITIAL_RANGE,
      damage: GAME_CONFIG.TOWER_INITIAL_DAMAGE,
      fireRate: GAME_CONFIG.TOWER_INITIAL_FIRE_RATE,
      level: 1,
      cooldown: 0,
    };
    player.towers.push(tower);
    return true;
  }

  /**
   * Upgrade a tower
   * Increases damage, range, and fire rate
   * Cost increases with tower level
   */
  upgradeTower(playerId: string, towerId: string): boolean {
    const room = this.ensureRoom();
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return false;
    
    const tower = player.towers.find((t) => t.id === towerId);
    if (!tower) return false;
    
    const cost =
      GAME_CONFIG.BASE_UPGRADE_COST +
      tower.level * GAME_CONFIG.UPGRADE_COST_INCREMENT;
    if (player.gold < cost) return false;
    
    player.gold -= cost;
    tower.level += 1;
    tower.damage += GAME_CONFIG.TOWER_DAMAGE_INCREMENT;
    tower.range += GAME_CONFIG.TOWER_RANGE_INCREMENT;
    tower.fireRate += GAME_CONFIG.TOWER_FIRE_RATE_INCREMENT;
    return true;
  }

  /**
   * Buy and spawn a unit
   * Unit spawns near the center and moves toward enemy base
   */
  buyUnit(playerId: string): boolean {
    const room = this.ensureRoom();
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return false;
    if (player.gold < GAME_CONFIG.UNIT_COST) return false;
    
    player.gold -= GAME_CONFIG.UNIT_COST;

    const spawn = this.getSpawnPosition(player.side);
    const unit: UnitState = {
      id: randomUUID(),
      ownerId: player.id,
      x: spawn.x,
      y: spawn.y,
      speed: GAME_CONFIG.UNIT_SPEED,
      health: GAME_CONFIG.UNIT_HEALTH,
      maxHealth: GAME_CONFIG.UNIT_HEALTH,
      directionY: player.side === 'bottom' ? -1 : 1,
    };
    room.units.push(unit);
    return true;
  }

  /**
   * Main game loop tick
   * Updates all game entities and broadcasts state to clients
   */
  private tick(): void {
    const room = this.room;
    if (!room || room.players.length < 2 || !room.isRunning) return;

    const now = Date.now();
    const delta = Math.min(
      (now - room.lastUpdateTime) / 1000,
      GAME_CONFIG.MAX_DELTA_TIME,
    );
    room.lastUpdateTime = now;

    this.updateIncome(room.players, delta);
    this.updateUnits(room, delta);
    this.updateTowers(room, delta);
    this.checkGameOver(room);

    // Broadcast state at configured interval
    this.broadcastAccumulator += delta;
    if (this.broadcastAccumulator >= GAME_CONFIG.BROADCAST_INTERVAL) {
      this.broadcastAccumulator = 0;
      this.broadcastState();
    }
  }

  /**
   * Update passive gold income for all players
   */
  private updateIncome(players: PlayerState[], delta: number): void {
    players.forEach((p) => {
      p.gold += p.incomePerSecond * delta;
      p.gold = Math.min(GAME_CONFIG.MAX_GOLD, p.gold);
    });
  }

  /**
   * Update unit positions and check if they reached enemy base
   */
  private updateUnits(room: GameRoom, delta: number): void {
    const toRemove: Set<string> = new Set();
    
    room.units.forEach((unit) => {
      // Move unit toward enemy base
      unit.y += unit.speed * unit.directionY * delta;
      
      // Check if unit reached enemy base
      const targetBaseY =
        unit.directionY === -1
          ? GAME_CONFIG.BASE_ROWS * GAME_CONFIG.TILE_SIZE
          : room.height - GAME_CONFIG.BASE_ROWS * GAME_CONFIG.TILE_SIZE;
      const hasReachedBase =
        (unit.directionY === -1 && unit.y <= targetBaseY) ||
        (unit.directionY === 1 && unit.y >= targetBaseY);
      
      if (hasReachedBase) {
        const opponent = room.players.find((p) => p.id !== unit.ownerId);
        if (opponent) {
          opponent.baseHealth -= GAME_CONFIG.UNIT_BASE_DAMAGE;
        }
        toRemove.add(unit.id);
      }
    });
    
    // Remove units that reached the base
    room.units = room.units.filter((u) => !toRemove.has(u.id));
  }

  /**
   * Update tower cooldowns and attack enemy units in range
   */
  private updateTowers(room: GameRoom, delta: number): void {
    room.players.forEach((player) => {
      player.towers.forEach((tower) => {
        // Update cooldown
        tower.cooldown = Math.max(0, tower.cooldown - delta);
        if (tower.cooldown > 0) return;

        // Find enemy units on this player's side of the map
        const enemyUnits = room.units.filter(
          (u) =>
            u.ownerId !== player.id &&
            this.isOnPlayerSide(player, u.y),
        );

        // Attack the first unit in range
        const target = enemyUnits.find(
          (u) => this.distance(u.x, u.y, tower.x, tower.y) <= tower.range,
        );

        if (target) {
          target.health -= tower.damage;
          tower.cooldown = 1 / tower.fireRate;
        }
      });
    });
    
    // Remove dead units
    room.units = room.units.filter((u) => u.health > 0);
  }

  /**
   * Check if any player has lost (base HP <= 0)
   * Ends the game if a winner is found
   */
  private checkGameOver(room: GameRoom): void {
    const loser = room.players.find((p) => p.baseHealth <= 0);
    if (loser) {
      room.isRunning = false;
      this.broadcastCallbacks.forEach((cb) =>
        room.players.forEach((player) =>
          cb(player.id, {
            roomId: room.id,
            you: player,
            opponent: room.players.find((p) => p.id !== player.id)!,
            units: [],
            width: room.width,
            height: room.height,
            map: room.map,
            isRunning: false,
          }),
        ),
      );
    }
  }

  /**
   * Broadcast the current game state to all connected clients
   * Each player receives their own view with filtered opponent data
   */
  private broadcastState(): void {
    if (!this.room) return;
    const [p1, p2] = this.room.players;
    if (!p1 || !p2) return;

    // Create a snapshot for each player with their specific view
    const snapshot = (player: PlayerState): ClientGameState => ({
      roomId: this.room!.id,
      you: { ...player, towers: player.towers.map((t) => ({ ...t })) },
      opponent: { ...(player.id === p1.id ? p2 : p1), towers: [] },
      units: this.room!.units.map((u) => ({ ...u })),
      width: this.room!.width,
      height: this.room!.height,
      map: this.room!.map,
      isRunning: this.room!.isRunning,
    });

    // Send personalized state to each player
    [p1, p2].forEach((player) => {
      const state = snapshot(player);
      this.broadcastCallbacks.forEach((cb) => cb(player.id, state));
    });
  }

  /**
   * Reset the game room
   */
  private resetRoom(): void {
    this.room = null;
  }

  /**
   * Check if a coordinate is on the player's side of the map
   */
  private getNeutralBounds(): { topY: number; bottomY: number; midY: number } {
    const neutralStartRow =
      GAME_CONFIG.BASE_ROWS + GAME_CONFIG.PATH_ROWS_PER_SIDE;
    const neutralEndRow = neutralStartRow + GAME_CONFIG.NEUTRAL_ROWS;
    const topY = neutralStartRow * GAME_CONFIG.TILE_SIZE;
    const bottomY = neutralEndRow * GAME_CONFIG.TILE_SIZE;
    return { topY, bottomY, midY: (topY + bottomY) / 2 };
  }

  private corridorCenterX(): number {
    const start = Math.floor((GAME_CONFIG.GRID_COLS - GAME_CONFIG.PATH_WIDTH) / 2);
    const centerCol = start + (GAME_CONFIG.PATH_WIDTH - 1) / 2;
    return (centerCol + 0.5) * GAME_CONFIG.TILE_SIZE;
  }

  private getSpawnPosition(side: 'top' | 'bottom'): { x: number; y: number } {
    const { midY } = this.getNeutralBounds();
    const slightOffset = GAME_CONFIG.TILE_SIZE * 0.15;
    return {
      x: this.corridorCenterX(),
      y: midY + (side === 'bottom' ? slightOffset : -slightOffset),
    };
  }

  private snapToCell(
    x: number,
    y: number,
    room: GameRoom,
  ):
    | {
        snappedX: number;
        snappedY: number;
        cellX: number;
        cellY: number;
        cell: TileType | null;
      }
    | null {
    if (!room.map) return null;
    const clampedX = Math.min(Math.max(x, 0), room.width - 1);
    const clampedY = Math.min(Math.max(y, 0), room.height - 1);
    const cellX = Math.floor(clampedX / room.map.tileSize);
    const cellY = Math.floor(clampedY / room.map.tileSize);
    const snappedX = cellX * room.map.tileSize + room.map.tileSize / 2;
    const snappedY = cellY * room.map.tileSize + room.map.tileSize / 2;
    const cell = room.map.layout[cellY]?.[cellX] ?? null;
    return { snappedX, snappedY, cellX, cellY, cell };
  }

  private canBuildOn(cell: TileType | null, player: PlayerState): boolean {
    if (!cell) return false;
    // Keep the neutral spawn band free, allow building on path/grass/base on your side
    if (cell === 'spawn') return false;
    if (cell === 'base-top' && player.side !== 'top') return false;
    if (cell === 'base-bottom' && player.side !== 'bottom') return false;
    return true;
  }

  private isOnPlayerSide(player: PlayerState, y: number): boolean {
    const { midY } = this.getNeutralBounds();
    if (player.side === 'bottom') {
      return y >= midY;
    }
    return y <= midY;
  }

  /**
   * Calculate Euclidean distance between two points
   */
  private distance(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): number {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
