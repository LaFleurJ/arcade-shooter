---

*Created for a Claude coding workshop — Edmonton cohort, AI4Good Lab 2026.*

---

# Prairie Shooter

A cooperative two-player top-down arcade shooter set in the wild west. Fight through 8 increasingly difficult rooms, collect coins from defeated enemies, and spend them on upgrades between levels.

Built with vanilla JavaScript and HTML5 Canvas — no libraries, no build tools.

> **Inspired by** *Journey of the Prairie King* — the arcade mini-game inside [Stardew Valley](https://www.stardewvalley.net/) by ConcernedApe. Prairie Shooter expands on that concept with a second player, a two-tier upgrade economy (permanent shop + temporary in-room drops), dynamic door positions, and original western-themed characters and art. All code, sprites, and audio are original works.

---

## How to Play

### Controls

| Action | Player 1 — Jaylin | Player 2 — Michael |
|--------|-------------------|--------------------|
| Move   | W A S D           | Arrow keys         |
| Shoot  | Automatic         | Automatic          |

Both players auto-shoot in the direction they're moving. Standing still fires in the last-moved direction.

### Shop (between levels)

After each room is cleared a shop opens. Both players share a coin pool.

| Player | Browse | Buy | Skip |
|--------|--------|-----|------|
| P1     | A / D  | W   | S    |
| P2     | ← / →  | ↑   | ↓    |

The shop auto-advances after 20 seconds.

### Enemies

| Enemy          | Behaviour |
|----------------|-----------|
| Slime          | Charges straight at you |
| Goblin Archer  | Keeps distance and fires projectiles |
| Ogre           | Slow, 3 HP, always drops a coin |
| Bat            | Flashes yellow, then lunges at high speed |

Enemies get faster and tougher with each level. New types unlock from level 3 onward.

### Power Drops

Enemies occasionally drop temporary power-ups when killed:

**Timed** — Rapid Fire · Spread Shot · Pierce Shot · Speed Boost · Coin Magnet · Omni Shot · Shield

**Instant** — Teleport · Extra Life · Clear Screen

### Tips

- Coins disappear after ~8 seconds — grab them fast.
- Survival bonus: clear a room without taking damage for +10 score.
- If your partner is out of lives, an Extra Life drop is biased toward reviving them.
- The Ogre (Tank) always drops a coin — it's worth hunting.

---

## Running Locally

Requires Node.js (for the `serve` package) or Python.

**Option 1 — npm:**
```bash
cd arcade-shooter
npm run dev
```

**Option 2 — npx (no install needed):**
```bash
cd arcade-shooter
npx serve .
```

**Option 3 — Python:**
```bash
cd arcade-shooter
python -m http.server 8000
```

Then open **http://localhost:3000** (or `:8000` for Python) in your browser.

> The game uses ES Modules and cannot be opened directly as a file — a local server is required.

---

## Regenerating Sprites

If you update the source sprite sheets in `assets/`, run:

```bash
cd arcade-shooter
python extract_sprites.py
```

This rebuilds all six sprite atlases from:

| Source file           | Character        |
|-----------------------|------------------|
| `main-char-jaylin.png`  | P1 — Jaylin    |
| `main-char-michael.png` | P2 — Michael   |
| `slime_runner.png`      | Runner enemy   |
| `goblin_shooter.png`    | Shooter enemy  |
| `ogre_tank.png`         | Tank enemy     |
| `bat_charger.png`       | Charger enemy  |

Each source sheet should be a 4×4 grid (rows: UP · DOWN · LEFT · RIGHT; columns: IDLE1 · IDLE2 · WALK1 · WALK2) with a title header and label column — the same format as the existing sheets.

---

## Credits

**Design & Development**
Jaylin Auger-LaFleur — game concept, game logic, character design, sprite artwork direction, and production

**AI Assistance**
[Claude](https://claude.ai) (Anthropic) — code architecture, audio system, and development support throughout

**Sprite Artwork**
Sprite sheets generated with ChatGPT / DALL·E and refined by Jaylin Auger-LaFleur

**Engine**
Vanilla JavaScript ES Modules + HTML5 Canvas 2D API
Web Audio API for all sound effects and music — no audio files

---
