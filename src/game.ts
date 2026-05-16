import {
  GameState, Direction, Tile, EnemyType, PowerUpType,
  Player, Enemy, Bullet, PowerUp, StageStats,
} from './types';
import {
  TILE_SIZE, GRID_COLS, GRID_ROWS, MAP_WIDTH, MAP_HEIGHT,
  SIDEBAR_WIDTH, CANVAS_WIDTH, CANVAS_HEIGHT,
  PLAYER_SPEED, PLAYER1_SPAWN, PLAYER2_SPAWN, ENEMY_SPAWNS,
  EAGLE_POS, MAX_ENEMIES_ON_SCREEN, TOTAL_ENEMIES_PER_STAGE,
  ENEMY_SPAWN_INTERVAL, BULLET_SPEED_PLAYER, MAX_PLAYER_BULLETS,
  BULLET_SIZE, BULLET_SPEED_SLOW, BULLET_SPEED_FAST,
  ENEMY_SPEED_SLOW, ENEMY_SPEED_MEDIUM, ENEMY_SPEED_FAST,
  POWERUP_DURATION, SHIELD_DURATION, SHOVEL_DURATION, FREEZE_DURATION,
  SPAWN_FLASH_DURATION, STAGE_INTRO_DURATION,
  SCORE_NORMAL, SCORE_FAST, SCORE_ARMOR, SCORE_POWER,
  MAX_PLAYER_BULLETS_UPGRADED,
} from './constants';
import { LEVELS } from './levels';
import { Input } from './input';
import { Audio } from './audio';
import {
  drawPlayerTank, drawEnemyTank, drawTile, drawPowerUp,
  drawExplosion, drawShield,
} from './sprites';
import {
  canMove, bulletHitMap, bulletHitTank, bulletHitBullet, snapToGrid,
} from './collision';

interface Explosion {
  x: number;
  y: number;
  frame: number;
  maxFrame: number;
  timer: number;
}

export class Game {
  private ctx: CanvasRenderingContext2D;
  private input: Input;
  private audio: Audio;
  private state: GameState = GameState.Menu;
  private twoPlayer = false;
  private stage = 0;
  private frame = 0;
  private menuSelection = 0;

  // Map
  private map: Tile[][] = [];

  // Entities
  private players: Player[] = [];
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];
  private powerUp: PowerUp | null = null;
  private explosions: Explosion[] = [];

  // Stage state
  private enemyQueue: EnemyType[] = [];
  private enemiesRemaining = 0;
  private spawnTimer = 0;
  private stageIntroTimer = 0;
  private stageClearTimer = 0;
  private gameOverTimer = 0;
  private gameOverShown = false;
  private enemySpawnIndex = 0;
  private freezeTimer = 0;
  private shovelTimer = 0;
  private stageStats: StageStats = { kills: [0, 0, 0, 0], totalScore: 0 };

  // High score
  private highScore = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.canvas.width = CANVAS_WIDTH;
    this.canvas.height = CANVAS_HEIGHT;
    this.input = new Input();
    this.audio = new Audio();
    this.loadHighScore();
  }

  start() {
    this.state = GameState.Menu;
    this.loop();
  }

  private loop = () => {
    this.update();
    this.render();
    this.input.clearJustPressed();
    requestAnimationFrame(this.loop);
  };

  // ======================== UPDATE ========================

  private update() {
    this.frame++;

    switch (this.state) {
      case GameState.Menu:
        this.updateMenu();
        break;
      case GameState.StageIntro:
        this.updateStageIntro();
        break;
      case GameState.Playing:
        this.updatePlaying();
        break;
      case GameState.Paused:
        if (this.input.pause) this.state = GameState.Playing;
        break;
      case GameState.StageClear:
        this.updateStageClear();
        break;
      case GameState.GameOver:
        this.updateGameOver();
        break;
    }
  }

  private updateMenu() {
    if (this.input.isJustPressed('ArrowUp') || this.input.isJustPressed('KeyW')) {
      this.menuSelection = 0;
      this.audio.menuSelect();
    }
    if (this.input.isJustPressed('ArrowDown') || this.input.isJustPressed('KeyS')) {
      this.menuSelection = 1;
      this.audio.menuSelect();
    }
    if (this.input.enter) {
      this.twoPlayer = this.menuSelection === 1;
      this.stage = 0;
      this.startStage();
    }
  }

  private updateStageIntro() {
    this.stageIntroTimer -= 16;
    if (this.stageIntroTimer <= 0) {
      this.state = GameState.Playing;
      this.audio.stageStart();
    }
  }

  private startStage() {
    this.state = GameState.StageIntro;
    this.stageIntroTimer = STAGE_INTRO_DURATION;

    // Load map
    const level = LEVELS[this.stage];
    this.map = level.map.map(row => [...row]);

    // Setup enemy queue
    this.enemyQueue = [...level.enemies];
    this.enemiesRemaining = this.enemyQueue.length;
    this.enemies = [];
    this.bullets = [];
    this.explosions = [];
    this.powerUp = null;
    this.spawnTimer = ENEMY_SPAWN_INTERVAL;
    this.enemySpawnIndex = 0;
    this.freezeTimer = 0;
    this.shovelTimer = 0;
    this.gameOverShown = false;
    this.stageStats = { kills: [0, 0, 0, 0], totalScore: 0 };

    // Setup players
    this.players = [];
    const p1 = this.createPlayer(PLAYER1_SPAWN.x * TILE_SIZE, PLAYER1_SPAWN.y * TILE_SIZE);
    this.players.push(p1);
    if (this.twoPlayer) {
      const p2 = this.createPlayer(PLAYER2_SPAWN.x * TILE_SIZE, PLAYER2_SPAWN.y * TILE_SIZE);
      this.players.push(p2);
    }
  }

  private createPlayer(x: number, y: number): Player {
    return {
      x, y, dir: Direction.Up,
      speed: PLAYER_SPEED,
      alive: true,
      animFrame: 0,
      spawnTimer: SPAWN_FLASH_DURATION,
      shieldTimer: SHIELD_DURATION,
      flash: false,
      lives: 3,
      level: 0,
      bulletSpeed: BULLET_SPEED_PLAYER,
      maxBullets: MAX_PLAYER_BULLETS,
      bulletPower: 0,
      score: 0,
      killCounts: [0, 0, 0, 0],
    };
  }

  private updatePlaying() {
    // Pause
    if (this.input.pause) {
      this.state = GameState.Paused;
      this.audio.pauseSound();
      return;
    }

    // Update spawn timers
    for (const p of this.players) {
      if (p.spawnTimer > 0) p.spawnTimer -= 16;
    }

    // Update freeze
    if (this.freezeTimer > 0) this.freezeTimer -= 16;

    // Update shovel
    if (this.shovelTimer > 0) {
      this.shovelTimer -= 16;
      if (this.shovelTimer <= 0) {
        this.fortifyEagle(false);
      }
    }

    // Spawn enemies
    this.updateEnemySpawning();

    // Update player input
    this.updatePlayerInput(0, this.input.p1Up, this.input.p1Down, this.input.p1Left, this.input.p1Right, this.input.p1Fire);
    if (this.twoPlayer && this.players.length > 1) {
      this.updatePlayerInput(1, this.input.p2Up, this.input.p2Down, this.input.p2Left, this.input.p2Right, this.input.p2Fire);
    }

    // Update enemies
    this.updateEnemies();

    // Update bullets
    this.updateBullets();

    // Update power-up
    this.updatePowerUp();

    // Update explosions
    this.updateExplosions();

    // Check win/lose
    this.checkWinLose();
  }

  private updateEnemySpawning() {
    if (this.enemyQueue.length === 0) return;
    if (this.enemies.filter(e => e.alive).length >= MAX_ENEMIES_ON_SCREEN) return;

    this.spawnTimer -= 16;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = ENEMY_SPAWN_INTERVAL;
      const type = this.enemyQueue.shift()!;
      this.spawnEnemy(type);
    }
  }

  private spawnEnemy(type: EnemyType) {
    // Pick spawn point
    const sp = ENEMY_SPAWNS[this.enemySpawnIndex % ENEMY_SPAWNS.length];
    this.enemySpawnIndex++;

    const hasPowerUp = type === EnemyType.Power;
    const speed = type === EnemyType.Fast ? ENEMY_SPEED_FAST :
                  type === EnemyType.Power ? ENEMY_SPEED_MEDIUM : ENEMY_SPEED_SLOW;
    const hp = type === EnemyType.Armor ? 4 : type === EnemyType.Power ? 2 : 1;
    const bulletSpeed = type === EnemyType.Power ? BULLET_SPEED_FAST : BULLET_SPEED_SLOW;

    this.enemies.push({
      x: sp.x * TILE_SIZE,
      y: sp.y * TILE_SIZE,
      dir: Direction.Down,
      speed,
      alive: true,
      animFrame: 0,
      spawnTimer: SPAWN_FLASH_DURATION,
      shieldTimer: 0,
      flash: false,
      type,
      hp,
      bulletSpeed,
      hasPowerUp,
      aiTimer: 0,
      turnCooldown: 0,
      shootCooldown: 0,
      frozen: false,
      score: [SCORE_NORMAL, SCORE_FAST, SCORE_ARMOR, SCORE_POWER][type],
    });
  }

  private updatePlayerInput(idx: number, up: boolean, down: boolean, left: boolean, right: boolean, fire: boolean) {
    const p = this.players[idx];
    if (!p || !p.alive || p.spawnTimer > 0) return;

    let dir: Direction | null = null;
    if (up) dir = Direction.Up;
    else if (down) dir = Direction.Down;
    else if (left) dir = Direction.Left;
    else if (right) dir = Direction.Right;

    if (dir !== null) {
      p.dir = dir;
      p.animFrame++;
      const allTanks = this.getAllTanks();
      if (canMove(p.x, p.y, dir, p.speed, this.map, TILE_SIZE, allTanks, idx)) {
        switch (dir) {
          case Direction.Up: p.y -= p.speed; break;
          case Direction.Down: p.y += p.speed; break;
          case Direction.Left: p.x -= p.speed; break;
          case Direction.Right: p.x += p.speed; break;
        }
      }
    }

    if (fire) {
      this.playerShoot(p);
    }
  }

  private playerShoot(p: Player) {
    const playerBullets = this.bullets.filter(b => b.isPlayer && b.alive).length;
    if (playerBullets >= p.maxBullets) return;

    const bx = p.x + TILE_SIZE / 2 - BULLET_SIZE / 2;
    const by = p.y + TILE_SIZE / 2 - BULLET_SIZE / 2;
    const offset = TILE_SIZE / 2;

    let sx = bx, sy = by;
    switch (p.dir) {
      case Direction.Up: sy = p.y - BULLET_SIZE; break;
      case Direction.Down: sy = p.y + TILE_SIZE; break;
      case Direction.Left: sx = p.x - BULLET_SIZE; break;
      case Direction.Right: sx = p.x + TILE_SIZE; break;
    }

    this.bullets.push({
      x: sx, y: sy, dir: p.dir,
      speed: p.bulletSpeed,
      isPlayer: true,
      power: p.bulletPower,
      alive: true,
    });
    this.audio.shoot();
  }

  private updateEnemies() {
    for (let enemyIndex = 0; enemyIndex < this.enemies.length; enemyIndex++) {
      const e = this.enemies[enemyIndex];
      if (!e.alive) continue;
      if (e.spawnTimer > 0) {
        e.spawnTimer -= 16;
        continue;
      }

      const frozen = this.freezeTimer > 0;
      if (frozen) continue;

      e.animFrame++;
      e.aiTimer += 16;

      // AI: decide direction
      if (e.turnCooldown > 0) {
        e.turnCooldown -= 16;
      }

      const allTanks = this.getAllTanks();

      // Try to move
      let moved = false;
      const selfIndex = this.players.length + enemyIndex;
      if (canMove(e.x, e.y, e.dir, e.speed, this.map, TILE_SIZE, allTanks, selfIndex)) {
        const nx = e.x + (e.dir === Direction.Right ? e.speed : e.dir === Direction.Left ? -e.speed : 0);
        const ny = e.y + (e.dir === Direction.Down ? e.speed : e.dir === Direction.Up ? -e.speed : 0);
        e.x = nx;
        e.y = ny;
        moved = true;
      }

      // Change direction if stuck or randomly
      if (!moved || (e.turnCooldown <= 0 && Math.random() < 0.02)) {
        e.turnCooldown = 500;
        // Prefer moving toward player/eagle
        const dirs = [Direction.Down, Direction.Left, Direction.Right, Direction.Up];
        if (Math.random() < 0.3) {
          // Move toward eagle
          const dx = EAGLE_POS.x * TILE_SIZE - e.x;
          const dy = EAGLE_POS.y * TILE_SIZE - e.y;
          if (Math.abs(dx) > Math.abs(dy)) {
            e.dir = dx > 0 ? Direction.Right : Direction.Left;
          } else {
            e.dir = dy > 0 ? Direction.Down : Direction.Up;
          }
        } else {
          e.dir = dirs[Math.floor(Math.random() * dirs.length)];
        }
      }

      // Shooting
      e.shootCooldown -= 16;
      if (e.shootCooldown <= 0 && Math.random() < 0.03) {
        e.shootCooldown = 1000 + Math.random() * 1000;
        this.enemyShoot(e);
      }
    }
  }

  private enemyShoot(e: Enemy) {
    const enemyBullets = this.bullets.filter(b => !b.isPlayer && b.alive).length;
    if (enemyBullets >= MAX_ENEMIES_ON_SCREEN) return; // allow 1 bullet per active enemy

    let sx = e.x + TILE_SIZE / 2 - BULLET_SIZE / 2;
    let sy = e.y + TILE_SIZE / 2 - BULLET_SIZE / 2;

    switch (e.dir) {
      case Direction.Up: sy = e.y - BULLET_SIZE; break;
      case Direction.Down: sy = e.y + TILE_SIZE; break;
      case Direction.Left: sx = e.x - BULLET_SIZE; break;
      case Direction.Right: sx = e.x + TILE_SIZE; break;
    }

    this.bullets.push({
      x: sx, y: sy, dir: e.dir,
      speed: e.bulletSpeed,
      isPlayer: false,
      power: 0,
      alive: true,
    });
    this.audio.shoot();
  }

  private updateBullets() {
    for (const b of this.bullets) {
      if (!b.alive) continue;

      // Move
      switch (b.dir) {
        case Direction.Up: b.y -= b.speed; break;
        case Direction.Down: b.y += b.speed; break;
        case Direction.Left: b.x -= b.speed; break;
        case Direction.Right: b.x += b.speed; break;
      }

      // Boundary
      if (b.x < 0 || b.y < 0 || b.x > MAP_WIDTH || b.y > MAP_HEIGHT) {
        b.alive = false;
        continue;
      }

      // Hit map
      if (bulletHitMap(b, this.map)) {
        b.alive = false;
        this.audio.hitWall();
        this.addExplosion(b.x, b.y, 5);
        continue;
      }

      // Player bullet hits enemies
      if (b.isPlayer) {
        for (const e of this.enemies) {
          if (!e.alive || e.spawnTimer > 0) continue;
          if (bulletHitTank(b, e.x, e.y, TILE_SIZE)) {
            b.alive = false;
            e.hp--;
            if (e.hp <= 0) {
              e.alive = false;
              this.addExplosion(e.x, e.y, 8);
              this.audio.explode();
              // Score
              const p = this.players[0];
              if (p) {
                p.score += e.score;
                p.killCounts[e.type]++;
              }
              this.stageStats.kills[e.type]++;
              this.stageStats.totalScore += e.score;
              this.enemiesRemaining--;

              // Drop power-up
              if (e.hasPowerUp) {
                this.spawnPowerUp();
              }
            } else {
              this.audio.hitWall();
            }
            break;
          }
        }
      } else {
        // Enemy bullet hits players
        for (const p of this.players) {
          if (!p.alive || p.spawnTimer > 0 || p.shieldTimer > 0) continue;
          if (bulletHitTank(b, p.x, p.y, TILE_SIZE)) {
            b.alive = false;
            this.playerHit(p);
            break;
          }
        }
      }

      // Bullet vs bullet
      for (const other of this.bullets) {
        if (other === b || !other.alive) continue;
        if (b.isPlayer !== other.isPlayer && bulletHitBullet(b, other)) {
          b.alive = false;
          other.alive = false;
        }
      }
    }

    // Clean up dead bullets
    this.bullets = this.bullets.filter(b => b.alive);
  }

  private playerHit(p: Player) {
    p.lives--;
    this.addExplosion(p.x, p.y, 8);
    this.audio.explode();

    if (p.lives <= 0) {
      p.alive = false;
    } else {
      // Respawn at correct spawn point
      const idx = this.players.indexOf(p);
      const spawn = idx === 1 ? PLAYER2_SPAWN : PLAYER1_SPAWN;
      p.x = spawn.x * TILE_SIZE;
      p.y = spawn.y * TILE_SIZE;
      p.dir = Direction.Up;
      p.level = 0;
      p.spawnTimer = SPAWN_FLASH_DURATION;
      p.shieldTimer = SHIELD_DURATION;
    }
  }

  private spawnPowerUp() {
    const types = [
      PowerUpType.Star, PowerUpType.Tank, PowerUpType.Grenade,
      PowerUpType.Helmet, PowerUpType.Shovel, PowerUpType.Clock,
    ];
    const type = types[Math.floor(Math.random() * types.length)];
    const x = Math.floor(Math.random() * (GRID_COLS - 1)) * TILE_SIZE;
    const y = Math.floor(Math.random() * (GRID_ROWS - 1)) * TILE_SIZE;

    this.powerUp = { x, y, type, alive: true, timer: POWERUP_DURATION };
  }

  private updatePowerUp() {
    if (!this.powerUp || !this.powerUp.alive) return;

    this.powerUp.timer -= 16;
    if (this.powerUp.timer <= 0) {
      this.powerUp = null;
      return;
    }

    // Check player pickup
    for (const p of this.players) {
      if (!p.alive || p.spawnTimer > 0) continue;
      const dx = Math.abs(p.x - this.powerUp.x);
      const dy = Math.abs(p.y - this.powerUp.y);
      if (dx < TILE_SIZE && dy < TILE_SIZE) {
        this.applyPowerUp(p, this.powerUp.type);
        this.powerUp = null;
        this.audio.powerUp();
        break;
      }
    }
  }

  private applyPowerUp(p: Player, type: PowerUpType) {
    switch (type) {
      case PowerUpType.Star:
        p.level = Math.min(p.level + 1, 3);
        if (p.level >= 1) p.bulletSpeed = BULLET_SPEED_FAST;
        if (p.level >= 2) p.maxBullets = MAX_PLAYER_BULLETS_UPGRADED;
        if (p.level >= 3) p.bulletPower = 1;
        break;
      case PowerUpType.Tank:
        p.lives++;
        this.audio.extraLife();
        break;
      case PowerUpType.Grenade:
        for (const e of this.enemies) {
          if (e.alive && e.spawnTimer <= 0) {
            e.alive = false;
            this.addExplosion(e.x, e.y, 8);
            p.score += e.score;
            p.killCounts[e.type]++;
            this.stageStats.kills[e.type]++;
            this.stageStats.totalScore += e.score;
            this.enemiesRemaining--;
          }
        }
        this.audio.explode();
        break;
      case PowerUpType.Helmet:
        p.shieldTimer = SHIELD_DURATION;
        break;
      case PowerUpType.Shovel:
        this.fortifyEagle(true);
        this.shovelTimer = SHOVEL_DURATION;
        break;
      case PowerUpType.Clock:
        this.freezeTimer = FREEZE_DURATION;
        break;
    }
  }

  private fortifyEagle(steel: boolean) {
    const ex = EAGLE_POS.x;
    const ey = EAGLE_POS.y;
    const tile = steel ? Tile.Steel : Tile.Brick;
    // Surround eagle with tiles
    const positions = [
      [ey - 1, ex - 1], [ey - 1, ex], [ey - 1, ex + 1],
      [ey, ex - 1], [ey, ex + 1],
    ];
    for (const [r, c] of positions) {
      if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
        if (this.map[r][c] !== Tile.Eagle && this.map[r][c] !== Tile.EagleDestroyed) {
          this.map[r][c] = tile;
        }
      }
    }
  }

  private updateExplosions() {
    for (const ex of this.explosions) {
      ex.timer -= 16;
      if (ex.timer <= 0) {
        ex.frame++;
        ex.timer = 50;
        if (ex.frame >= ex.maxFrame) {
          ex.frame = -1; // mark for removal
        }
      }
    }
    this.explosions = this.explosions.filter(e => e.frame >= 0);
  }

  private addExplosion(x: number, y: number, maxFrame: number) {
    this.explosions.push({ x, y, frame: 0, maxFrame, timer: 50 });
  }

  private checkWinLose() {
    // Check eagle
    const eagleTile = this.map[EAGLE_POS.y][EAGLE_POS.x];
    if (eagleTile === Tile.EagleDestroyed) {
      this.triggerGameOver();
      return;
    }

    // Check all players dead
    const allDead = this.players.every(p => !p.alive);
    if (allDead) {
      this.triggerGameOver();
      return;
    }

    // Check stage clear
    if (this.enemiesRemaining <= 0 && this.enemies.filter(e => e.alive).length === 0) {
      this.stageClearTimer = 2000;
      this.state = GameState.StageClear;
    }
  }

  private triggerGameOver() {
    if (!this.gameOverShown) {
      this.gameOverShown = true;
      this.gameOverTimer = 3000;
      this.audio.gameOver();
    }
    this.state = GameState.GameOver;
  }

  private updateStageClear() {
    this.stageClearTimer -= 16;
    if (this.stageClearTimer <= 0) {
      this.stage++;
      if (this.stage >= LEVELS.length) {
        this.stage = LEVELS.length - 1;
        this.state = GameState.Menu;
        return;
      }
      this.startStage();
    }
  }

  private updateGameOver() {
    this.gameOverTimer -= 16;
    if (this.gameOverTimer <= 0) {
      this.saveHighScore();
      this.state = GameState.Menu;
    }
  }

  private getAllTanks(): { x: number; y: number; alive: boolean; spawnTimer: number }[] {
    const tanks: { x: number; y: number; alive: boolean; spawnTimer: number }[] = [];
    for (const p of this.players) {
      tanks.push(p);
    }
    for (const e of this.enemies) {
      tanks.push(e);
    }
    return tanks;
  }

  private loadHighScore() {
    try {
      this.highScore = parseInt(localStorage.getItem('tank_highscore') || '0');
    } catch { this.highScore = 0; }
  }

  private saveHighScore() {
    try {
      const maxScore = Math.max(...this.players.map(p => p.score), this.highScore);
      if (maxScore > this.highScore) {
        this.highScore = maxScore;
        localStorage.setItem('tank_highscore', String(maxScore));
      }
    } catch {}
  }

  // ======================== RENDER ========================

  private render() {
    const ctx = this.ctx;
    ctx.fillStyle = '#636363';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    switch (this.state) {
      case GameState.Menu:
        this.renderMenu();
        break;
      case GameState.StageIntro:
        this.renderStageIntro();
        break;
      case GameState.Playing:
      case GameState.Paused:
        this.renderGame();
        if (this.state === GameState.Paused) this.renderPause();
        break;
      case GameState.StageClear:
        this.renderGame();
        break;
      case GameState.GameOver:
        this.renderGame();
        this.renderGameOver();
        break;
    }
  }

  private renderMenu() {
    const ctx = this.ctx;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BATTLE CITY', CANVAS_WIDTH / 2, 80);

    ctx.font = '14px monospace';
    ctx.fillText('坦克大战', CANVAS_WIDTH / 2, 110);

    // Mode selection
    const y1 = 180;
    const y2 = 220;
    ctx.font = '16px monospace';
    ctx.fillStyle = this.menuSelection === 0 ? '#FCE4A8' : '#9C9C9C';
    ctx.fillText('1 PLAYER', CANVAS_WIDTH / 2, y1);
    ctx.fillStyle = this.menuSelection === 1 ? '#FCE4A8' : '#9C9C9C';
    ctx.fillText('2 PLAYERS', CANVAS_WIDTH / 2, y2);

    // Cursor
    const cy = this.menuSelection === 0 ? y1 - 12 : y2 - 12;
    ctx.fillStyle = '#FCE4A8';
    ctx.font = '16px monospace';
    ctx.fillText('▶', CANVAS_WIDTH / 2 - 70, cy);

    // Controls
    ctx.fillStyle = '#9C9C9C';
    ctx.font = '10px monospace';
    ctx.fillText('P1: WASD + SPACE', CANVAS_WIDTH / 2, 300);
    ctx.fillText('P2: ↑↓←→ + ENTER', CANVAS_WIDTH / 2, 320);
    ctx.fillText('P: PAUSE', CANVAS_WIDTH / 2, 340);

    // High score
    ctx.fillStyle = '#FCE4A8';
    ctx.font = '12px monospace';
    ctx.fillText(`HI-SCORE: ${this.highScore}`, CANVAS_WIDTH / 2, 380);
  }

  private renderStageIntro() {
    const ctx = this.ctx;
    ctx.fillStyle = '#636363';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = '#000000';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`STAGE ${this.stage + 1}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  }

  private renderGame() {
    const ctx = this.ctx;

    // Draw map area background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // Draw tiles (except trees - drawn later)
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const tile = this.map[r][c];
        if (tile !== Tile.Empty && tile !== Tile.Tree) {
          drawTile(ctx, c, r, tile);
        }
      }
    }

    // Draw power-up
    if (this.powerUp && this.powerUp.alive) {
      const flash = Math.floor(this.frame / 10) % 2 === 0;
      drawPowerUp(ctx, this.powerUp.x, this.powerUp.y, this.powerUp.type, flash);
    }

    // Draw enemies
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.spawnTimer > 0) {
        // Spawn flash
        if (Math.floor(this.frame / 4) % 2 === 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(e.x, e.y, TILE_SIZE, TILE_SIZE);
        }
        continue;
      }
      const flash = this.freezeTimer > 0 && Math.floor(this.frame / 8) % 2 === 0;
      drawEnemyTank(ctx, e.x, e.y, e.dir, e.type, e.animFrame, flash, e.hasPowerUp);
    }

    // Draw players
    for (const p of this.players) {
      if (!p.alive) continue;
      if (p.spawnTimer > 0) {
        if (Math.floor(this.frame / 4) % 2 === 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(p.x, p.y, TILE_SIZE, TILE_SIZE);
        }
        continue;
      }
      const flash = p.shieldTimer > 0 && Math.floor(this.frame / 4) % 2 === 0;
      drawPlayerTank(ctx, p.x, p.y, p.dir, p.level, p.animFrame, flash);
      if (p.shieldTimer > 0) {
        drawShield(ctx, p.x, p.y, this.frame);
      }
    }

    // Draw bullets
    for (const b of this.bullets) {
      if (!b.alive) continue;
      ctx.fillStyle = b.isPlayer ? '#FFFFFF' : '#FCE4A8';
      // Orient bullet
      if (b.dir === Direction.Up || b.dir === Direction.Down) {
        ctx.fillRect(b.x, b.y, BULLET_SIZE, BULLET_SIZE);
      } else {
        ctx.fillRect(b.x, b.y, BULLET_SIZE, BULLET_SIZE);
      }
    }

    // Draw explosions
    for (const ex of this.explosions) {
      drawExplosion(ctx, ex.x, ex.y, ex.frame);
    }

    // Draw trees on top
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (this.map[r][c] === Tile.Tree) {
          drawTile(ctx, c, r, Tile.Tree);
        }
      }
    }

    // Draw sidebar
    this.renderSidebar();
  }

  private renderSidebar() {
    const ctx = this.ctx;
    const sx = MAP_WIDTH + 4;

    // Enemy count indicators
    ctx.fillStyle = '#000000';
    ctx.fillRect(MAP_WIDTH, 0, SIDEBAR_WIDTH, MAP_HEIGHT);

    const total = this.enemiesRemaining + this.enemyQueue.length;
    for (let i = 0; i < total; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      ctx.fillStyle = '#9C9C9C';
      ctx.fillRect(sx + col * 14, 8 + row * 14, 12, 12);
      ctx.fillStyle = '#000000';
      ctx.fillRect(sx + col * 14 + 2, 8 + row * 14 + 2, 8, 8);
    }

    // Player lives
    const p1 = this.players[0];
    if (p1) {
      ctx.fillStyle = '#000000';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('IP', sx, 260);
      ctx.fillText(` ${p1.lives}`, sx + 10, 276);
      // Draw small tank icon
      ctx.fillStyle = '#FCE4A8';
      ctx.fillRect(sx, 270, 10, 10);
    }

    if (this.twoPlayer && this.players.length > 1) {
      const p2 = this.players[1];
      ctx.fillStyle = '#000000';
      ctx.font = '10px monospace';
      ctx.fillText('IIP', sx, 296);
      ctx.fillStyle = '#00A800';
      ctx.fillRect(sx, 306, 10, 10);
      ctx.fillStyle = '#000000';
      ctx.font = '10px monospace';
      ctx.fillText(` ${p2.lives}`, sx + 10, 316);
    }

    // Stage number
    ctx.fillStyle = '#000000';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('旗帜', sx + 28, 370);
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${this.stage + 1}`, sx + 28, 390);
  }

  private renderPause() {
    const ctx = this.ctx;
    ctx.fillStyle = '#000000';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSE', MAP_WIDTH / 2, MAP_HEIGHT / 2);
  }

  private renderGameOver() {
    const ctx = this.ctx;
    ctx.fillStyle = '#BC0000';
    ctx.fillRect(0, MAP_HEIGHT / 2 - 20, MAP_WIDTH, 40);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', MAP_WIDTH / 2, MAP_HEIGHT / 2 + 6);
  }
}
