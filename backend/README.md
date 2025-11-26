# Tower Defense Backend

NestJS backend server for the 1v1 mirrored Tower Defense game.

## Architecture

```
backend/
├── src/
│   ├── game/
│   │   ├── constants/         # Game configuration constants
│   │   ├── dto/               # Data Transfer Objects
│   │   ├── interfaces/        # TypeScript interfaces
│   │   ├── game.gateway.ts    # WebSocket gateway
│   │   ├── game.service.ts    # Game logic and state
│   │   └── game.module.ts     # Game module
│   ├── app.module.ts          # Root module
│   └── main.ts                # Application entry point
└── package.json
```

## Features

- **Server-authoritative game state**: All game logic runs on the server
- **Real-time communication**: Socket.IO WebSocket connections
- **30 tick/s game loop**: Smooth gameplay updates
- **Modular architecture**: Following NestJS best practices

## Installation

```bash
npm install
```

## Running the server

```bash
npm start
```

The server will start on `http://localhost:3001`

## WebSocket Events

### Client → Server

- `joinGame` - Join a game room with a nickname
- `placeTower` - Place a tower at (x, y) coordinates
- `upgradeTower` - Upgrade a specific tower
- `buyUnit` - Purchase and spawn a unit

### Server → Client

- `matchReady` - Game starts when both players join
- `gameState` - Regular game state updates (10 times/second)
- `actionResult` - Result of player actions (success/failure)

## Game Configuration

Game constants can be found in `src/game/constants/game.constants.ts`:

- Map dimensions
- Starting values
- Costs
- Tower/Unit stats
- Game loop timing
