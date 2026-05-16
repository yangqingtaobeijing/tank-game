import { Direction, EnemyType, Tile, PowerUpType } from './types';
import { TILE_SIZE } from './constants';

const C = {
  bg: '#636363',
  black: '#000000',
  white: '#FFFFFF',
  yellow: '#FCE4A8',
  red: '#BC0000',
  darkRed: '#880000',
  green: '#00A800',
  darkGreen: '#005800',
  brick: '#B53120',
  brickDark: '#6B1C0E',
  steel: '#FFFFFF',
  steelDark: '#9C9C9C',
  water: '#0058F8',
  waterLight: '#3898F8',
  tree: '#00A800',
  treeDark: '#005800',
  ice: '#BCD8F8',
  eagle: '#FFFFFF',
  eagleDark: '#9C9C9C',
  playerYellow: '#FCE4A8',
  playerDark: '#B87800',
  enemyGray: '#9C9C9C',
  enemyDark: '#636363',
  enemyRed: '#BC0000',
  enemyGreen: '#00A800',
  enemyYellow: '#FCE4A8',
};

// Draw a filled rect at pixel coordinates
function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

// Draw a single "pixel" (2x2 actual pixels for chunky look)
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size = 2) {
  px(ctx, x * size, y * size, size, size, color);
}

// ======================== TANK SPRITES ========================

// Tank sprite pattern: 16x16 pixel grid, each "pixel" is 2x2 screen pixels = 32x32
const TANK_UP: string[][] = [
  ['.','.',  'B','.','.','.','.','.','.','.','.','.','.','B','.','.'],
  ['.','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','.'],
  ['.','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','.'],
  ['B','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','B'],
  ['B','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','B'],
  ['B','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','B'],
  ['B','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','B'],
  ['B','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','B'],
  ['B','B',  'B','.','.','.','.','B','B','.','.','.','.','B','B','B'],
  ['.','B',  'B','.','.','.','.','.','.','.','.','.','.','B','B','.'],
  ['.','B',  'B','.','.','.','.','.','.','.','.','.','.','B','B','.'],
  ['B','B',  'B','.','.','.','.','.','.','.','.','.','.','B','B','B'],
  ['B','B',  'B','.','.','.','.','.','.','.','.','.','.','B','B','B'],
  ['B','B',  'B','.','.','.','.','.','.','.','.','.','.','B','B','B'],
  ['.','B',  'B','.','.','.','.','.','.','.','.','.','.','B','B','.'],
  ['.','.',  'B','.','.','.','.','.','.','.','.','.','.','B','.','.'],
];

function rotatePattern(pattern: string[][], dir: Direction): string[][] {
  const size = pattern.length;
  if (dir === Direction.Up) return pattern;
  if (dir === Direction.Down) {
    return pattern.map(row => [...row].reverse()).reverse();
  }
  if (dir === Direction.Left) {
    const result: string[][] = [];
    for (let i = 0; i < size; i++) {
      result[i] = [];
      for (let j = 0; j < size; j++) {
        result[i][j] = pattern[j][size - 1 - i];
      }
    }
    return result;
  }
  // Right
  const result: string[][] = [];
  for (let i = 0; i < size; i++) {
    result[i] = [];
    for (let j = 0; j < size; j++) {
      result[i][j] = pattern[size - 1 - j][i];
    }
  }
  return result;
}

function drawTankPattern(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  dir: Direction,
  primary: string, secondary: string,
  animFrame: number,
  flash: boolean,
) {
  const pattern = rotatePattern(TANK_UP, dir);
  const pxSize = 2;
  const offset = animFrame % 2 === 0 ? 0 : 1;

  for (let r = 0; r < pattern.length; r++) {
    for (let c = 0; c < pattern[r].length; c++) {
      if (pattern[r][c] === 'B') {
        // Alternating track animation
        const isTrack = c < 3 || c > 12;
        const color = (isTrack && ((r + offset) % 2 === 0)) ? secondary : primary;
        ctx.fillStyle = flash ? '#FFFFFF' : color;
        ctx.fillRect(x + c * pxSize, y + r * pxSize, pxSize, pxSize);
      }
    }
  }
  // Gun barrel
  const gunColor = flash ? '#FFFFFF' : secondary;
  if (dir === Direction.Up) {
    px(ctx, x + 7 * pxSize, y - pxSize, 2 * pxSize, pxSize, gunColor);
  } else if (dir === Direction.Down) {
    px(ctx, x + 7 * pxSize, y + 16 * pxSize, 2 * pxSize, pxSize, gunColor);
  } else if (dir === Direction.Left) {
    px(ctx, x - pxSize, y + 7 * pxSize, pxSize, 2 * pxSize, gunColor);
  } else {
    px(ctx, x + 16 * pxSize, y + 7 * pxSize, pxSize, 2 * pxSize, gunColor);
  }
}

export function drawPlayerTank(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  dir: Direction, level: number,
  animFrame: number, flash: boolean,
) {
  const colors: [string, string][] = [
    [C.playerYellow, C.playerDark],     // level 0
    ['#88FF88', '#008800'],              // level 1
    ['#8888FF', '#000088'],              // level 2
    ['#FF8888', '#880000'],              // level 3
  ];
  const [primary, secondary] = colors[Math.min(level, 3)];
  drawTankPattern(ctx, x, y, dir, primary, secondary, animFrame, flash);
}

export function drawEnemyTank(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  dir: Direction, type: EnemyType,
  animFrame: number, flash: boolean, hasPowerUp: boolean,
) {
  const colors: [string, string][] = [
    [C.enemyGray, C.enemyDark],         // basic
    [C.enemyDark, '#404040'],           // fast
    [C.enemyGreen, C.darkGreen],        // armor
    [C.enemyYellow, C.playerDark],      // power
  ];
  let [primary, secondary] = colors[type];
  if (hasPowerUp) {
    primary = C.enemyRed;
    secondary = C.darkRed;
  }
  drawTankPattern(ctx, x, y, dir, primary, secondary, animFrame, flash);
}

// ======================== TILE SPRITES ========================

export function drawTile(ctx: CanvasRenderingContext2D, col: number, row: number, tile: Tile) {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const s = TILE_SIZE;
  const h = s / 2;

  switch (tile) {
    case Tile.Brick:
      ctx.fillStyle = C.brick;
      ctx.fillRect(x, y, s, s);
      // Brick lines
      ctx.fillStyle = C.brickDark;
      ctx.fillRect(x, y + h - 1, s, 1);
      ctx.fillRect(x + h, y, 1, h);
      ctx.fillRect(x, y + h, 1, h);
      ctx.fillRect(x + h - 1, y + h, 1, h);
      break;

    case Tile.Steel:
      ctx.fillStyle = C.steelDark;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = C.steel;
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = C.steelDark;
      ctx.fillRect(x + 4, y + 4, s - 8, s - 8);
      ctx.fillStyle = C.steel;
      ctx.fillRect(x + 6, y + 6, s - 12, s - 12);
      break;

    case Tile.Tree:
      ctx.fillStyle = C.tree;
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          const ox = x + i * 8 + ((i + j) % 2) * 4;
          const oy = y + j * 8;
          ctx.fillRect(ox, oy, 8, 8);
        }
      }
      ctx.fillStyle = C.treeDark;
      ctx.fillRect(x + 8, y, 8, 8);
      ctx.fillRect(x + 16, y + 16, 8, 8);
      ctx.fillRect(x, y + 24, 8, 8);
      break;

    case Tile.Water:
      ctx.fillStyle = C.water;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = C.waterLight;
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(x + i * 12 + 2, y + 8, 8, 2);
        ctx.fillRect(x + i * 12 + 6, y + 20, 8, 2);
      }
      break;

    case Tile.Ice:
      ctx.fillStyle = C.ice;
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x + 4, y + 4, 6, 2);
      ctx.fillRect(x + 18, y + 14, 8, 2);
      ctx.fillRect(x + 10, y + 24, 4, 2);
      break;

    case Tile.Eagle:
      ctx.fillStyle = C.eagle;
      ctx.fillRect(x + 8, y + 4, 16, 24);
      ctx.fillStyle = C.eagleDark;
      ctx.fillRect(x + 10, y + 6, 12, 20);
      ctx.fillStyle = C.eagle;
      ctx.fillRect(x + 12, y + 8, 8, 16);
      // Star shape
      ctx.fillStyle = C.black;
      ctx.fillRect(x + 14, y + 10, 4, 12);
      ctx.fillRect(x + 10, y + 14, 12, 4);
      break;

    case Tile.EagleDestroyed:
      ctx.fillStyle = C.brickDark;
      ctx.fillRect(x + 4, y + 8, 24, 20);
      ctx.fillStyle = C.red;
      ctx.fillRect(x + 8, y + 12, 16, 12);
      ctx.fillStyle = C.black;
      ctx.fillRect(x + 12, y + 14, 8, 8);
      break;
  }
}

// ======================== POWER-UP SPRITES ========================

export function drawPowerUp(ctx: CanvasRenderingContext2D, x: number, y: number, type: PowerUpType, flash: boolean) {
  if (flash) {
    // Blink effect - skip drawing every other call
    return;
  }
  const s = TILE_SIZE;
  ctx.fillStyle = C.red;
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = C.white;
  ctx.fillRect(x + 2, y + 2, s - 4, s - 4);

  ctx.fillStyle = C.red;
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = ['★', '♦', '✦', '◆', '▣', '◈'];
  ctx.fillText(labels[type], x + s / 2, y + s / 2);
}

// ======================== EXPLOSION SPRITE ========================

export function drawExplosion(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number) {
  const sizes = [16, 32, 48, 48, 32];
  const s = sizes[Math.min(frame, sizes.length - 1)];
  const cx = x + TILE_SIZE / 2;
  const cy = y + TILE_SIZE / 2;

  ctx.fillStyle = '#FF8800';
  ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
  ctx.fillStyle = '#FFCC00';
  ctx.fillRect(cx - s / 3, cy - s / 3, s * 2 / 3, s * 2 / 3);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(cx - s / 6, cy - s / 6, s / 3, s / 3);
}

// ======================== SHIELD SPRITE ========================

export function drawShield(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number) {
  if (frame % 4 < 2) return; // blink
  const cx = x + TILE_SIZE / 2;
  const cy = y + TILE_SIZE / 2;
  const r = TILE_SIZE / 2 + 2;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#88CCFF';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
  ctx.stroke();
}
