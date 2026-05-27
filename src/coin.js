import { COIN_RADIUS, COIN_LIFETIME, COIN_FLASH_THRESHOLD } from './constants.js';

export class Coin {
  constructor(x, y) {
    this.x        = x;
    this.y        = y;
    this.size     = COIN_RADIUS * 2;  // used by overlaps()
    this.dead     = false;
    this.lifetime = COIN_LIFETIME;
  }

  update(dt) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) this.dead = true;
  }

  draw(ctx) {
    if (this.dead) return;

    if (this.lifetime < COIN_FLASH_THRESHOLD && Math.floor(this.lifetime * 6) % 2 === 0) return;

    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(this.x, this.y, COIN_RADIUS, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffaa00';
    ctx.beginPath();
    ctx.arc(this.x - 2, this.y - 2, COIN_RADIUS * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
