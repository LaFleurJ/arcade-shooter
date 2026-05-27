import { WIDTH, HEIGHT } from './constants.js';
import { wasJustPressed } from './input.js';
import { audio } from './audio.js';

// ── Permanent upgrade catalogue (modest, cumulative stat increases only) ─────
// Dramatic abilities (spread, pierce, omni, etc.) are temporary in-room drops.
export const UPGRADE_POOL = [
  {
    id:   'larger_bullets',
    name: 'Big Bullets',
    desc: 'Bullet size +2 (stacks)',
    cost: 5,
    apply: p => { p.bulletSizeBonus += 2; },
  },
  {
    id:   'max_hp',
    name: 'Max HP+',
    desc: 'Max HP +1, restore to new max',
    cost: 8,
    apply: p => { p.maxHp++; p.hp = p.maxHp; },
  },
  {
    id:   'extra_life',
    name: 'Extra Life',
    desc: '+1 life',
    cost: 10,
    apply: p => { p.lives += 1; },
  },
  {
    id:   'steady_aim',
    name: 'Steady Aim',
    desc: 'Slightly faster fire rate',
    cost: 4,
    apply: p => { p.fireRateMult = Math.max(0.5, p.fireRateMult - 0.08); },
  },
  {
    id:   'quick_feet',
    name: 'Quick Feet',
    desc: 'Slightly faster movement',
    cost: 5,
    apply: p => { p.speedBonus += 10; },
  },
  {
    id:   'strong_arms',
    name: 'Strong Arms',
    desc: 'Slightly faster bullets',
    cost: 3,
    apply: p => { p.bulletSpeedBonus += 50; },
  },
];

// ── Layout constants ─────────────────────────────────────────────────────────
const CARD_W    = 124;
const CARD_H    = 194;
const CARD_GAP  = 14;
const CARDS_Y   = 108;
const NUM_ITEMS = 4;
const AUTO_TIME = 20;

// ── Shop class ───────────────────────────────────────────────────────────────
export class Shop {
  constructor(players, startCoins, level) {
    this.players   = players;
    this.coins     = startCoins;
    this.level     = level;
    this.autoTimer = AUTO_TIME;

    this.items = [...UPGRADE_POOL]
      .sort(() => Math.random() - 0.5)
      .slice(0, NUM_ITEMS);

    this.cursors = [0, 0];
    this.done    = [false, false];
  }

  get allDone() { return this.done[0] && this.done[1]; }

  update(dt) {
    this.autoTimer -= dt;
    if (this.autoTimer <= 0 || this.allDone) return true;

    this._handlePlayer(0, 'KeyA', 'KeyD', 'KeyW', 'KeyS');
    this._handlePlayer(1, 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown');

    return false;
  }

  _handlePlayer(idx, left, right, buy, skip) {
    if (this.done[idx]) return;
    if (wasJustPressed(left))  this.cursors[idx] = Math.max(0, this.cursors[idx] - 1);
    if (wasJustPressed(right)) this.cursors[idx] = Math.min(this.items.length - 1, this.cursors[idx] + 1);
    if (wasJustPressed(buy))   this._tryBuy(idx);
    if (wasJustPressed(skip))  this.done[idx] = true;
  }

  _tryBuy(playerIdx) {
    const item = this.items[this.cursors[playerIdx]];
    if (!item || this.coins < item.cost) return;
    this.coins -= item.cost;
    item.apply(this.players[playerIdx]);
    this.done[playerIdx] = true;
    audio.playBuy();
  }

  // ── Drawing ─────────────────────────────────────────────────────────────────

  draw(ctx) {
    ctx.fillStyle = '#000000cc';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd700';
    ctx.font      = 'bold 22px monospace';
    ctx.fillText(`LEVEL ${this.level} COMPLETE — SHOP`, WIDTH / 2, 38);

    ctx.fillStyle = '#ffffff';
    ctx.font      = '15px monospace';
    ctx.fillText(`Coins available: ${this.coins}`, WIDTH / 2, 62);

    const barW = 180, barX = WIDTH / 2 - barW / 2;
    ctx.fillStyle = '#333';
    ctx.fillRect(barX, 74, barW, 5);
    ctx.fillStyle = this.autoTimer < 5 ? '#ff4444' : '#44cc88';
    ctx.fillRect(barX, 74, barW * (this.autoTimer / AUTO_TIME), 5);

    const totalW = NUM_ITEMS * CARD_W + (NUM_ITEMS - 1) * CARD_GAP;
    const startX = Math.round((WIDTH - totalW) / 2);
    this.items.forEach((item, i) => {
      this._drawCard(ctx, item, i, startX + i * (CARD_W + CARD_GAP), CARDS_Y);
    });

    this._drawStrip(ctx);
  }

  _drawCard(ctx, item, idx, x, y) {
    const p0here    = this.cursors[0] === idx && !this.done[0];
    const p1here    = this.cursors[1] === idx && !this.done[1];
    const canAfford = this.coins >= item.cost;

    ctx.fillStyle = canAfford ? '#252535' : '#161620';
    ctx.fillRect(x, y, CARD_W, CARD_H);

    if (p0here) {
      ctx.strokeStyle = '#4488ff'; ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, y + 1.5, CARD_W - 3, CARD_H - 3);
    }
    if (p1here) {
      ctx.strokeStyle = '#ff8844'; ctx.lineWidth = 3;
      const i = p0here ? 5 : 1.5;
      ctx.strokeRect(x + i, y + i, CARD_W - i * 2, CARD_H - i * 2);
    }

    ctx.fillStyle = canAfford ? '#ffffff' : '#555566';
    ctx.font      = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, x + CARD_W / 2, y + 28);

    ctx.fillStyle = canAfford ? '#ffd700' : '#443300';
    ctx.font      = '13px monospace';
    ctx.fillText(`${item.cost} coins`, x + CARD_W / 2, y + 50);

    ctx.fillStyle = canAfford ? '#9999bb' : '#3a3a4a';
    ctx.font      = '11px monospace';
    this._wrapText(ctx, item.desc, x + CARD_W / 2, y + 78, 13, 15);

    if (!canAfford) {
      ctx.fillStyle = '#882222';
      ctx.font      = 'bold 10px monospace';
      ctx.fillText('NOT ENOUGH', x + CARD_W / 2, y + CARD_H - 18);
      ctx.fillText('COINS', x + CARD_W / 2, y + CARD_H - 5);
    }
  }

  _wrapText(ctx, text, cx, y, maxChars, lineH) {
    const words = text.split(' ');
    let line = '';
    for (const word of words) {
      if ((line + word).length > maxChars) {
        ctx.fillText(line.trim(), cx, y);
        line = word + ' '; y += lineH;
      } else {
        line += word + ' ';
      }
    }
    if (line.trim()) ctx.fillText(line.trim(), cx, y);
  }

  _drawStrip(ctx) {
    const y = CARDS_Y + CARD_H + 22;
    ctx.font = '12px monospace';

    ctx.textAlign = 'left';
    ctx.fillStyle = this.done[0] ? '#44aa44' : '#4488ff';
    ctx.fillText(this.done[0] ? '✓  P1 DONE' : 'P1:  A/D move   W buy   S skip', 16, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = this.done[1] ? '#44aa44' : '#ff8844';
    ctx.fillText(this.done[1] ? 'P2 DONE  ✓' : 'skip ↓   buy ↑   move ←/→   P2', WIDTH - 16, y);
  }
}
