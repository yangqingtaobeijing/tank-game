export enum Direction {
  Up = 0,
  Down = 1,
  Left = 2,
  Right = 3,
}

export enum Tile {
  Empty = 0,
  Brick = 1,
  Steel = 2,
  Tree = 3,
  Water = 4,
  Ice = 5,
  Eagle = 6,
  EagleDestroyed = 7,
}

export enum GameState {
  Menu = 'menu',
  ModeSelect = 'modeSelect',
  StageIntro = 'stageIntro',
  Playing = 'playing',
  Paused = 'paused',
  StageClear = 'stageClear',
  GameOver = 'gameOver',
  ScoreScreen = 'scoreScreen',
}

export enum EnemyType {
  Basic = 0,
  Fast = 1,
  Armor = 2,
  Power = 3,
}

export enum PowerUpType {
  Star = 0,       // upgrade player
  Tank = 1,       // extra life
  Grenade = 2,    // destroy all enemies
  Helmet = 3,     // shield
  Shovel = 4,     // fortify base
  Clock = 5,      // freeze enemies
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Bullet {
  x: number;
  y: number;
  dir: Direction;
  speed: number;
  isPlayer: boolean;
  power: number; // 0=normal, 1=can destroy steel
  alive: boolean;
}

export interface Tank {
  x: number;
  y: number;
  dir: Direction;
  speed: number;
  alive: boolean;
  animFrame: number;
  spawnTimer: number;
  shieldTimer: number;
  flash: boolean;
}

export interface Player extends Tank {
  lives: number;
  level: number; // 0-3 upgrade level
  bulletSpeed: number;
  maxBullets: number;
  bulletPower: number;
  score: number;
  killCounts: number[];
}

export interface Enemy extends Tank {
  type: EnemyType;
  hp: number;
  bulletSpeed: number;
  hasPowerUp: boolean;
  aiTimer: number;
  turnCooldown: number;
  shootCooldown: number;
  frozen: boolean;
  score: number;
}

export interface PowerUp {
  x: number;
  y: number;
  type: PowerUpType;
  alive: boolean;
  timer: number;
}

export interface LevelData {
  enemies: EnemyType[];
  map: number[][];
}

export interface StageStats {
  kills: number[]; // per enemy type
  totalScore: number;
}
