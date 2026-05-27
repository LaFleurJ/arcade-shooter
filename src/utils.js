import { TILE } from './constants.js';

// Per-axis AABB push-out — call for 'x' after X move, then 'y' after Y move.
export function resolveWalls(entity, room, axis) {
  const half = entity.size / 2;
  const L = Math.floor((entity.x - half) / TILE);
  const R = Math.floor((entity.x + half - 1) / TILE);
  const T = Math.floor((entity.y - half) / TILE);
  const B = Math.floor((entity.y + half - 1) / TILE);

  for (let r = T; r <= B; r++) {
    for (let c = L; c <= R; c++) {
      if (!room.isSolid(r, c)) continue;
      if (axis === 'x') {
        const tileCenter = c * TILE + TILE / 2;
        entity.x = entity.x < tileCenter
          ? c * TILE - half          // push left
          : (c + 1) * TILE + half;   // push right
      } else {
        const tileCenter = r * TILE + TILE / 2;
        entity.y = entity.y < tileCenter
          ? r * TILE - half           // push up
          : (r + 1) * TILE + half;    // push down
      }
    }
  }
}

// Find the nearest wall-free position to (prefX, prefY) for an entity of given size.
export function safeSpawn(room, prefX, prefY, size) {
  const half = size / 2;
  const clear = (x, y) => {
    const r0 = Math.floor((y - half) / TILE), r1 = Math.floor((y + half - 1) / TILE);
    const c0 = Math.floor((x - half) / TILE), c1 = Math.floor((x + half - 1) / TILE);
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++)
        if (room.isSolid(r, c)) return false;
    return true;
  };
  if (clear(prefX, prefY)) return { x: prefX, y: prefY };
  for (let d = 1; d < 20; d++) {
    for (let dr = -d; dr <= d; dr++) {
      for (let dc = -d; dc <= d; dc++) {
        if (Math.abs(dr) !== d && Math.abs(dc) !== d) continue;
        const x = prefX + dc * TILE, y = prefY + dr * TILE;
        if (x > half && x < room.width - half && y > half && y < room.height - half && clear(x, y))
          return { x, y };
      }
    }
  }
  return { x: prefX, y: prefY };
}

export function overlaps(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const minDist = a.size / 2 + b.size / 2;
  return dx * dx + dy * dy < minDist * minDist;
}
