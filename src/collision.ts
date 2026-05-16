import { Rect, Tile, Direction, Bullet } from './types';
import { TILE_SIZE, GRID_COLS, GRID_ROWS } from './constants';

export function rectOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function getTileAt(map: Tile[][], gx: number, gy: number): Tile {
  if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) return Tile.Steel;
  return map[gy][gx];
}

// Check if a tank-sized rect can move in the given direction
export function canMove(
  x: number, y: number, dir: Direction, speed: number,
  map: Tile[][], tankSize: number,
  allTanks: { x: number; y: number; alive: boolean; spawnTimer: number }[],
  selfIndex: number,
): boolean {
  let nx = x;
  let ny = y;

  switch (dir) {
    case Direction.Up: ny -= speed; break;
    case Direction.Down: ny += speed; break;
    case Direction.Left: nx -= speed; break;
    case Direction.Right: nx += speed; break;
  }

  // Boundary check
  if (nx < 0 || ny < 0 || nx + tankSize > GRID_COLS * TILE_SIZE || ny + tankSize > GRID_ROWS * TILE_SIZE) {
    return false;
  }

  // Tile collision
  const left = Math.floor(nx / TILE_SIZE);
  const top = Math.floor(ny / TILE_SIZE);
  const right = Math.floor((nx + tankSize - 1) / TILE_SIZE);
  const bottom = Math.floor((ny + tankSize - 1) / TILE_SIZE);

  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) {
      const tile = getTileAt(map, c, r);
      if (tile === Tile.Brick || tile === Tile.Steel || tile === Tile.Water || tile === Tile.Eagle || tile === Tile.EagleDestroyed) {
        return false;
      }
    }
  }

  // Tank-tank collision
  const newRect: Rect = { x: nx, y: ny, w: tankSize, h: tankSize };
  for (let i = 0; i < allTanks.length; i++) {
    if (i === selfIndex) continue;
    const other = allTanks[i];
    if (!other.alive || other.spawnTimer > 0) continue;
    const otherRect: Rect = { x: other.x, y: other.y, w: tankSize, h: tankSize };
    if (rectOverlap(newRect, otherRect)) return false;
  }

  return true;
}

// Check bullet collision with map
export function bulletHitMap(bullet: Bullet, map: Tile[][]): boolean {
  const bx = bullet.x;
  const by = bullet.y;
  const bs = 4; // bullet size

  // Check all tiles the bullet overlaps
  const left = Math.floor(bx / TILE_SIZE);
  const top = Math.floor(by / TILE_SIZE);
  const right = Math.floor((bx + bs - 1) / TILE_SIZE);
  const bottom = Math.floor((by + bs - 1) / TILE_SIZE);

  let hit = false;
  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) {
      if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) {
        hit = true;
        continue;
      }
      const tile = map[r][c];
      if (tile === Tile.Brick) {
        map[r][c] = Tile.Empty;
        hit = true;
      } else if (tile === Tile.Steel) {
        if (bullet.power >= 1) {
          map[r][c] = Tile.Empty;
        }
        hit = true;
      } else if (tile === Tile.Eagle) {
        map[r][c] = Tile.EagleDestroyed;
        hit = true;
      }
    }
  }
  return hit;
}

// Check if bullet hits a tank
export function bulletHitTank(
  bullet: Bullet,
  tankX: number, tankY: number, tankSize: number,
): boolean {
  const bs = 4;
  return rectOverlap(
    { x: bullet.x, y: bullet.y, w: bs, h: bs },
    { x: tankX, y: tankY, w: tankSize, h: tankSize },
  );
}

// Check if two bullets collide
export function bulletHitBullet(a: Bullet, b: Bullet): boolean {
  const bs = 4;
  return rectOverlap(
    { x: a.x, y: a.y, w: bs, h: bs },
    { x: b.x, y: b.y, w: bs, h: bs },
  );
}

// Snap a position to grid (for turning)
export function snapToGrid(val: number): number {
  return Math.round(val / TILE_SIZE) * TILE_SIZE;
}
