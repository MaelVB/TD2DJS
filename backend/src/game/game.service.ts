import { Injectable, Logger } from '@nestjs/common';
import { GameRoom, PlayerState, TowerState, UnitState, ClientGameState } from './types';
import { randomUUID } from 'crypto';

@Injectable()
export class GameService {
  private readonly logger = new Logger(GameService.name);
  private room: GameRoom | null = null;
  private broadcastCallbacks: Array<(playerId: string, state: ClientGameState) => void> = [];
  private tickInterval: NodeJS.Timer;
  private broadcastAccumulator = 0;

  constructor() {
    this.tickInterval = setInterval(() => this.tick(), 1000 / 30);
  }

  /** Register a callback used by the gateway to broadcast to sockets */
  onBroadcast(cb: (playerId: string, state: ClientGameState) => void) {
    this.broadcastCallbacks.push(cb);
  }

  private ensureRoom(): GameRoom {
    if (!this.room) {
      this.room = {
        id: 'room1',
        players: [],
        units: [],
        width: 800,
        height: 600,
        isRunning: false,
        lastUpdateTime: Date.now(),
      };
    }
    return this.room;
  }

  joinGame(socketId: string, nickname: string): { room: GameRoom; player: PlayerState } {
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
      baseHealth: 30,
      gold: 100,
      incomePerSecond: 5,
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

  leave(socketId: string) {
    if (!this.room) return;
    this.room.players = this.room.players.filter((p) => p.id !== socketId);
    if (this.room.players.length === 0) {
      this.resetRoom();
    }
  }

  placeTower(playerId: string, x: number, y: number): boolean {
    const room = this.ensureRoom();
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return false;
    if (!this.isOnPlayerSide(player, y, room.height)) return false;
    const cost = 40;
    if (player.gold < cost) return false;
    player.gold -= cost;

    const tower: TowerState = {
      id: randomUUID(),
      ownerId: player.id,
      x,
      y,
      range: 120,
      damage: 6,
      fireRate: 1.2,
      level: 1,
      cooldown: 0,
    };
    player.towers.push(tower);
    return true;
  }

  upgradeTower(playerId: string, towerId: string): boolean {
    const room = this.ensureRoom();
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return false;
    const tower = player.towers.find((t) => t.id === towerId);
    if (!tower) return false;
    const cost = 50 + tower.level * 30;
    if (player.gold < cost) return false;
    player.gold -= cost;
    tower.level += 1;
    tower.damage += 4;
    tower.range += 10;
    tower.fireRate += 0.2;
    return true;
  }

  buyUnit(playerId: string): boolean {
    const room = this.ensureRoom();
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return false;
    const cost = 30;
    if (player.gold < cost) return false;
    player.gold -= cost;

    const spawnY = room.height / 2 + (player.side === 'bottom' ? 20 : -20);
    const unit: UnitState = {
      id: randomUUID(),
      ownerId: player.id,
      x: room.width / 2,
      y: spawnY,
      speed: 60,
      health: 40,
      maxHealth: 40,
      directionY: player.side === 'bottom' ? -1 : 1,
    };
    room.units.push(unit);
    return true;
  }

  private tick() {
    const room = this.room;
    if (!room || room.players.length < 2 || !room.isRunning) return;

    const now = Date.now();
    const delta = Math.min((now - room.lastUpdateTime) / 1000, 0.1);
    room.lastUpdateTime = now;

    this.updateIncome(room.players, delta);
    this.updateUnits(room, delta);
    this.updateTowers(room, delta);
    this.checkGameOver(room);

    this.broadcastAccumulator += delta;
    if (this.broadcastAccumulator >= 0.1) {
      this.broadcastAccumulator = 0;
      this.broadcastState();
    }
  }

  private updateIncome(players: PlayerState[], delta: number) {
    players.forEach((p) => {
      p.gold += p.incomePerSecond * delta;
      p.gold = Math.min(999, p.gold);
    });
  }

  private updateUnits(room: GameRoom, delta: number) {
    const toRemove: Set<string> = new Set();
    room.units.forEach((unit) => {
      unit.y += unit.speed * unit.directionY * delta;
      const targetBaseY = unit.directionY === -1 ? 40 : room.height - 40;
      if ((unit.directionY === -1 && unit.y <= targetBaseY) || (unit.directionY === 1 && unit.y >= targetBaseY)) {
        const opponent = room.players.find((p) => p.id !== unit.ownerId);
        if (opponent) {
          opponent.baseHealth -= 2;
        }
        toRemove.add(unit.id);
      }
    });
    room.units = room.units.filter((u) => !toRemove.has(u.id));
  }

  private updateTowers(room: GameRoom, delta: number) {
    room.players.forEach((player) => {
      player.towers.forEach((tower) => {
        tower.cooldown = Math.max(0, tower.cooldown - delta);
        if (tower.cooldown > 0) return;
        const enemyUnits = room.units.filter((u) => u.ownerId !== player.id && this.isOnPlayerSide(player, u.y, room.height));
        const target = enemyUnits.find((u) => this.distance(u.x, u.y, tower.x, tower.y) <= tower.range);
        if (target) {
          target.health -= tower.damage;
          tower.cooldown = 1 / tower.fireRate;
        }
      });
    });
    room.units = room.units.filter((u) => u.health > 0);
  }

  private checkGameOver(room: GameRoom) {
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
            isRunning: false,
          }),
        ),
      );
    }
  }

  private broadcastState() {
    if (!this.room) return;
    const [p1, p2] = this.room.players;
    if (!p1 || !p2) return;
    const snapshot = (player: PlayerState): ClientGameState => ({
      roomId: this.room!.id,
      you: { ...player, towers: player.towers.map((t) => ({ ...t })) },
      opponent: { ...(player.id === p1.id ? p2 : p1), towers: [] },
      units: this.room!.units.map((u) => ({ ...u })),
      width: this.room!.width,
      height: this.room!.height,
      isRunning: this.room!.isRunning,
    });
    [p1, p2].forEach((player) => {
      const state = snapshot(player);
      this.broadcastCallbacks.forEach((cb) => cb(player.id, state));
    });
  }

  private resetRoom() {
    this.room = null;
  }

  private isOnPlayerSide(player: PlayerState, y: number, height: number) {
    if (player.side === 'bottom') {
      return y >= height / 2 + 10;
    }
    return y <= height / 2 - 10;
  }

  private distance(x1: number, y1: number, x2: number, y2: number) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
