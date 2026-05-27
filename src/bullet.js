import { BULLET_SIZE, BULLET_SPEED, TILE } from './constants.js';

export class Bullet {
  constructor(x, y, dx, dy, owner, speed = BULLET_SPEED, piercing = false, size = BULLET_SIZE) {
    this.x        = x;
    this.y        = y;
    this.dx       = dx;       // already normalised
    this.dy       = dy;
    this.owner    = owner;    // 'p1' | 'p2'
    this.size     = size;
    this.speed    = speed;
    this.piercing = piercing;
    this.dead     = false;
  }

  update(dt, room) {
    this.x += this.dx * this.speed * dt;
    this.y += this.dy * this.speed * dt;

    if (this.x < 0 || this.x > room.width || this.y < 0 || this.y > room.height) {
      this.dead = true;
      return;
    }
    if (room.isSolid(Math.floor(this.y / TILE), Math.floor(this.x / TILE))) {
      this.dead = true;
    }
  }

  draw(ctx) {
    const isP1 = this.owner === 'p1';
    if (this.piercing) {
      ctx.fillStyle = isP1 ? '#ffffff' : '#ccffff';
    } else {
      ctx.fillStyle = isP1 ? '#ffe066' : '#66ddff';
    }
    const h = this.size / 2;
    ctx.fillRect(this.x - h, this.y - h, this.size, this.size);
  }
}
