import { COIN_LIFETIME, COIN_FLASH_THRESHOLD } from './constants.js';

// ── Drop catalogue ───────────────────────────────────────────────────────────
// instant:true  → consumed immediately, effect applied by game.js
// duration      → seconds the timed buff lasts (falsy = not a timed buff)
// rarity weight: common 10 / uncommon 5 / rare 2 / veryrare 1
export const DROP_POOL = [
  { id: 'rapid_fire',  label: 'RAPID',  color: '#ff6600', rarity: 'common',   duration: 15  },
  { id: 'spread',      label: 'SPRD',   color: '#44ff66', rarity: 'common',   duration: 20  },
  { id: 'pierce',      label: 'PERC',   color: '#6699ff', rarity: 'common',   duration: 20  },
  { id: 'speed_boost', label: 'SPEED',  color: '#ffff00', rarity: 'common',   duration: 15  },
  { id: 'coin_magnet', label: 'MGNT',   color: '#ffd700', rarity: 'common',   duration: 15  },
  { id: 'shield',      label: 'SHLD',   color: '#66ffff', rarity: 'common',   duration: null },  // lasts until hit
  { id: 'omni',        label: 'OMNI',   color: '#ff44ff', rarity: 'uncommon', duration: 10  },
  { id: 'teleport',    label: 'WARP',   color: '#aa88ff', rarity: 'rare',     instant: true },
  { id: 'extra_life',  label: 'LIFE',   color: '#ff4444', rarity: 'rare',     instant: true },
  { id: 'clear',       label: 'BOOM',   color: '#ffffff', rarity: 'veryrare', instant: true },
];

const RARITY_WEIGHT = { common: 10, uncommon: 5, rare: 2, veryrare: 1 };
const TOTAL_WEIGHT  = DROP_POOL.reduce((s, d) => s + RARITY_WEIGHT[d.rarity], 0);

export function pickRandomDrop() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const def of DROP_POOL) {
    r -= RARITY_WEIGHT[def.rarity];
    if (r <= 0) return def;
  }
  return DROP_POOL[0];
}

// ── Drop class ───────────────────────────────────────────────────────────────
const DROP_SIZE    = 22;   // visual diamond half-diagonal
const DROP_RADIUS  = 14;   // collision radius (used as .size / 2 by overlaps())

export class Drop {
  constructor(x, y, def) {
    this.x        = x;
    this.y        = y;
    this.def      = def;
    this.size     = DROP_RADIUS * 2;   // for overlaps()
    this.lifetime = COIN_LIFETIME;
    this.dead     = false;
  }

  update(dt) {
    this.lifetime -= dt;
    if (this.lifetime <= 0) this.dead = true;
  }

  draw(ctx) {
    if (this.dead) return;

    // Flash when about to expire (same rhythm as coins)
    if (this.lifetime < COIN_FLASH_THRESHOLD && Math.floor(this.lifetime * 6) % 2 === 0) return;

    const s = DROP_SIZE * 0.55;   // half-side of the rotated square

    // Diamond body
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = this.def.color;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.restore();

    ctx.fillStyle   = '#000000cc';
    ctx.font        = 'bold 8px monospace';
    ctx.textAlign   = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.def.label, this.x, this.y);
    ctx.textBaseline = 'alphabetic';
  }
}
