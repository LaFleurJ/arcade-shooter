import { TILE, COLS, ROWS, WIDTH, HEIGHT } from './constants.js';

export class Room {
  // obstacles: array of { r, c, w, h } rects (interior walls)
  // doorDefs:  array of { wall: 'top'|'bottom'|'left'|'right', index: number }
  constructor(obstacles, doorDefs) {
    this.width  = WIDTH;
    this.height = HEIGHT;
    this.grid   = this._buildGrid(obstacles, doorDefs);
    this.doors  = this._buildSpawnPoints(doorDefs);
  }

  _buildGrid(obstacles, doorDefs) {
    const grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(0));

    // Border walls
    for (let c = 0; c < COLS; c++) { grid[0][c] = 1; grid[ROWS - 1][c] = 1; }
    for (let r = 0; r < ROWS; r++) { grid[r][0] = 1; grid[r][COLS - 1] = 1; }

    // Carve 2-tile-wide door gaps
    for (const d of doorDefs) {
      if (d.wall === 'top')    { grid[0][d.index] = 0;        grid[0][d.index + 1] = 0; }
      if (d.wall === 'bottom') { grid[ROWS-1][d.index] = 0;   grid[ROWS-1][d.index+1] = 0; }
      if (d.wall === 'left')   { grid[d.index][0] = 0;        grid[d.index+1][0] = 0; }
      if (d.wall === 'right')  { grid[d.index][COLS-1] = 0;   grid[d.index+1][COLS-1] = 0; }
    }

    // Interior obstacles (bounds-checked so they can't stomp border tiles)
    for (const o of obstacles) {
      for (let r = o.r; r < o.r + o.h; r++) {
        for (let c = o.c; c < o.c + o.w; c++) {
          if (r > 0 && r < ROWS - 1 && c > 0 && c < COLS - 1) grid[r][c] = 1;
        }
      }
    }

    return grid;
  }

  _buildSpawnPoints(doorDefs) {
    return doorDefs.map(d => {
      let x, y;
      if (d.wall === 'top')    { x = (d.index + 1) * TILE;       y = 1.5 * TILE; }
      if (d.wall === 'bottom') { x = (d.index + 1) * TILE;       y = (ROWS - 1.5) * TILE; }
      if (d.wall === 'left')   { x = 1.5 * TILE;                 y = (d.index + 1) * TILE; }
      if (d.wall === 'right')  { x = (COLS - 1.5) * TILE;        y = (d.index + 1) * TILE; }
      return { ...d, x, y };
    });
  }

  isSolid(row, col) {
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return true;
    return this.grid[row][col] === 1;
  }

  // Draw inward-pointing arrows at each door. `flash` toggles visibility for blinking.
  drawDoorIndicators(ctx, flash) {
    if (!flash) return;
    for (const door of this.doors) {
      this._drawDoorArrow(ctx, door);
    }
  }

  _drawDoorArrow(ctx, door) {
    const cx = door.x;
    const cy = door.y;
    const s  = 10;  // half-size of arrow

    ctx.fillStyle = '#ff4444dd';
    ctx.beginPath();

    if (door.wall === 'top') {
      // Arrow pointing downward (into room)
      ctx.moveTo(cx,     cy + s);
      ctx.lineTo(cx - s, cy - s);
      ctx.lineTo(cx + s, cy - s);
    } else if (door.wall === 'bottom') {
      // Arrow pointing upward (into room)
      ctx.moveTo(cx,     cy - s);
      ctx.lineTo(cx - s, cy + s);
      ctx.lineTo(cx + s, cy + s);
    } else if (door.wall === 'left') {
      // Arrow pointing rightward
      ctx.moveTo(cx + s, cy);
      ctx.lineTo(cx - s, cy - s);
      ctx.lineTo(cx - s, cy + s);
    } else {
      // Arrow pointing leftward
      ctx.moveTo(cx - s, cy);
      ctx.lineTo(cx + s, cy - s);
      ctx.lineTo(cx + s, cy + s);
    }

    ctx.closePath();
    ctx.fill();
  }

  draw(ctx) {
    // Plank board colours — 4 warm variants cycling every 3 columns
    const PLANKS = ['#b8915a', '#c09868', '#a88050', '#bc9a62'];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const px = c * TILE, py = r * TILE;

        if (this.grid[r][c] === 1) {
          const isBorder = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;

          if (isBorder) {
            // Dark log fence border
            ctx.fillStyle = '#3e2810';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#2e1c08';
            ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
            ctx.fillStyle = '#5a3a18';
            ctx.fillRect(px, py, TILE, 2);
            ctx.fillRect(px, py, 2, TILE);
          } else {
            // Interior obstacle — wooden crate
            ctx.fillStyle = '#8c6535';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = '#7a5628';
            ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
            ctx.strokeStyle = '#5a3e18';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
            ctx.fillStyle = '#a07840';
            ctx.fillRect(px, py, TILE, 2);
            ctx.fillRect(px, py, 2, TILE);
          }
        } else {
          // Floor — horizontal wood planks
          ctx.fillStyle = PLANKS[Math.floor(c / 3) % PLANKS.length];
          ctx.fillRect(px, py, TILE, TILE);

          // Horizontal grain lines
          ctx.fillStyle = 'rgba(0,0,0,0.07)';
          ctx.fillRect(px, py + 11, TILE, 1);
          ctx.fillRect(px, py + 22, TILE, 1);

          // Plank seam at top of each tile-row
          ctx.fillStyle = 'rgba(0,0,0,0.20)';
          ctx.fillRect(px, py, TILE, 2);

          // Board seam every 3 columns
          if (c % 3 === 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.15)';
            ctx.fillRect(px, py, 2, TILE);
          }
        }
      }
    }
  }
}
