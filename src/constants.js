export const TILE = 32;
export const COLS = 20;
export const ROWS = 15;
export const WIDTH = COLS * TILE;   // 640
export const HEIGHT = ROWS * TILE;  // 480

export const PLAYER_SIZE    = 20;
export const PLAYER_SPEED   = 130;   // px/s
export const PLAYER_HP      = 3;
export const PLAYER_LIVES   = 3;
export const FIRE_RATE      = 0.22;  // s between shots
export const RESPAWN_TIME   = 5;     // s downed before respawn
export const INVINCIBLE_TIME = 0.8;  // s after taking a hit

export const BULLET_SIZE    = 6;
export const BULLET_SPEED   = 320;  // px/s

export const ENEMY_SIZE     = 18;
export const ENEMY_SPEED    = 65;   // px/s

export const COIN_RADIUS         = 6;
export const COIN_DROP_RATE      = 0.4;   // probability per kill
export const COIN_LIFETIME       = 8;     // seconds before a coin disappears
export const COIN_FLASH_THRESHOLD = 2;    // seconds remaining when flashing starts

export const WAVES_PER_LEVEL      = 3;    // waves to clear before room ends
export const CLEAR_DISPLAY_TIME   = 1.8;  // seconds the "level clear" banner shows
export const DOOR_INDICATOR_TIME  = 2.2;  // seconds door arrows flash at room start
