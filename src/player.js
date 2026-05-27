import {
  PLAYER_SIZE, PLAYER_SPEED, PLAYER_HP, PLAYER_LIVES,
  FIRE_RATE, BULLET_SIZE, BULLET_SPEED, RESPAWN_TIME, INVINCIBLE_TIME, TILE
} from './constants.js';
import { resolveWalls, safeSpawn } from './utils.js';
import { isDown } from './input.js';
import { Bullet } from './bullet.js';
import { audio } from './audio.js';
import { sprites, SpriteSheet, SPRITE_SIZE } from './sprites.js';

const SPREAD_ANGLES = [-0.35, 0, 0.35];
const OMNI_COUNT    = 8;

export class Player {
  constructor(x, y, controls, id, color) {
    this.x        = x;
    this.y        = y;
    this.controls = controls;
    this.id       = id;
    this.color    = color;
    this.size     = PLAYER_SIZE;

    this.hp           = PLAYER_HP;
    this.maxHp        = PLAYER_HP;
    this.lives        = PLAYER_LIVES;
    this.dead         = false;
    this.respawnTimer = 0;
    this.invincible   = 0;

    this.dx = 0;
    this.dy = 1;
    this.shootTimer = FIRE_RATE;
    this.animTime   = 0;

    // ── Permanent upgrades (shop) ────────────────────────────────────────────
    this.fireRateMult    = 1.0;   // lower = faster  (floor: 0.5)
    this.bulletSpeedBonus = 0;
    this.speedBonus      = 0;
    this.bulletSizeBonus = 0;     // stacks; each +2 px

    // ── Temporary active effect (in-room drop) ───────────────────────────────
    // { id, label, timer }  — timer === null means "until hit" (shield)
    this.activeEffect = null;
  }

  // ── Computed stats (incorporate active effect where relevant) ────────────

  get speed() {
    const base = PLAYER_SPEED + this.speedBonus;
    return this.activeEffect?.id === 'speed_boost' ? base * 2 : base;
  }

  get bulletSpeed() { return BULLET_SPEED + this.bulletSpeedBonus; }

  get bulletSize()  { return BULLET_SIZE  + this.bulletSizeBonus; }

  get fireRate() {
    const base = FIRE_RATE * this.fireRateMult;
    if (this.activeEffect?.id === 'rapid_fire') return base * 0.28;
    if (this.activeEffect?.id === 'omni')       return base * 1.6;  // slower per volley
    return base;
  }

  get permanentlyDead() { return this.dead && this.lives <= 0; }

  // ── Apply a timed drop effect ────────────────────────────────────────────

  applyEffect(id, duration, label) {
    // Shield has no timer — null duration means "until hit"
    this.activeEffect = { id, label, timer: duration ?? null };
  }

  // ── Main update ──────────────────────────────────────────────────────────

  update(dt, bullets, room) {
    if (this.dead) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0 && this.lives > 0) this._respawn(room);
      return;
    }

    if (this.invincible > 0) this.invincible -= dt;

    // Tick active effect timer (skip if null = shield)
    if (this.activeEffect && this.activeEffect.timer !== null) {
      this.activeEffect.timer -= dt;
      if (this.activeEffect.timer <= 0) this.activeEffect = null;
    }

    // Movement
    let mx = 0, my = 0;
    if (isDown(this.controls.up))    my -= 1;
    if (isDown(this.controls.down))  my += 1;
    if (isDown(this.controls.left))  mx -= 1;
    if (isDown(this.controls.right)) mx += 1;

    if (mx !== 0 && my !== 0) { mx *= 0.7071; my *= 0.7071; }
    if (mx !== 0 || my !== 0) { this.dx = mx; this.dy = my; this.animTime += dt; }

    this.x += mx * this.speed * dt;
    resolveWalls(this, room, 'x');
    this.y += my * this.speed * dt;
    resolveWalls(this, room, 'y');

    // Auto-shoot
    this.shootTimer -= dt;
    if (this.shootTimer <= 0) {
      this._fire(bullets);
      this.shootTimer = this.fireRate;
    }
  }

  _fire(bullets) {
    const len = Math.hypot(this.dx, this.dy);
    if (len === 0) return;
    audio.playShoot();
    const nx = this.dx / len, ny = this.dy / len;
    const id  = this.activeEffect?.id;
    const spd  = this.bulletSpeed;
    const sz   = this.bulletSize;

    if (id === 'omni') {
      for (let i = 0; i < OMNI_COUNT; i++) {
        const a = (i / OMNI_COUNT) * Math.PI * 2;
        bullets.push(new Bullet(this.x, this.y, Math.cos(a), Math.sin(a), this.id, spd, false, sz));
      }
      return;
    }

    const pierce  = id === 'pierce';
    const angles  = id === 'spread' ? SPREAD_ANGLES : [0];

    for (const a of angles) {
      const cos = Math.cos(a), sin = Math.sin(a);
      bullets.push(new Bullet(
        this.x, this.y,
        nx * cos - ny * sin,
        nx * sin + ny * cos,
        this.id, spd, pierce, sz
      ));
    }
  }

  takeDamage() {
    if (this.invincible > 0 || this.dead) return;

    // Shield absorbs one hit
    if (this.activeEffect?.id === 'shield') {
      this.activeEffect = null;
      this.invincible   = 0.5;
      return;
    }

    this.hp--;
    this.invincible = INVINCIBLE_TIME;
    if (this.hp <= 0) {
      this.hp = 0;
      this.lives--;
      this.dead         = true;
      this.respawnTimer = this.lives > 0 ? RESPAWN_TIME : Infinity;
    }
  }

  _respawn(room) {
    this.dead       = false;
    this.hp         = this.maxHp;
    this.invincible = 2;
    const prefX = this.id === 'p1' ? TILE * 2.5 : room.width  - TILE * 2.5;
    const prefY = this.id === 'p1' ? TILE * 2.5 : room.height - TILE * 2.5;
    ({ x: this.x, y: this.y } = safeSpawn(room, prefX, prefY, this.size));
  }

  draw(ctx) {
    if (this.dead) return;
    if (this.invincible > 0 && Math.floor(this.invincible * 10) % 2 === 0) return;

    // Shield aura (drawn behind sprite)
    if (this.activeEffect?.id === 'shield') {
      ctx.strokeStyle = '#66ffff88';
      ctx.lineWidth   = 3;
      ctx.strokeRect(this.x - SPRITE_SIZE / 2 - 2, this.y - SPRITE_SIZE / 2 - 2,
                     SPRITE_SIZE + 4, SPRITE_SIZE + 4);
    }

    const sheet = this.id === 'p1' ? sprites.player1 : sprites.player2;
    const row   = SpriteSheet.dirRow(this.dx, this.dy);
    const frame = SpriteSheet.animFrame(this.animTime);
    sheet.draw(ctx, row, frame, this.x, this.y);
  }
}
