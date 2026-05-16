import { EnemyType, Tile as T } from './types';

const _ = T.Empty;
const B = T.Brick;
const S = T.Steel;
const TR = T.Tree;
const W = T.Water;
const I = T.Ice;
const E = T.Eagle;

// Each level: { enemies: EnemyType[], map: 13x13 grid }
// Map is the terrain around the player area (bottom 2 rows are mostly empty for spawning)

function makeLevel(enemies: EnemyType[], partial: number[][]): { enemies: EnemyType[], map: number[][] } {
  // Create full 13x13 map, default empty, with eagle at (6,12)
  const map: number[][] = Array.from({ length: 13 }, () => Array(13).fill(T.Empty));
  // Place eagle
  map[12][6] = T.Eagle;
  // Apply partial overrides
  for (let r = 0; r < partial.length; r++) {
    for (let c = 0; c < partial[r].length; c++) {
      if (partial[r][c] !== T.Empty) {
        map[r][c] = partial[r][c];
      }
    }
  }
  return { enemies, map };
}

const BT = EnemyType.Basic;
const FT = EnemyType.Fast;
const AT = EnemyType.Armor;
const PT = EnemyType.Power;

// Level 1
const level1 = makeLevel(
  [BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, FT, FT, FT, FT],
  [
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, B, B, _, B, B, _, _, B, B, _, _],
    [_, _, B, B, _, B, B, _, _, B, B, _, _],
    [_, _, B, B, _, B, B, _, _, B, B, _, _],
    [_, _, B, B, _, B, B, _, _, B, B, _, _],
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
  ]
);

// Level 2
const level2 = makeLevel(
  [BT, BT, BT, BT, BT, BT, BT, BT, BT, BT, FT, FT, FT, FT, FT, FT, AT, AT, AT, AT],
  [
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, B, B, B, B, _, B, B, B, B, _, _],
    [_, _, B, B, B, B, _, B, B, B, B, _, _],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [B, B, _, B, B, _, B, _, B, B, _, B, B],
    [_, _, _, B, B, _, B, _, B, B, _, _, _],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [_, _, B, B, B, B, _, B, B, B, B, _, _],
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
  ]
);

// Level 3
const level3 = makeLevel(
  [BT, BT, BT, BT, BT, BT, FT, FT, FT, FT, AT, AT, AT, AT, PT, PT, PT, BT, BT, BT],
  [
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [_, B, B, _, B, B, _, B, B, _, B, B, _],
    [_, B, B, _, B, B, _, B, B, _, B, B, _],
    [_, B, B, _, B, B, _, B, B, _, B, B, _],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [B, B, _, S, S, _, B, _, S, S, _, B, B],
    [_, _, _, S, S, _, B, _, S, S, _, _, _],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [_, B, B, _, B, B, _, B, B, _, B, B, _],
    [_, B, B, _, B, B, _, B, B, _, B, B, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
  ]
);

// Level 4
const level4 = makeLevel(
  [BT, BT, BT, BT, BT, BT, BT, BT, FT, FT, FT, FT, AT, AT, AT, AT, PT, PT, BT, BT],
  [
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, B, B, _, W, W, W, _, B, B, _, _],
    [_, _, B, B, _, W, W, W, _, B, B, _, _],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [B, B, _, _, B, B, _, B, B, _, _, B, B],
    [B, B, _, _, B, B, _, B, B, _, _, B, B],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [_, _, B, B, _, _, _, _, _, B, B, _, _],
    [_, _, B, B, _, B, B, _, _, B, B, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
  ]
);

// Level 5
const level5 = makeLevel(
  [BT, BT, BT, BT, FT, FT, FT, FT, AT, AT, AT, AT, PT, PT, PT, BT, BT, BT, BT, BT],
  [
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [_, S, S, _, B, B, _, B, B, _, S, S, _],
    [_, S, S, _, B, B, _, B, B, _, S, S, _],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [_, _, B, B, _, I, I, I, _, B, B, _, _],
    [_, _, B, B, _, I, I, I, _, B, B, _, _],
    [_, _, _, _, _, _, _, _, _, _, _, _, _],
    [B, B, _, _, B, B, _, B, B, _, _, B, B],
    [_, _, _, _, B, B, _, B, B, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
    [_, _, _, _, _, B, B, _, _, _, _, _, _],
  ]
);

// Generate levels 6-35 by remixing earlier layouts with harder enemy configs
function generateLaterLevels(): ReturnType<typeof makeLevel>[] {
  const templates = [level1, level2, level3, level4, level5];
  const levels: ReturnType<typeof makeLevel>[] = [level1, level2, level3, level4, level5];

  for (let i = 5; i < 35; i++) {
    const template = templates[i % templates.length];
    const hardFactor = Math.floor(i / 5); // 1-6

    // Build harder enemy list
    const enemies: EnemyType[] = [];
    const numArmor = Math.min(4 + hardFactor, 10);
    const numPower = Math.min(1 + Math.floor(hardFactor / 2), 4);
    const numFast = Math.min(3 + hardFactor, 8);
    const numBasic = 20 - numArmor - numPower - numFast;

    for (let j = 0; j < numBasic; j++) enemies.push(BT);
    for (let j = 0; j < numFast; j++) enemies.push(FT);
    for (let j = 0; j < numArmor; j++) enemies.push(AT);
    for (let j = 0; j < numPower; j++) enemies.push(PT);

    // Shuffle enemies
    for (let j = enemies.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [enemies[j], enemies[k]] = [enemies[k], enemies[j]];
    }

    levels.push(makeLevel(enemies, template.map));
  }
  return levels;
}

export const LEVELS = generateLaterLevels();
