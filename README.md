# TD2DJS - 1v1 Tower Defense Game

A real-time multiplayer 1v1 Tower Defense game with a mirrored map built with NestJS, Socket.IO, Next.js, and HTML5 Canvas.

## 🎮 Game Overview

Two players compete in a mirrored arena where they must:
- **Build towers** to defend their base
- **Send units** to attack the opponent's base
- **Upgrade towers** to increase their power
- **Manage gold** through passive income and strategic spending

The first player to destroy the enemy base wins!

## 🏗️ Architecture

### Backend (`/backend`)
- **Framework**: NestJS with TypeScript
- **Real-time**: Socket.IO WebSocket server
- **Game Loop**: Server-authoritative at 30 ticks/second
- **Architecture**: Modular structure with DTOs, interfaces, constants

### Frontend (`/frontend`)
- **Framework**: Next.js 13 with TypeScript
- **Rendering**: HTML5 Canvas (no game engine)
- **State Management**: React hooks
- **Real-time**: Socket.IO client

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd TD2DJS
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Install frontend dependencies**
```bash
cd ../frontend
npm install
```

### Running the Application

1. **Start the backend server** (from `backend/` directory)
```bash
npm start
```
Server will run on `http://localhost:3001`

2. **Start the frontend** (from `frontend/` directory)
```bash
npm run dev
```
Frontend will run on `http://localhost:3000`

3. **Play the game**
   - Open two browser tabs at `http://localhost:3000`
   - Both players will automatically join the same game room
   - The game starts when both players are connected

## 🎯 How to Play

### Controls
- **Place Tower**: Click on your half of the map (costs 40 gold)
- **Buy Unit**: Click the "Buy basic unit" button (costs 30 gold)
- **Upgrade Tower**: Click "Upgrade first tower" button (cost increases with level)

### Strategy
- **Bottom player** (blue): Your half is the bottom of the map
- **Top player** (red): Your half is the top of the map
- Units spawn in the center and move toward the enemy base
- Towers can only attack enemy units on your side of the map
- You gain passive gold income over time

### Game Rules
- Starting base HP: 30
- Starting gold: 100
- Passive income: 5 gold/second
- Unit damage to base: 2 HP
- Game ends when a base reaches 0 HP

## 📁 Project Structure

```
TD2DJS/
├── backend/
│   ├── src/
│   │   ├── game/
│   │   │   ├── constants/      # Game configuration
│   │   │   ├── dto/            # Data Transfer Objects
│   │   │   ├── interfaces/     # TypeScript interfaces
│   │   │   ├── game.gateway.ts # WebSocket gateway
│   │   │   ├── game.service.ts # Game logic
│   │   │   └── game.module.ts  # NestJS module
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── components/
│   │   └── GameCanvas.tsx      # Canvas rendering
│   ├── hooks/
│   │   └── useGameClient.ts    # Socket.IO hook
│   ├── pages/
│   │   └── index.tsx           # Main game page
│   ├── types.ts
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

## 🔧 Technical Details

### WebSocket Events

**Client → Server**
- `joinGame`: Join the game room
- `placeTower`: Place a tower at (x, y)
- `upgradeTower`: Upgrade a specific tower
- `buyUnit`: Purchase and spawn a unit

**Server → Client**
- `matchReady`: Sent when both players join
- `gameState`: Game state updates (10 times/second)
- `actionResult`: Result of player actions

### Game Configuration

All game constants can be modified in `backend/src/game/constants/game.constants.ts`:
- Map dimensions
- Starting values
- Costs
- Tower/Unit stats
- Game loop timing

## 🛠️ Development

### Backend Scripts
```bash
npm start       # Start with ts-node
npm run build   # Compile TypeScript
npm run start:prod # Run compiled version
```

### Frontend Scripts
```bash
npm run dev     # Development server
npm run build   # Production build
npm start       # Start production server
```

## 📝 License

MIT
A Tower Defense Game
