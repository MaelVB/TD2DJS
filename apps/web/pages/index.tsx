import Head from 'next/head';
import { useState } from 'react';
import { GameCanvas } from '../components/GameCanvas';
import { useGameClient } from '../hooks/useGameClient';
import { ClientGameState } from '../types';

function randomNickname() {
  return `Player-${Math.floor(Math.random() * 9999)}`;
}

export default function Home() {
  const [nickname] = useState(randomNickname());
  const { state, actionResult, buyUnit, placeTower, upgradeTower, connected } = useGameClient(nickname);

  return (
    <div
      style={{
        fontFamily: 'sans-serif',
        color: '#e2e8f0',
        background: '#0b1220',
        minHeight: '100vh',
        height: '100vh',
        overflow: 'hidden',
      }}
    >
      <Head>
        <title>1v1 Tower Defense</title>
        <style>{`
          html, body, #__next { height: 100%; margin: 0; overflow: hidden; }
        `}</style>
      </Head>
      <main
        style={{
          maxWidth: 960,
          margin: '0 auto',
          padding: 16,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          overflow: 'hidden',
        }}
      >
        <h1>Mirrored 1v1 Tower Defense</h1>
        <p style={{ color: '#94a3b8' }}>
          Connect two browser tabs to play. Click on your half of the field to place towers, buy units with the button, and
          defend your base!
        </p>
        <p style={{ color: '#cbd5e1', fontSize: 14 }}>
          Molette/souris pour défiler verticalement la carte 7x25 et viser votre côté.
        </p>
        <StatusBar state={state} connected={connected} />
        <div
          style={{
            display: 'flex',
            gap: 16,
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
            alignItems: 'stretch',
          }}
        >
          <GameCanvas state={state} onPlaceTower={placeTower} />
          <Sidebar state={state} buyUnit={buyUnit} upgradeTower={upgradeTower} />
        </div>
        {actionResult && <p>Last action: {actionResult.action} {actionResult.success ? 'succeeded' : 'failed'}</p>}
      </main>
    </div>
  );
}

type SidebarProps = { state: ClientGameState | null; buyUnit: () => void; upgradeTower: (towerId: string) => void };
function Sidebar({ state, buyUnit, upgradeTower }: SidebarProps) {
  if (!state)
    return (
      <div style={{ width: 220 }}>
        <p>Waiting for match...</p>
      </div>
    );

  return (
    <div style={{ width: 220, background: '#111827', padding: 12, borderRadius: 8, height: 600 }}>
      <h3>HUD</h3>
      <p>You: {state.you.nickname}</p>
      <p>Gold: {Math.floor(state.you.gold)}</p>
      <p>Income: {state.you.incomePerSecond}/s</p>
      <p>Your HP: {Math.floor(state.you.baseHealth)}</p>
      <p>Opponent HP: {Math.floor(state.opponent.baseHealth)}</p>
      <button onClick={buyUnit} style={{ padding: '8px 12px', marginTop: 8 }}>
        Buy basic unit (30g)
      </button>
      {state.you.towers.length > 0 && (
        <button
          onClick={() => upgradeTower(state.you.towers[0].id)}
          style={{ padding: '8px 12px', marginTop: 8, display: 'block' }}
        >
          Upgrade first tower
        </button>
      )}
      <p style={{ fontSize: 12, color: '#94a3b8' }}>Click your half of the canvas to place towers (40g each).</p>
    </div>
  );
}

type StatusProps = { state: ClientGameState | null; connected: boolean };
function StatusBar({ state, connected }: StatusProps) {
  const message = !connected
    ? 'Connecting to server...'
    : !state
    ? 'Waiting for players...'
    : state.isRunning
    ? 'Game in progress'
    : 'Match over! Reload to play again.';
  return (
    <div style={{ marginBottom: 12, padding: 12, background: '#111827', borderRadius: 8 }}>
      <strong>Status:</strong> {message}
    </div>
  );
}
