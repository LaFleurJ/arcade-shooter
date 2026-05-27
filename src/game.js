import { TILE, COLS, ROWS, WIDTH, HEIGHT, WAVES_PER_LEVEL, CLEAR_DISPLAY_TIME, DOOR_INDICATOR_TIME } from './constants.js';
import { Room }                   from './room.js';
import { Player }                 from './player.js';
import { Enemy }                  from './enemy.js';
import { Shop }                   from './shop.js';
import { Drop, pickRandomDrop }   from './drop.js';
import { overlaps, safeSpawn }    from './utils.js';
import { TEMPLATES, initialDoors, shiftDoors } from './levels.js';
import { audio }                  from './audio.js';

const WAVE_BETWEEN   = 5;
const FIRST_WAVE     = 2;
const SPAWN_INTERVAL = 0.6;
const COIN_MAGNET_R  = 80;   // px radius when magnet is active
const WIN_LEVELS     = 8;    // clear this many levels to win

// Chance of spawning a power drop when that enemy type is killed by a bullet
const DROP_CHANCES = { runner: 0.08, shooter: 0.15, tank: 0.50, charger: 0.20 };

// Base wave size formula: matches GDD table (5, 7, 11, 15, 19, ...)
function levelBaseWave(level) {
  return level <= 2 ? 3 + level * 2 : level * 4 - 1;
}

// Weighted enemy type selection based on current level
function pickEnemyType(level) {
  const r = Math.random();
  if (level >= 5) {
    if (r < 0.50) return 'runner';
    if (r < 0.75) return 'shooter';
    if (r < 0.90) return 'tank';
    return 'charger';
  }
  if (level === 4) {
    if (r < 0.60) return 'runner';
    if (r < 0.85) return 'shooter';
    return Math.random() < 0.5 ? 'tank' : 'charger';
  }
  if (level === 3) {
    return r < 0.75 ? 'runner' : 'shooter';
  }
  return 'runner';
}

export class Game {
  constructor() {
    this.level       = 1;
    this.templateIdx = 0;
    this.doorDefs    = initialDoors();

    this.room    = new Room(TEMPLATES[0].obstacles, this.doorDefs);
    this.players = [
      new Player(TILE * 2.5, TILE * 2.5,                  { up:'KeyW',     down:'KeyS',    left:'KeyA',     right:'KeyD'     }, 'p1', '#4488ff'),
      new Player(WIDTH - TILE * 2.5, HEIGHT - TILE * 2.5, { up:'ArrowUp',  down:'ArrowDown', left:'ArrowLeft', right:'ArrowRight' }, 'p2', '#ff8844'),
    ];

    this.bullets      = [];
    this.enemyBullets = [];
    this.enemies      = [];
    this.coins        = [];
    this.drops        = [];

    this.score          = 0;
    this.coinCount      = 0;
    this.kills          = 0;   // enemies killed (separate from coin score)
    this.coinsCollected = 0;   // coins ever picked up (doesn't decrease when spent)

    // Wave state
    this.levelBaseWave_     = levelBaseWave(1);
    this.waveSize           = this.levelBaseWave_;
    this.spawnTimer         = FIRST_WAVE;
    this.spawnIntervalTimer = 0;
    this.spawnedThisWave    = 0;
    this.waveLive           = false;
    this.wavesThisLevel     = 0;

    // Phase flags
    this.roomCleared        = false;
    this.clearTimer         = 0;
    this.shopActive         = false;
    this.shop               = null;
    this.doorIndicatorTimer = DOOR_INDICATOR_TIME;
    this.transitionFlash    = 0;   // white flash on room transition (seconds)
    this.survivalBonus      = true; // stays true if no one takes damage this room

    this.gameOver = false;
    this.victory  = false;
  }

  // ─── Update ──────────────────────────────────────────────────────────────────

  update(dt) {
    if (this.gameOver || this.victory) return;

    if (this.doorIndicatorTimer > 0) this.doorIndicatorTimer -= dt;
    if (this.transitionFlash > 0)    this.transitionFlash    -= dt;

    if (this.roomCleared) {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) {
        if (this.level >= WIN_LEVELS) {
          this.victory = true;
          audio.stopMusic();
          audio.playVictory();
        } else {
          this._openShop();
        }
      }
      return;
    }

    if (this.shopActive) {
      const done = this.shop.update(dt);
      this.coinCount = this.shop.coins;
      if (done) {
        this.shopActive = false; this.shop = null;
        this._loadNextLevel();
      }
      return;
    }

    // ── Active gameplay ────────────────────────────────────────────────

    for (const p of this.players) p.update(dt, this.bullets, this.room);
    this._resolvePlayerCollision();

    for (const b of this.bullets) b.update(dt, this.room);

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.update(dt, this.players, this.room, this.enemyBullets);
      for (const p of this.players) {
        if (!p.dead && overlaps(e, p)) {
          p.takeDamage(); e.dead = true;
          this.survivalBonus = false;
          audio.playPlayerHit();
          break;
        }
      }
    }

    // Player bullets ↔ enemies (piercing bullets continue through)
    for (const b of this.bullets) {
      if (b.dead) continue;
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (overlaps(b, e)) {
          e.hit();
          if (e.dead) {
            this.score++; this.kills++;
            audio.playEnemyDeath(e.type);
            const c = e.tryDropCoin(); if (c) this.coins.push(c);
            const d = this._tryEnemyDrop(e); if (d) this.drops.push(d);
          }
          if (!b.piercing) { b.dead = true; break; }
        }
      }
    }

    // Enemy bullets ↔ players
    for (const eb of this.enemyBullets) {
      if (eb.dead) continue;
      eb.update(dt, this.room);
      if (eb.dead) continue;
      for (const p of this.players) {
        if (!p.dead && overlaps(eb, p)) {
          eb.dead = true; p.takeDamage();
          this.survivalBonus = false;
          audio.playPlayerHit();
          break;
        }
      }
    }

    // Coins — update lifetime, then collect (magnet or overlap)
    for (const c of this.coins) {
      if (c.dead) continue;
      c.update(dt);
      if (c.dead) continue;
      for (const p of this.players) {
        if (p.dead) continue;
        const magnetActive = p.activeEffect?.id === 'coin_magnet';
        const dist         = Math.hypot(p.x - c.x, p.y - c.y);
        if (dist < p.size / 2 + c.size / 2 || (magnetActive && dist < COIN_MAGNET_R)) {
          c.dead = true; this.score++; this.coinCount++; this.coinsCollected++;
          audio.playCoinPickup();
          break;
        }
      }
    }

    // Drops — update lifetime, then collect
    for (const d of this.drops) {
      if (d.dead) continue;
      d.update(dt);
      if (d.dead) continue;
      for (const p of this.players) {
        if (!p.dead && overlaps(p, d)) { d.dead = true; this._applyDrop(d.def, p); break; }
      }
    }

    this._updateSpawning(dt);

    this.bullets      = this.bullets.filter(b => !b.dead);
    this.enemyBullets = this.enemyBullets.filter(b => !b.dead);
    this.enemies      = this.enemies.filter(e => !e.dead);
    this.coins        = this.coins.filter(c => !c.dead);
    this.drops        = this.drops.filter(d => !d.dead);

    if (this.players.every(p => p.dead)) {
      this.gameOver = true;
      audio.stopMusic();
      audio.playGameOver();
    }
  }

  // ─── Enemy drop on death ────────────────────────────────────────────────────

  _tryEnemyDrop(enemy) {
    const chance = DROP_CHANCES[enemy.type] ?? 0.08;
    if (Math.random() >= chance) return null;
    return new Drop(enemy.x, enemy.y, pickRandomDrop());
  }

  // ─── Apply a collected drop ──────────────────────────────────────────────────

  _applyDrop(def, collector) {
    switch (def.id) {

      case 'teleport': {
        const tile = this._findSafeTile(collector);
        if (tile) { collector.x = tile.x; collector.y = tile.y; collector.invincible = Math.max(collector.invincible, 1); }
        break;
      }

      case 'clear': {
        for (const e of this.enemies) {
          if (!e.dead) { e.dead = true; this.score++; }
        }
        for (const eb of this.enemyBullets) eb.dead = true;
        break;
      }

      case 'extra_life': {
        const partner    = this.players.find(p => p !== collector);
        const partnerOut = partner && partner.dead && partner.lives <= 0;
        if (partnerOut && Math.random() < 0.8) {
          partner.lives      = 1;
          partner.dead       = false;
          partner.hp         = partner.maxHp;
          partner.invincible = 2;
          const prefX = partner.id === 'p1' ? TILE * 2.5 : this.room.width  - TILE * 2.5;
          const prefY = partner.id === 'p1' ? TILE * 2.5 : this.room.height - TILE * 2.5;
          ({ x: partner.x, y: partner.y } = safeSpawn(this.room, prefX, prefY, partner.size));
        } else {
          collector.lives++;
        }
        break;
      }

      default:
        collector.applyEffect(def.id, def.duration, def.label);
    }
  }

  _findSafeTile(collector) {
    const candidates = [];
    for (let r = 2; r < ROWS - 2; r++) {
      for (let c = 2; c < COLS - 2; c++) {
        if (this.room.isSolid(r, c)) continue;
        const x = (c + 0.5) * TILE, y = (r + 0.5) * TILE;
        const nearEnemy = this.enemies.some(e => !e.dead && Math.hypot(e.x - x, e.y - y) < TILE * 5);
        if (!nearEnemy) candidates.push({ x, y });
      }
    }
    return candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : null;
  }

  // ─── Wave spawning ───────────────────────────────────────────────────────────

  _updateSpawning(dt) {
    if (this.roomCleared) return;
    const { doors } = this.room;

    if (!this.waveLive) {
      this.spawnTimer -= dt;
      if (this.spawnTimer > 0) return;
      this.waveLive = true; this.spawnedThisWave = 0; this.spawnIntervalTimer = 0;
    }

    if (this.spawnedThisWave >= this.waveSize) {
      if (this.enemies.length === 0) {
        this.wavesThisLevel++;
        if (this.wavesThisLevel >= WAVES_PER_LEVEL) {
          this.roomCleared = true; this.clearTimer = CLEAR_DISPLAY_TIME;
          if (this.survivalBonus) { this.score += 10; }
          audio.playLevelClear();
        } else {
          this.waveLive = false; this.spawnTimer = WAVE_BETWEEN; this.waveSize += 2;
        }
      }
      return;
    }

    this.spawnIntervalTimer -= dt;
    if (this.spawnIntervalTimer <= 0) {
      const door     = doors[Math.floor(Math.random() * doors.length)];
      const tooClose = this.players.some(p => !p.dead && Math.hypot(p.x - door.x, p.y - door.y) < TILE * 3);
      if (!tooClose) {
        const type = pickEnemyType(this.level);
        this.enemies.push(new Enemy(door.x, door.y, type, this.level));
        this.spawnedThisWave++;
      }
      this.spawnIntervalTimer = SPAWN_INTERVAL;
    }
  }

  // ─── Level transitions ───────────────────────────────────────────────────────

  _openShop() {
    this.roomCleared = false; this.shopActive = true;
    this.shop = new Shop(this.players, this.coinCount, this.level);
    audio.playShopOpen();
  }

  _loadNextLevel() {
    this.level++;
    this.templateIdx = Math.min(this.templateIdx + 1, TEMPLATES.length - 1);
    this.doorDefs    = shiftDoors(this.doorDefs);
    this.room        = new Room(TEMPLATES[this.templateIdx].obstacles, this.doorDefs);

    for (const p of this.players) {
      if (p.dead && p.lives > 0) { p.dead = false; p.hp = p.maxHp; p.invincible = 1.5; }
    }
    const [p1, p2] = this.players;
    const s1 = safeSpawn(this.room, TILE * 2.5,          TILE * 2.5,           p1.size);
    const s2 = safeSpawn(this.room, WIDTH - TILE * 2.5,  HEIGHT - TILE * 2.5,  p2.size);
    if (!p1.dead) { p1.x = s1.x; p1.y = s1.y; }
    if (!p2.dead) { p2.x = s2.x; p2.y = s2.y; }

    this.bullets = []; this.enemyBullets = []; this.enemies = []; this.coins = []; this.drops = [];

    this.waveLive = false; this.spawnTimer = FIRST_WAVE;
    this.spawnedThisWave = 0; this.spawnIntervalTimer = 0;
    this.wavesThisLevel  = 0;

    this.levelBaseWave_ = levelBaseWave(this.level);
    this.waveSize       = this.levelBaseWave_;

    this.roomCleared     = false;
    this.doorIndicatorTimer = DOOR_INDICATOR_TIME;
    this.transitionFlash    = 0.3;
    this.survivalBonus      = true;
  }

  // ─── Player physics ──────────────────────────────────────────────────────────

  _resolvePlayerCollision() {
    const [a, b] = this.players;
    if (a.dead || b.dead) return;
    const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
    const min = (a.size + b.size) / 2;
    if (dist < min && dist > 0) {
      const push = (min - dist) / 2;
      a.x -= (dx / dist) * push; a.y -= (dy / dist) * push;
      b.x += (dx / dist) * push; b.y += (dy / dist) * push;
    }
  }

  // ─── Draw ────────────────────────────────────────────────────────────────────

  draw(ctx) {
    this.room.draw(ctx);

    if (this.shopActive) { this.shop.draw(ctx); return; }

    if (this.doorIndicatorTimer > 0) {
      this.room.drawDoorIndicators(ctx, Math.floor(this.doorIndicatorTimer * 4) % 2 === 0);
    }

    for (const c of this.coins)        c.draw(ctx);
    for (const d of this.drops)        d.draw(ctx);
    for (const eb of this.enemyBullets) if (!eb.dead) eb.draw(ctx);
    for (const e of this.enemies)      if (!e.dead) e.draw(ctx);
    for (const p of this.players)      p.draw(ctx);
    for (const b of this.bullets)      if (!b.dead) b.draw(ctx);

    this._drawHUD(ctx);
    if (this.roomCleared) this._drawLevelClear(ctx);
    if (this.gameOver)    this._drawGameOver(ctx);
    if (this.victory)     this._drawVictory(ctx);

    if (this.transitionFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${(this.transitionFlash / 0.3) * 0.75})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  // ─── HUD & overlays ─────────────────────────────────────────────────────────

  _drawHUD(ctx) {
    const [p1, p2] = this.players;
    const e1 = p1.activeEffect, e2 = p2.activeEffect;
    const hasEffects = e1 || e2;
    const stripH = hasEffects ? 44 : 28;

    ctx.fillStyle = '#00000066';
    ctx.fillRect(0, 0, WIDTH, stripH);

    ctx.font = 'bold 14px monospace';

    ctx.fillStyle = '#4488ff'; ctx.textAlign = 'left';
    ctx.fillText(`P1  HP: ${'■'.repeat(Math.max(0, p1.hp))}${'□'.repeat(Math.max(0, p1.maxHp - p1.hp))}  Lives: ${Math.max(0, p1.lives)}`, 8, 18);

    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.fillText(`Level ${this.level}   Score ${this.score}   Coins ${this.coinCount}`, WIDTH / 2, 18);

    ctx.fillStyle = '#ff8844'; ctx.textAlign = 'right';
    ctx.fillText(`Lives: ${Math.max(0, p2.lives)}  HP: ${'■'.repeat(Math.max(0, p2.hp))}${'□'.repeat(Math.max(0, p2.maxHp - p2.hp))}  P2`, WIDTH - 8, 18);

    if (hasEffects) {
      ctx.font = 'bold 11px monospace';
      if (e1) {
        const t = e1.timer === null ? '' : ` ${Math.ceil(e1.timer)}s`;
        ctx.fillStyle = '#ffcc44'; ctx.textAlign = 'left';
        ctx.fillText(`▶ ${e1.label}${t}`, 8, 36);
      }
      if (e2) {
        const t = e2.timer === null ? '' : ` ${Math.ceil(e2.timer)}s`;
        ctx.fillStyle = '#ffcc44'; ctx.textAlign = 'right';
        ctx.fillText(`${e2.label}${t} ◀`, WIDTH - 8, 36);
      }
    }

    ctx.font = '13px monospace'; ctx.textAlign = 'center';
    if (p1.dead && p1.lives > 0) {
      ctx.fillStyle = '#4488ffcc';
      ctx.fillText(`P1 respawns in ${Math.ceil(p1.respawnTimer)}s`, WIDTH / 4, HEIGHT / 2);
    }
    if (p2.dead && p2.lives > 0) {
      ctx.fillStyle = '#ff8844cc';
      ctx.fillText(`P2 respawns in ${Math.ceil(p2.respawnTimer)}s`, (WIDTH * 3) / 4, HEIGHT / 2);
    }
  }

  _drawLevelClear(ctx) {
    ctx.fillStyle = '#000000aa';
    ctx.fillRect(0, HEIGHT / 2 - 48, WIDTH, 80);
    ctx.fillStyle = '#88ff88'; ctx.font = 'bold 36px monospace'; ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${this.level} CLEAR!`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = '#aaffaa'; ctx.font = '14px monospace';
    ctx.fillText('Get ready…', WIDTH / 2, HEIGHT / 2 + 28);
  }

  _drawGameOver(ctx) {
    ctx.fillStyle = '#000000cc'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff4444'; ctx.font = 'bold 48px monospace';
    ctx.fillText('GAME OVER', WIDTH / 2, 130);
    this._drawRunSummary(ctx, 180);
    ctx.fillStyle = '#888888'; ctx.font = '13px monospace';
    ctx.fillText('Refresh to play again', WIDTH / 2, HEIGHT - 24);
  }

  _drawVictory(ctx) {
    ctx.fillStyle = '#000000cc'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd700'; ctx.font = 'bold 42px monospace';
    ctx.fillText('YOU WIN!', WIDTH / 2, 110);
    ctx.fillStyle = '#ffee88'; ctx.font = '18px monospace';
    ctx.fillText('All 8 levels cleared!', WIDTH / 2, 148);
    this._drawRunSummary(ctx, 190);
    ctx.fillStyle = '#888888'; ctx.font = '13px monospace';
    ctx.fillText('Refresh to play again', WIDTH / 2, HEIGHT - 24);
  }

  _drawRunSummary(ctx, startY) {
    const lines = [
      [`Levels cleared`, `${this.victory ? WIN_LEVELS : this.level - 1} / ${WIN_LEVELS}`],
      [`Enemies killed`, `${this.kills}`],
      [`Coins collected`, `${this.coinsCollected}`],
      [`Final score`, `${this.score}`],
    ];
    ctx.font = '16px monospace';
    lines.forEach(([label, value], i) => {
      const y = startY + i * 30;
      ctx.fillStyle = '#aaaaaa'; ctx.textAlign = 'left';
      ctx.fillText(label, WIDTH / 2 - 130, y);
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
      ctx.fillText(value, WIDTH / 2 + 130, y);
    });
  }
}
