// Grid and tile sizes
export const TILE_SIZE = 32;
export const GRID_COLS = 13;
export const GRID_ROWS = 13;
export const MAP_WIDTH = GRID_COLS * TILE_SIZE;  // 416
export const MAP_HEIGHT = GRID_ROWS * TILE_SIZE; // 416

// Sidebar
export const SIDEBAR_WIDTH = 64;
export const CANVAS_WIDTH = MAP_WIDTH + SIDEBAR_WIDTH; // 480
export const CANVAS_HEIGHT = MAP_HEIGHT;               // 416

// Tank
export const TANK_SIZE = TILE_SIZE; // tanks are 1 tile
export const PLAYER_SPEED = 2;
export const ENEMY_SPEED_SLOW = 1;
export const ENEMY_SPEED_MEDIUM = 1.5;
export const ENEMY_SPEED_FAST = 2.5;

// Bullet
export const BULLET_SIZE = 4;
export const BULLET_SPEED_SLOW = 3;
export const BULLET_SPEED_FAST = 5;
export const BULLET_SPEED_PLAYER = 4;
export const MAX_PLAYER_BULLETS = 1;
export const MAX_PLAYER_BULLETS_UPGRADED = 2;

// Timing (ms)
export const POWERUP_DURATION = 10000;
export const SHIELD_DURATION = 10000;
export const SHOVEL_DURATION = 15000;
export const FREEZE_DURATION = 10000;
export const SPAWN_FLASH_DURATION = 1500;
export const STAGE_INTRO_DURATION = 2000;

// Enemies
export const MAX_ENEMIES_ON_SCREEN = 4;
export const TOTAL_ENEMIES_PER_STAGE = 20;
export const ENEMY_SPAWN_INTERVAL = 3000;

// Spawn points (grid coords)
export const PLAYER1_SPAWN = { x: 4, y: 12 };
export const PLAYER2_SPAWN = { x: 8, y: 12 };
export const ENEMY_SPAWNS = [
  { x: 0, y: 0 },
  { x: 6, y: 0 },
  { x: 12, y: 0 },
];

// Eagle position
export const EAGLE_POS = { x: 6, y: 12 };

// Scoring
export const SCORE_NORMAL = 100;
export const SCORE_FAST = 200;
export const SCORE_ARMOR = 300;
export const SCORE_POWER = 400;

// Colors (NES palette)
export const COLOR_BG = '#636363';
export const COLOR_BLACK = '#000000';
export const COLOR_WHITE = '#FFFFFF';
export const COLOR_YELLOW = '#FCE4A8';
export const COLOR_RED = '#BC0000';
export const COLOR_GREEN = '#00A800';
export const COLOR_BRICK = '#B53120';
export const COLOR_STEEL = '#FFFFFF';
export const COLOR_WATER = '#0058F8';
export const COLOR_TREE = '#00A800';
export const COLOR_ICE = '#BCD8F8';
export const COLOR_EAGLE = '#FFFFFF';
export const COLOR_POWERUP = '#BC0000';
export const COLOR_SIDEBAR_BG = '#636363';
