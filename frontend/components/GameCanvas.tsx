import React, { useEffect, useRef } from 'react';
import { ClientGameState, TowerState, UnitState } from '../types';

type Props = {
  state: ClientGameState | null;
  onPlaceTower: (x: number, y: number) => void;
};

// Simple canvas renderer for the mirrored map
export const GameCanvas: React.FC<Props> = ({ state, onPlaceTower }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      if (!state) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Background halves
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height / 2);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, canvas.height / 2, canvas.width, canvas.height / 2);

      // Middle line
      ctx.strokeStyle = '#64748b';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      drawBase(ctx, state.you, canvas.height);
      drawBase(ctx, state.opponent, canvas.height);

      // Towers
      state.you.towers.forEach((tower) => drawTower(ctx, tower, state.you.color));
      state.opponent.towers?.forEach((tower) => drawTower(ctx, tower, state.opponent.color));

      // Units
      state.units.forEach((unit) => {
        const isFriendly = unit.ownerId === state.you.id;
        drawUnit(ctx, unit, isFriendly ? state.you.color : state.opponent.color);
      });
    };

    draw();
  }, [state]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!state || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    // Only allow placing on player's half
    const isValid = state.you.side === 'bottom' ? y > state.height / 2 : y < state.height / 2;
    if (isValid) {
      onPlaceTower(x, y);
    }
  };

  return <canvas ref={canvasRef} width={state?.width || 800} height={state?.height || 600} onClick={handleClick} />;
};

function drawBase(ctx: CanvasRenderingContext2D, player: ClientGameState['you'], canvasHeight: number) {
  const baseWidth = 100;
  const baseHeight = 30;
  const x = 350;
  const y = player.side === 'bottom' ? canvasHeight - baseHeight - 5 : 5;
  ctx.fillStyle = player.color;
  ctx.fillRect(x, y, baseWidth, baseHeight);
  ctx.fillStyle = '#0f172a';
  ctx.fillText(`${player.nickname} HP: ${Math.max(0, Math.floor(player.baseHealth))}`, x + 4, y + baseHeight / 2);
}

function drawTower(ctx: CanvasRenderingContext2D, tower: TowerState, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(tower.x, tower.y, 10 + tower.level, 0, Math.PI * 2);
  ctx.fill();
}

function drawUnit(ctx: CanvasRenderingContext2D, unit: UnitState, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(unit.x, unit.y, 8, 0, Math.PI * 2);
  ctx.fill();
  // HP bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(unit.x - 10, unit.y - 14, 20, 4);
  ctx.fillStyle = '#10b981';
  ctx.fillRect(unit.x - 10, unit.y - 14, (unit.health / unit.maxHealth) * 20, 4);
}
