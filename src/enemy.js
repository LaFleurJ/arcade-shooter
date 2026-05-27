import { ENEMY_SIZE, ENEMY_SPEED, COIN_DROP_RATE, TILE } from './constants.js';
import { resolveWalls } from './utils.js';
import { Coin } from './coin.js';
import { sprites, SpriteSheet } from './sprites.js';

// ── Enemy type constants ──────────────────────────────────────────────────────

const SHOOTER_SPEED     = 40;
const SHOOTER_RANGE     = 150;  // ideal standoff distance (px)
const SHOOTER_FIRE_RATE = 2.0;  // seconds between shots
const ENEMY_BULLET_SPD  = 140;
const ENEMY_BULLET_LIFE = 2.2;

const TANK_SPEED  = 35;
const TANK_HP     = 3;
const TANK_SIZE   = 28;

const CHARGER_SEEK_SPEED  = 50;
const CHARGER_LUNGE_SPEED = 250;
const CHARGER_TELEGRAPH   = 0.8;        // pause before lunge (seconds)
const CHARGER_LUNGE_DIST  = TILE * 5;  // max lunge distance (160 px)
const CHARGER_TRIGGER_DIST = TILE * 4; // triggers telegraph within this range

const UNLOCK_LEVEL = { runner: 1, shooter: 3, tank: 4, charger: 4 };

// ── EnemyBullet ───────────────────────────────────────────────────────────────

export class EnemyBullet {
  constructor(x, y, dx, dy) {
    this.x        = x;
    this.y        = y;
    this.dx       = dx;
    this.dy       = dy;
    this.speed    = ENEMY_BULLET_SPD;
    this.size     = 8;
    this.dead     = false;
    this.lifetime = ENEMY_BULLET_LIFE;
  }

  update(dt, room) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) { this.dead = true; return; }
    this.x += this.dx * this.speed * dt;
    this.y += this.dy * this.speed * dt;
    if (this.x < 0 || this.x > room.width || this.y < 0 || this.y > room.height) {
      this.dead = true; return;
    }
    if (room.isSolid(Math.floor(this.y / TILE), Math.floor(this.x / TILE))) {
      this.dead = true;
    }
  }

  draw(ctx) {
    ctx.fillStyle = '#ff4466';
    const h = this.size / 2;
    ctx.fillRect(this.x - h, this.y - h, this.size, this.size);
  }
}

// ── Enemy ─────────────────────────────────────────────────────────────────────

export class Enemy {
  constructor(x, y, type = 'runner', level = 1) {
    this.x       = x;
    this.y       = y;
    this.type    = type;
    this.dead    = false;
    this.animTime = 0;
    this._faceDx = 0;
    this._faceDy = 1;

    const unlockLv = UNLOCK_LEVEL[type] ?? 1;
    const scale    = 1 + Math.max(0, level - unlockLv) * 0.05;

    switch (type) {
      case 'tank':
        this.hp    = Math.ceil(TANK_HP * scale);
        this.speed = TANK_SPEED * scale;
        this.size  = TANK_SIZE;
        break;
      case 'shooter':
        this.hp         = 1;
        this.speed      = SHOOTER_SPEED * scale;
        this.size       = ENEMY_SIZE;
        this._fireTimer = SHOOTER_FIRE_RATE;
        break;
      case 'charger':
        this.hp          = 1;
        this.speed       = CHARGER_SEEK_SPEED;
        this.size        = ENEMY_SIZE;
        this._state      = 'seek';  // 'seek' | 'telegraph' | 'lunge'
        this._stateTimer = 0;
        this._lx         = 0;
        this._ly         = 0;
        this._lungeLeft  = 0;
        break;
      default: // runner
        this.hp    = 1;
        this.speed = ENEMY_SPEED * scale;
        this.size  = ENEMY_SIZE;
    }
  }

  update(dt, players, room, enemyBullets) {
    const target = this._nearestPlayer(players);

    switch (this.type) {
      case 'shooter': this._updateShooter(dt, target, room, enemyBullets); break;
      case 'charger': this._updateCharger(dt, target, room); break;
      default:        this._updateRunner(dt, target, room);  // runner + tank share AI
    }
  }

  _nearestPlayer(players) {
    let target = null, bestDist = Infinity;
    for (const p of players) {
      if (p.dead) continue;
      const d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d < bestDist) { bestDist = d; target = p; }
    }
    return target;
  }

  _updateRunner(dt, target, room) {
    if (!target) return;
    const dx = target.x - this.x, dy = target.y - this.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) return;
    this._faceDx = dx / len; this._faceDy = dy / len;
    this.x += this._faceDx * this.speed * dt;
    resolveWalls(this, room, 'x');
    this.y += this._faceDy * this.speed * dt;
    resolveWalls(this, room, 'y');
    this.animTime += dt;
  }

  _updateShooter(dt, target, room, enemyBullets) {
    if (!target) return;
    const dx = target.x - this.x, dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);

    // Maintain standoff distance
    if (dist > 0) {
      this._faceDx = dx / dist; this._faceDy = dy / dist;
      let dir = 0;
      if      (dist < SHOOTER_RANGE - 30) dir = -1;  // retreat
      else if (dist > SHOOTER_RANGE + 30) dir =  1;  // approach
      if (dir !== 0) {
        const nx = this._faceDx * dir, ny = this._faceDy * dir;
        this.x += nx * this.speed * dt;
        resolveWalls(this, room, 'x');
        this.y += ny * this.speed * dt;
        resolveWalls(this, room, 'y');
        this.animTime += dt;
      }
    }

    // Fire at player
    this._fireTimer -= dt;
    if (this._fireTimer <= 0 && dist > 0) {
      this._fireTimer = SHOOTER_FIRE_RATE;
      enemyBullets.push(new EnemyBullet(this.x, this.y, dx / dist, dy / dist));
    }
  }

  _updateCharger(dt, target, room) {
    if (this._state === 'seek') {
      if (!target) return;
      const dx = target.x - this.x, dy = target.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0) {
        this._faceDx = dx / dist; this._faceDy = dy / dist;
        this.x += this._faceDx * this.speed * dt;
        resolveWalls(this, room, 'x');
        this.y += this._faceDy * this.speed * dt;
        resolveWalls(this, room, 'y');
        this.animTime += dt;
      }
      if (dist < CHARGER_TRIGGER_DIST) {
        this._state      = 'telegraph';
        this._stateTimer = CHARGER_TELEGRAPH;
        this._lx = dist > 0 ? dx / dist : 0;
        this._ly = dist > 0 ? dy / dist : 1;
        this._faceDx = this._lx; this._faceDy = this._ly;
        this._lungeLeft  = CHARGER_LUNGE_DIST;
      }

    } else if (this._state === 'telegraph') {
      this._stateTimer -= dt;
      if (this._stateTimer <= 0) this._state = 'lunge';

    } else if (this._state === 'lunge') {
      const step  = CHARGER_LUNGE_SPEED * dt;
      const prevX = this.x, prevY = this.y;
      this.x += this._lx * step;
      resolveWalls(this, room, 'x');
      this.y += this._ly * step;
      resolveWalls(this, room, 'y');
      const moved = Math.hypot(this.x - prevX, this.y - prevY);
      this._lungeLeft -= moved;
      if (this._lungeLeft <= 0 || moved < step * 0.1) {
        this._state = 'seek';  // wall hit or distance exhausted
      }
    }
  }

  hit() {
    this.hp--;
    if (this.hp <= 0) this.dead = true;
  }

  tryDropCoin() {
    if (this.type === 'tank') return new Coin(this.x, this.y);  // guaranteed
    return Math.random() < COIN_DROP_RATE ? new Coin(this.x, this.y) : null;
  }

  draw(ctx) {
    const sheet = sprites[this.type];
    const row   = SpriteSheet.dirRow(this._faceDx, this._faceDy);
    const frame = SpriteSheet.animFrame(this.animTime);

    if (this.type === 'tank') {
      for (let i = 0; i < this.hp; i++) {
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(this.x - 7 + i * 6, this.y - this.size / 2 - 6, 4, 3);
      }
    }

    // Charger: warning flash tint during telegraph
    if (this.type === 'charger' && this._state === 'telegraph') {
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(this._stateTimer * Math.PI * 6);
    }

    sheet.draw(ctx, row, frame, this.x, this.y);

    if (this.type === 'charger' && this._state === 'telegraph') {
      ctx.restore();
    }
  }
}
