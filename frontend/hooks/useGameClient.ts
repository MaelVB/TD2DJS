import { useEffect, useMemo, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { ClientGameState } from '../types';

const WS_URL = 'http://localhost:3001';

type ActionResult = { action: string; success: boolean };

type UseGameClient = {
  state: ClientGameState | null;
  actionResult: ActionResult | null;
  buyUnit: () => void;
  placeTower: (x: number, y: number) => void;
  upgradeTower: (towerId: string) => void;
  connected: boolean;
};

export function useGameClient(nickname: string): UseGameClient {
  const socket: Socket | null = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return io(WS_URL, { transports: ['websocket'] });
  }, []);

  const [state, setState] = useState<ClientGameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [actionResult, setActionResult] = useState<ActionResult | null>(null);

  useEffect(() => {
    if (!socket) return;
    socket.on('connect', () => {
      setConnected(true);
      socket.emit('joinGame', { nickname });
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('gameState', (payload: ClientGameState) => setState(payload));
    socket.on('actionResult', (result: ActionResult) => setActionResult(result));
    return () => {
      socket.disconnect();
    };
  }, [socket, nickname]);

  const buyUnit = () => socket?.emit('buyUnit');
  const placeTower = (x: number, y: number) => socket?.emit('placeTower', { x, y });
  const upgradeTower = (towerId: string) => socket?.emit('upgradeTower', { towerId });

  return { state, actionResult, buyUnit, placeTower, upgradeTower, connected };
}
