# Quick Start Guide

## 🚀 Get Up and Running in 3 Minutes

### Prerequisites
- Node.js v16+ installed
- Two terminal windows

### Step 1: Install Dependencies (1 minute)

**Terminal 1 - Backend:**
```powershell
cd backend
npm install
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm install
```

### Step 2: Start Servers (30 seconds)

**Terminal 1 - Backend:**
```powershell
npm start
```
✅ Wait for: `🚀 Game server running on http://localhost:3001`

**Terminal 2 - Frontend:**
```powershell
npm run dev
```
✅ Wait for: `✓ Ready in X.Xs`

### Step 3: Play! (30 seconds)

1. Open two browser tabs at **http://localhost:3000**
2. Both players automatically join
3. Game starts when both connected!

## 🎮 Controls

### Place Tower (40 gold)
- **Click** on your half of the map
- Blue player: Bottom half
- Red player: Top half

### Buy Unit (30 gold)
- Click **"Buy basic unit"** button
- Units spawn in center
- Move toward enemy base

### Upgrade Tower
- Click **"Upgrade first tower"** button
- Cost increases with level
- Increases damage, range, fire rate

## 🎯 Objective

Destroy the enemy base (30 HP) before they destroy yours!

## 💡 Tips

1. **Defend First**: Place towers early to stop enemy units
2. **Balance**: Don't spend all gold on one thing
3. **Passive Income**: You gain 5 gold/second automatically
4. **Strategic Placement**: Towers have limited range
5. **Upgrade Wisely**: Higher level towers are much stronger

## 🐛 Troubleshooting

### Backend won't start
```powershell
# Make sure you're in the backend directory
cd backend
npm install
npm start
```

### Frontend won't start
```powershell
# Make sure you're in the frontend directory
cd frontend
npm install
npm run dev
```

### Port already in use
- Backend uses port **3001**
- Frontend uses port **3000**
- Close any other applications using these ports

### Can't connect players
1. Make sure backend is running (check Terminal 1)
2. Make sure frontend is running (check Terminal 2)
3. Refresh both browser tabs
4. Check browser console for errors (F12)

## 📊 Game Stats Reference

| Item | Cost | Effect |
|------|------|--------|
| Tower (Base) | 40g | Range: 120, Damage: 6, Fire Rate: 1.2/s |
| Tower Upgrade | 50g + 30g per level | +4 damage, +10 range, +0.2 fire rate |
| Unit | 30g | HP: 40, Speed: 60, Base Damage: 2 |
| Starting Base | - | HP: 30 |
| Starting Gold | - | 100g |
| Passive Income | - | 5g/s |

## 🔧 Advanced

### Change Game Config
Edit `backend/src/game/constants/game.constants.ts`

### View Server Logs
Watch Terminal 1 for:
- Player connections
- Game state updates
- Errors and warnings

### View Client State
Open browser console (F12) to see:
- WebSocket messages
- Game state updates
- Action results

## 📝 Next Steps

- Read `README.md` for full documentation
- Check `STRUCTURE.md` to understand architecture
- Review `REFACTORING.md` to see NestJS improvements

## 🎉 Have Fun!

Enjoy your 1v1 Tower Defense battle!
