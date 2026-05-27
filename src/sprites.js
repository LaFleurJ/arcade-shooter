// Sprite sheet loader and renderer.
// Each atlas is 192×384 px: 4 animation frames × 8 direction rows, each frame 48×48 px.
//
// Direction row layout (matches source sheets):
//   0 = DOWN, 1 = DOWN-RIGHT, 2 = RIGHT, 3 = UP-RIGHT
//   4 = UP,   5 = UP-LEFT,    6 = LEFT,  7 = DOWN-LEFT

export const SPRITE_SIZE = 48;
const FPS   = 8;  // walk animation frames per second

export class SpriteSheet {
  constructor(path) {
    this.img    = new Image();
    this.loaded = false;
    this.img.onload = () => { this.loaded = true; };
    this.img.src    = path;
  }

  // Map a movement vector to the correct direction row (0-7).
  static dirRow(dx, dy) {
    if (dx === 0 && dy === 0) return 0;
    const a = Math.atan2(dy, dx) * 180 / Math.PI;
    if (a >= -22.5  && a <   22.5) return 2;  // RIGHT
    if (a >=  22.5  && a <   67.5) return 1;  // DOWN-RIGHT
    if (a >=  67.5  && a <  112.5) return 0;  // DOWN
    if (a >= 112.5  && a <  157.5) return 7;  // DOWN-LEFT
    if (a >= 157.5  || a < -157.5) return 6;  // LEFT
    if (a >= -157.5 && a < -112.5) return 5;  // UP-LEFT
    if (a >= -112.5 && a <  -67.5) return 4;  // UP
    return 3;  // UP-RIGHT
  }

  // Advance an animation timer and return the current frame index (0-3).
  static animFrame(animTime) {
    return Math.floor(animTime * FPS) % 4;
  }

  // Draw a single sprite centred on (x, y).
  draw(ctx, row, frame, x, y, size = SPRITE_SIZE) {
    if (!this.loaded) return;
    ctx.drawImage(
      this.img,
      frame * SPRITE_SIZE, row * SPRITE_SIZE, SPRITE_SIZE, SPRITE_SIZE,
      x - size / 2, y - size / 2, size, size
    );
  }
}

// Pre-load all atlases at module import time.
const BASE = 'assets/';
export const sprites = {
  player1: new SpriteSheet(BASE + 'sprite_player1.png'),
  player2: new SpriteSheet(BASE + 'sprite_player2.png'),
  runner:  new SpriteSheet(BASE + 'sprite_runner.png'),
  shooter: new SpriteSheet(BASE + 'sprite_shooter.png'),
  tank:    new SpriteSheet(BASE + 'sprite_tank.png'),
  charger: new SpriteSheet(BASE + 'sprite_charger.png'),
};
