import { Game }               from './game.js';
import { WIDTH, HEIGHT }      from './constants.js';
import { clearJustPressed }   from './input.js';
import { audio }              from './audio.js';

const canvas    = document.getElementById('gameCanvas');
canvas.width    = WIDTH;
canvas.height   = HEIGHT;
const ctx       = canvas.getContext('2d');

const game = new Game();

// AudioContext must be created after a user gesture — start music on first keydown
document.addEventListener('keydown', () => audio.startMusic(), { once: true });

let lastTime = 0;

function loop(ts) {
  const dt = Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  game.update(dt);
  game.draw(ctx);
  clearJustPressed();                    // clear AFTER update so keys pressed between frames are still read
  requestAnimationFrame(loop);
}

requestAnimationFrame(ts => { lastTime = ts; requestAnimationFrame(loop); });
