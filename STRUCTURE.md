# Project Structure

## Complete File Tree

```
TD2DJS/
│
├── backend/                          # NestJS Backend Server
│   ├── src/
│   │   ├── game/                    # Game Module
│   │   │   ├── constants/           # Game Configuration
│   │   │   │   ├── game.constants.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── dto/                 # Data Transfer Objects
│   │   │   │   ├── join-game.dto.ts
│   │   │   │   ├── place-tower.dto.ts
│   │   │   │   ├── upgrade-tower.dto.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── interfaces/          # TypeScript Interfaces
│   │   │   │   ├── game-state.interface.ts
│   │   │   │   └── index.ts
│   │   │   │
│   │   │   ├── game.gateway.ts      # WebSocket Gateway
│   │   │   ├── game.service.ts      # Game Logic & State
│   │   │   └── game.module.ts       # NestJS Module
│   │   │
│   │   ├── app.module.ts            # Root Module
│   │   └── main.ts                  # Entry Point
│   │
│   ├── node_modules/
│   ├── package.json
│   ├── tsconfig.json
│   └── README.md
│
├── frontend/                         # Next.js Frontend
│   ├── components/
│   │   └── GameCanvas.tsx           # Canvas Rendering Component
│   │
│   ├── hooks/
│   │   └── useGameClient.ts         # Socket.IO Connection Hook
│   │
│   ├── pages/
│   │   └── index.tsx                # Main Game Page
│   │
│   ├── node_modules/
│   ├── types.ts                     # Shared Type Definitions
│   ├── package.json
│   ├── tsconfig.json
│   └── next-env.d.ts
│
├── .gitignore                       # Git Ignore Rules
├── README.md                        # Project Documentation
├── REFACTORING.md                   # Refactoring Details
└── STRUCTURE.md                     # This File

```

## Module Overview

### Backend Architecture

#### 1. **Game Module** (`src/game/`)
The core game module following NestJS modular architecture.

##### Constants (`constants/`)
- `game.constants.ts`: Centralized game configuration
  - Map dimensions (800x600)
  - Starting values (HP, gold, income)
  - Costs (tower: 40g, unit: 30g)
  - Tower/Unit stats
  - Game loop timing (30 ticks/s)

##### DTOs (`dto/`)
Data Transfer Objects for type-safe WebSocket message validation:
- `join-game.dto.ts`: Player nickname
- `place-tower.dto.ts`: Tower coordinates (x, y)
- `upgrade-tower.dto.ts`: Tower ID
- `index.ts`: Barrel exports

##### Interfaces (`interfaces/`)
TypeScript interfaces for game state:
- `game-state.interface.ts`:
  - `PlayerState`: Player data (HP, gold, towers)
  - `TowerState`: Tower properties
  - `UnitState`: Unit properties
  - `GameRoom`: Full game state
  - `ClientGameState`: Client view
- `index.ts`: Barrel exports

##### Core Files
- `game.gateway.ts`: 
  - WebSocket event handlers
  - Implements lifecycle hooks
  - Manages socket connections
  - Routes events to service

- `game.service.ts`:
  - Server-authoritative game logic
  - 30 tick/s game loop
  - State management
  - Collision detection
  - Broadcasting

- `game.module.ts`:
  - Registers gateway and service
  - Provides dependency injection

#### 2. **Application Core**
- `app.module.ts`: Root module importing GameModule
- `main.ts`: Bootstrap application, configure CORS, start server

### Frontend Architecture

#### Components (`components/`)
- `GameCanvas.tsx`:
  - HTML5 Canvas rendering
  - Draws map, bases, towers, units
  - Handles click events for tower placement
  - Real-time visual updates

#### Hooks (`hooks/`)
- `useGameClient.ts`:
  - Socket.IO connection management
  - WebSocket event handling
  - State synchronization
  - Action dispatching

#### Pages (`pages/`)
- `index.tsx`:
  - Main game UI
  - Player HUD (gold, HP, income)
  - Action buttons (buy unit, upgrade tower)
  - Status display
  - Integrates Canvas and game state

#### Types
- `types.ts`: Shared TypeScript interfaces matching backend

## Data Flow

### Connection Flow
```
1. Browser → Frontend (index.tsx)
2. Frontend → useGameClient hook
3. useGameClient → Socket.IO connection to :3001
4. Backend → GameGateway receives connection
5. GameGateway → Calls handleConnection()
6. Client emits → "joinGame"
7. GameGateway → Routes to GameService.joinGame()
8. GameService → Creates/updates game state
9. GameService → Broadcasts state via callback
10. GameGateway → Emits "gameState" to client
11. Frontend → Updates React state
12. GameCanvas → Renders visual update
```

### Action Flow (Example: Place Tower)
```
1. User clicks canvas → GameCanvas.onClick()
2. GameCanvas → Calls onPlaceTower(x, y)
3. useGameClient → socket.emit('placeTower', {x, y})
4. GameGateway → @SubscribeMessage('placeTower')
5. GameGateway → Validates DTO
6. GameService.placeTower() → Validates position & gold
7. GameService → Deducts gold, creates tower
8. GameService → Next tick broadcasts updated state
9. Frontend → Receives "gameState"
10. GameCanvas → Renders new tower
```

## Key Files Explained

### Backend

**`game.constants.ts`** (71 lines)
- Single source of truth for all game balance
- Easily tweakable values
- Type-safe with `as const`

**`game.gateway.ts`** (106 lines)
- WebSocket event routing
- Connection lifecycle management
- Implements NestJS gateway interfaces
- Comprehensive logging

**`game.service.ts`** (275 lines)
- Game loop runs at 30Hz
- Server-authoritative state
- Collision detection
- Gold income calculation
- Tower targeting logic
- Unit movement
- Game over detection

### Frontend

**`GameCanvas.tsx`** (91 lines)
- Pure HTML5 Canvas rendering
- No external game framework
- Real-time visual updates
- Click-to-place towers

**`useGameClient.ts`** (44 lines)
- Socket.IO connection abstraction
- React hooks for state management
- Event emission helpers

**`index.tsx`** (71 lines)
- Main UI layout
- HUD display
- Action buttons
- Status indicators

## Design Patterns

### Backend
- **Dependency Injection**: NestJS DI container
- **Observer Pattern**: Broadcast callbacks
- **Singleton**: GameService maintains single room
- **DTO Pattern**: Type-safe message validation
- **Module Pattern**: Clear separation of concerns

### Frontend
- **Custom Hooks**: Reusable Socket.IO logic
- **Component Composition**: Modular UI components
- **Unidirectional Data Flow**: Server → State → UI
- **Event-Driven**: Canvas interactions emit events

## Configuration Files

- `tsconfig.json` (Backend): NestJS-optimized TypeScript config
- `tsconfig.json` (Frontend): Next.js TypeScript config
- `package.json` (Backend): NestJS dependencies
- `package.json` (Frontend): Next.js dependencies
- `.gitignore`: Standard Node.js ignores

## Scalability Considerations

### Current Architecture
- ✅ Single game room (simple)
- ✅ In-memory state (fast)
- ✅ No database needed

### Future Enhancements
- 🔄 Multiple concurrent rooms
- 🔄 Redis for distributed state
- 🔄 Player authentication
- 🔄 Matchmaking system
- 🔄 Replay system
- 🔄 Leaderboards
