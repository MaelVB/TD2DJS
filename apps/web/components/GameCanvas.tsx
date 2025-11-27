import React, { useEffect, useRef, useState } from 'react';
import type PhaserType from 'phaser';
import { ClientGameState, MapState, TileType, TowerState, UnitState } from '../types';

type Props = {
  state: ClientGameState | null;
  onPlaceTower: (x: number, y: number) => void;
};

// Phaser-powered renderer with a vertically scrollable 7x25 grid
export const GameCanvas: React.FC<Props> = ({ state, onPlaceTower }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<PhaserType.Game | null>(null);
  const latestStateRef = useRef<ClientGameState | null>(state);
  const [phaser, setPhaser] = useState<typeof PhaserType | null>(null);

  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!phaser && typeof window !== 'undefined') {
      import('phaser').then((mod) =>
        setPhaser(() => (mod as unknown as { default?: typeof PhaserType }).default ?? (mod as unknown as typeof PhaserType)),
      );
    }
  }, [phaser]);

  useEffect(() => {
    if (!phaser || gameRef.current || !containerRef.current || !state) return;
    const SceneClass = createMapScene(phaser, () => latestStateRef.current, onPlaceTower);
    const viewportHeight = Math.min(720, state.height);

    gameRef.current = new phaser.Game({
      type: phaser.AUTO,
      width: state.width,
      height: viewportHeight,
      parent: containerRef.current,
      backgroundColor: '#0b1220',
      scene: SceneClass,
      scale: { mode: phaser.Scale.NONE },
    });

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, [phaser, state, onPlaceTower]);

  if (!state) {
    return (
      <div
        style={{
          width: 360,
          height: 400,
          background: '#0f172a',
          borderRadius: 8,
          display: 'grid',
          placeItems: 'center',
          color: '#94a3b8',
        }}
      >
        Waiting for match...
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        width: state.width,
        height: '100%',
        borderRadius: 8,
        overflow: 'hidden',
        boxShadow: '0 0 0 1px #1f2937',
      }}
    />
  );
};

function createMapScene(
  phaser: typeof PhaserType,
  stateProvider: () => ClientGameState | null,
  onPlaceTower: (x: number, y: number) => void,
) {
  return class MapScene extends phaser.Scene {
    private mapLayer!: PhaserType.GameObjects.Graphics;
    private entityLayer!: PhaserType.GameObjects.Graphics;
    private mapDrawn = false;
    private cameraReady = false;

    constructor() {
      super('td-map');
    }

    create() {
      this.mapLayer = this.add.graphics();
      this.entityLayer = this.add.graphics();
      this.bindInputs();

      const currentState = stateProvider();
      if (currentState) {
        this.configureCamera(currentState);
        this.drawMap(currentState);
      }
    }

    update() {
      const currentState = stateProvider();
      if (!currentState) return;
      if (!this.mapDrawn) {
        this.configureCamera(currentState);
        this.drawMap(currentState);
      }
      this.drawEntities(currentState);
    }

    private bindInputs() {
      this.input.on('pointerdown', (pointer: PhaserType.Input.Pointer, _currentlyOver: any[], event?: WheelEvent) => {
        const currentState = stateProvider();
        if (!currentState) return;
        const worldX = pointer.worldX;
        const worldY = pointer.worldY;
        if (this.isOnPlayerSide(worldY, currentState)) {
          onPlaceTower(worldX, worldY);
        }
        event?.preventDefault();
      });

      this.input.on('wheel', (_pointer: any, _objects: any, _dx: number, dy: number, _dz: number, event?: WheelEvent) => {
        const currentState = stateProvider();
        if (!currentState) return;
        const cam = this.cameras.main;
        const maxScroll = Math.max(0, currentState.height - cam.height);
        const nextY = phaser.Math.Clamp(cam.scrollY + dy * 0.5, 0, maxScroll);
        cam.setScroll(cam.scrollX, nextY);
        event?.preventDefault();
      });
    }

    private configureCamera(state: ClientGameState) {
      const cam = this.cameras.main;
      cam.setBounds(0, 0, state.width, state.height);
      const defaultFocus =
        state.you.side === 'bottom' ? state.height - cam.height / 2 : cam.height / 2;
      const clampedY = phaser.Math.Clamp(defaultFocus, cam.height / 2, state.height - cam.height / 2);
      cam.centerOn(state.width / 2, clampedY);
      this.cameraReady = true;
    }

    private drawMap(state: ClientGameState) {
      this.mapLayer.clear();
      state.map.layout.forEach((row, y) => {
        row.forEach((cell, x) => {
          this.mapLayer.fillStyle(tileColor(cell), 1);
          this.mapLayer.fillRect(
            x * state.map.tileSize,
            y * state.map.tileSize,
            state.map.tileSize - 1,
            state.map.tileSize - 1,
          );
        });
      });
      this.mapDrawn = true;
    }

    private drawEntities(state: ClientGameState) {
      this.entityLayer.clear();
      const friendlyColor = phaser.Display.Color.HexStringToColor(state.you.color).color;
      const enemyColor = phaser.Display.Color.HexStringToColor(state.opponent.color).color;

      state.you.towers.forEach((tower) => this.drawTower(tower, friendlyColor));
      state.opponent.towers?.forEach((tower) => this.drawTower(tower, enemyColor));

      state.units.forEach((unit) => {
        const ownerColor = unit.ownerId === state.you.id ? friendlyColor : enemyColor;
        this.drawUnit(unit, ownerColor);
      });

      if (!this.cameraReady) {
        this.configureCamera(state);
      }
    }

    private drawTower(tower: TowerState, color: number) {
      this.entityLayer.fillStyle(color, 1);
      this.entityLayer.fillCircle(tower.x, tower.y, 10 + tower.level);
    }

    private drawUnit(unit: UnitState, color: number) {
      this.entityLayer.fillStyle(color, 1);
      this.entityLayer.fillCircle(unit.x, unit.y, 8);

      this.entityLayer.fillStyle(0x0b1220, 1);
      this.entityLayer.fillRect(unit.x - 10, unit.y - 14, 20, 4);
      this.entityLayer.fillStyle(0x10b981, 1);
      this.entityLayer.fillRect(
        unit.x - 10,
        unit.y - 14,
        Math.max(0, (unit.health / unit.maxHealth) * 20),
        4,
      );
    }

    private isOnPlayerSide(y: number, state: ClientGameState) {
      const { midY } = getNeutralBoundsFromMap(state.map);
      return state.you.side === 'bottom' ? y >= midY : y <= midY;
    }
  };
}

const TILE_COLORS: Record<TileType, number> = {
  grass: 0x0f1f17,
  path: 0x8b6f4d,
  spawn: 0x3b5f4d,
  'base-top': 0x4b1f2a,
  'base-bottom': 0x1f2f4b,
};

function tileColor(cell: TileType): number {
  return TILE_COLORS[cell] ?? 0x0f172a;
}

function getNeutralBoundsFromMap(map: MapState): { midY: number } {
  const spawnRows = map.layout
    .map((row, idx) => (row.includes('spawn') ? idx : -1))
    .filter((idx) => idx >= 0);
  if (spawnRows.length === 0) {
    const midY = (map.rows * map.tileSize) / 2;
    return { midY };
  }
  const first = Math.min(...spawnRows);
  const last = Math.max(...spawnRows);
  const topY = first * map.tileSize;
  const bottomY = (last + 1) * map.tileSize;
  return { midY: (topY + bottomY) / 2 };
}
