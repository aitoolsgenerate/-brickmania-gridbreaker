import type {
  ActiveEffects,
  Ball,
  BallColorTheme,
  Brick,
  BrickColorKey,
  BrickTheme,
  FloatingText,
  GameHudSnapshot,
  GameSettings,
  LaserBolt,
  Paddle,
  PaddleColorTheme,
  Particle,
  PowerUp,
  PowerUpType,
  Shockwave,
} from '../types/game';
import { arcadeAudio } from '../utils/audio';
import {
  BALL_COLOR_OPTIONS,
  BALL_RADIUS,
  BASE_BALL_SPEED,
  BRICK_SIZE,
  BRICK_THEME_OPTIONS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GRID_COLS,
  GRID_TOP,
  INITIAL_LIVES,
  MAX_BALLS,
  MAX_LIVES,
  PADDLE_BASE_WIDTH,
  PADDLE_COLOR_OPTIONS,
  PADDLE_HEIGHT,
  PADDLE_SPEED_PX,
  PADDLE_WIDE_WIDTH,
  PADDLE_Y,
  PLAYFIELD_MARGIN,
  type BrickPaletteSwatch,
} from './constants';
import { getLevelDefinition } from './levels';

function getBrickPalette(theme: BrickTheme): Record<BrickColorKey, BrickPaletteSwatch> {
  return (
    BRICK_THEME_OPTIONS.find((t) => t.id === theme)?.palette ??
    BRICK_THEME_OPTIONS[0].palette
  );
}

function getPaddleTheme(theme: PaddleColorTheme) {
  return (
    PADDLE_COLOR_OPTIONS.find((t) => t.id === theme) ?? PADDLE_COLOR_OPTIONS[0]
  );
}

function getBallTheme(theme: BallColorTheme) {
  return BALL_COLOR_OPTIONS.find((t) => t.id === theme) ?? BALL_COLOR_OPTIONS[0];
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const POWERUP_META: Record<
  PowerUpType,
  { label: string; color: string; popup: string }
> = {
  multiball: { label: '3X', color: '#38BDF8', popup: 'MULTI-BALL!' },
  fireball: { label: 'FB', color: '#F97316', popup: 'FIREBALL!' },
  wide: { label: 'WD', color: '#34D399', popup: 'WIDE PADDLE!' },
  slow: { label: 'SL', color: '#60A5FA', popup: 'SLOW BALL!' },
  life: { label: '+1', color: '#FB7185', popup: '+1 LIFE!' },
  laser: { label: 'LZ', color: '#FBBF24', popup: 'LASER PADDLE!' },
};

const POWERUP_POOL: PowerUpType[] = [
  'multiball',
  'fireball',
  'wide',
  'slow',
  'laser',
  'life',
];

export interface InputState {
  left: boolean;
  right: boolean;
  pointerActive: boolean;
  pointerTargetX: number | null;
}

export interface EngineCallbacks {
  onLevelComplete: (snapshot: GameHudSnapshot) => void;
  onGameOver: (snapshot: GameHudSnapshot) => void;
  onScoreMilestone?: (score: number) => void;
}

export class BrickManiaEngine {
  public level = 1;
  public levelName = '';
  public score = 0;
  public levelScore = 0;
  public highScore = 0;
  public isNewHighScore = false;
  public lives = INITIAL_LIVES;
  public combo = 0;
  private comboTimer = 0;

  public bricks: Brick[] = [];
  public bricksTotal = 0;
  public bricksRemaining = 0;

  public paddle: Paddle;
  public balls: Ball[] = [];
  public powerUps: PowerUp[] = [];
  public lasers: LaserBolt[] = [];
  public particles: Particle[] = [];
  public shockwaves: Shockwave[] = [];
  public floatingTexts: FloatingText[] = [];

  public activeEffects: ActiveEffects = {
    fireball: 0,
    wide: 0,
    slow: 0,
    laser: 0,
  };

  private nextEntityId = 1;
  private levelSpeedMult = 1;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private elapsedTime = 0;
  private finished = false;
  private activeBrickTheme: BrickTheme = 'classic';
  private activePaddleTheme: PaddleColorTheme = 'orange';
  private activeBallTheme: BallColorTheme = 'white';
  private callbacks: EngineCallbacks;

  constructor(highScore: number, callbacks: EngineCallbacks) {
    this.highScore = highScore;
    this.callbacks = callbacks;
    this.paddle = {
      x: (CANVAS_WIDTH - PADDLE_BASE_WIDTH) / 2,
      y: PADDLE_Y,
      w: PADDLE_BASE_WIDTH,
      baseW: PADDLE_BASE_WIDTH,
      h: PADDLE_HEIGHT,
      vx: 0,
      laserCooldown: 0,
    };
    this.loadLevel(1, true);
  }

  public loadLevel(levelNumber: number, resetScoreAndLives: boolean): void {
    this.level = levelNumber;
    const def = getLevelDefinition(levelNumber);
    this.levelName = def.name;
    this.levelSpeedMult = def.ballSpeedMultiplier;
    this.finished = false;

    if (resetScoreAndLives) {
      this.score = 0;
      this.lives = INITIAL_LIVES;
      this.isNewHighScore = false;
    }
    this.levelScore = 0;
    this.combo = 0;
    this.comboTimer = 0;

    this.bricks = def.bricks.map((b) => ({
      ...b,
      id: this.nextEntityId++,
      hitFlash: 0,
      alive: true,
    }));
    this.bricksTotal = this.bricks.length;
    this.bricksRemaining = this.bricks.length;

    this.powerUps = [];
    this.lasers = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
    this.activeEffects = { fireball: 0, wide: 0, slow: 0, laser: 0 };

    this.resetPaddleAndBall();
  }

  public resetPaddleAndBall(): void {
    this.paddle.w = PADDLE_BASE_WIDTH;
    this.paddle.x = (CANVAS_WIDTH - this.paddle.w) / 2;
    this.paddle.vx = 0;
    this.paddle.laserCooldown = 0;

    this.activeEffects = { fireball: 0, wide: 0, slow: 0, laser: 0 };
    this.powerUps = [];
    this.lasers = [];

    const speed = BASE_BALL_SPEED * this.levelSpeedMult;
    this.balls = [
      {
        id: this.nextEntityId++,
        x: this.paddle.x + this.paddle.w / 2,
        y: this.paddle.y - BALL_RADIUS - 1,
        vx: 0,
        vy: 0,
        radius: BALL_RADIUS,
        speed,
        stuckToPaddle: true,
        paddleOffset: 0,
        trail: [],
        horizontalLoopCounter: 0,
      },
    ];
  }

  public launchBall(): void {
    let launchedAny = false;
    for (const ball of this.balls) {
      if (ball.stuckToPaddle) {
        ball.stuckToPaddle = false;
        // Slight crisp upward launch angle (-16 to +16 degrees)
        const angleOffset = ((Math.random() - 0.5) * 28 * Math.PI) / 180;
        const angle = -Math.PI / 2 + angleOffset;
        ball.vx = Math.cos(angle) * ball.speed;
        ball.vy = Math.sin(angle) * ball.speed;
        launchedAny = true;
      }
    }
    if (launchedAny) {
      arcadeAudio.playLaunch();
    } else if (this.activeEffects.laser > 0 && this.paddle.laserCooldown <= 0.15) {
      this.fireLasers();
    }
  }

  public getHudSnapshot(): GameHudSnapshot {
    return {
      score: this.score,
      levelScore: this.levelScore,
      highScore: this.highScore,
      level: this.level,
      levelName: this.levelName,
      lives: this.lives,
      bricksRemaining: this.bricksRemaining,
      bricksTotal: this.bricksTotal,
      combo: this.combo,
      waitingLaunch: this.balls.some((b) => b.stuckToPaddle),
      activeEffects: { ...this.activeEffects },
      isNewHighScore: this.isNewHighScore,
    };
  }

  public update(dt: number, input: InputState, settings: GameSettings): void {
    this.activeBrickTheme = settings.brickTheme;
    this.activePaddleTheme = settings.paddleColor;
    this.activeBallTheme = settings.ballColor;

    const clampedDt = Math.min(dt, 0.033);
    this.elapsedTime += clampedDt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= clampedDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    this.updateEffects(clampedDt);
    this.updatePaddle(clampedDt, input, settings);

    if (this.finished) {
      this.updateVisualEffects(clampedDt);
      return;
    }

    this.updateLasers(clampedDt);
    this.updateBalls(clampedDt, settings);
    this.updatePowerUps(clampedDt);
    this.updateVisualEffects(clampedDt);
  }

  private updateEffects(dt: number): void {
    if (this.activeEffects.fireball > 0) {
      this.activeEffects.fireball = Math.max(0, this.activeEffects.fireball - dt);
    }
    if (this.activeEffects.wide > 0) {
      this.activeEffects.wide = Math.max(0, this.activeEffects.wide - dt);
      const targetW = this.activeEffects.wide > 0 ? PADDLE_WIDE_WIDTH : PADDLE_BASE_WIDTH;
      if (this.paddle.w !== targetW) {
        const center = this.paddle.x + this.paddle.w / 2;
        this.paddle.w = targetW;
        this.paddle.x = Math.max(
          PLAYFIELD_MARGIN,
          Math.min(CANVAS_WIDTH - PLAYFIELD_MARGIN - this.paddle.w, center - this.paddle.w / 2)
        );
      }
    }
    if (this.activeEffects.slow > 0) {
      this.activeEffects.slow = Math.max(0, this.activeEffects.slow - dt);
      if (this.activeEffects.slow === 0) {
        // Restore speed cleanly
        const normalSpeed = BASE_BALL_SPEED * this.levelSpeedMult;
        for (const ball of this.balls) {
          this.setBallSpeed(ball, normalSpeed);
        }
      }
    }
    if (this.activeEffects.laser > 0) {
      this.activeEffects.laser = Math.max(0, this.activeEffects.laser - dt);
      this.paddle.laserCooldown -= dt;
      const anyActiveBall = this.balls.some((b) => !b.stuckToPaddle);
      if (anyActiveBall && this.paddle.laserCooldown <= 0) {
        this.fireLasers();
        this.paddle.laserCooldown = 0.42;
      }
    }
  }

  private fireLasers(): void {
    const leftX = this.paddle.x + 8;
    const rightX = this.paddle.x + this.paddle.w - 11;
    this.lasers.push(
      { x: leftX, y: this.paddle.y - 10, vy: -640, w: 3, h: 12 },
      { x: rightX, y: this.paddle.y - 10, vy: -640, w: 3, h: 12 }
    );
    arcadeAudio.playLaser();
  }

  private updatePaddle(dt: number, input: InputState, settings: GameSettings): void {
    const prevX = this.paddle.x;
    const minX = PLAYFIELD_MARGIN;
    const maxX = CANVAS_WIDTH - PLAYFIELD_MARGIN - this.paddle.w;

    if (input.pointerActive && input.pointerTargetX !== null) {
      const target = input.pointerTargetX - this.paddle.w / 2;
      const clampedTarget = Math.max(minX, Math.min(maxX, target));
      // Direct 1:1 responsive finger/mouse tracking
      const lerp = Math.min(1, dt * 45);
      this.paddle.x += (clampedTarget - this.paddle.x) * lerp;
    } else {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      const speed = PADDLE_SPEED_PX * settings.paddleSpeed;
      this.paddle.x = Math.max(minX, Math.min(maxX, this.paddle.x + dir * speed * dt));
    }

    this.paddle.vx = dt > 0 ? (this.paddle.x - prevX) / dt : 0;

    // Keep stuck balls glued to paddle
    for (const ball of this.balls) {
      if (ball.stuckToPaddle) {
        ball.x = Math.max(
          PLAYFIELD_MARGIN + ball.radius,
          Math.min(
            CANVAS_WIDTH - PLAYFIELD_MARGIN - ball.radius,
            this.paddle.x + this.paddle.w / 2 + ball.paddleOffset
          )
        );
        ball.y = this.paddle.y - ball.radius - 1;
      }
    }
  }

  private updateLasers(dt: number): void {
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const bolt = this.lasers[i];
      bolt.y += bolt.vy * dt;
      if (bolt.y + bolt.h < 0) {
        this.lasers.splice(i, 1);
        continue;
      }
      // Check collision with alive bricks
      let hit = false;
      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        if (
          bolt.x < brick.x + brick.w &&
          bolt.x + bolt.w > brick.x &&
          bolt.y < brick.y + brick.h &&
          bolt.y + bolt.h > brick.y
        ) {
          this.damageBrick(brick, 1, false);
          hit = true;
          break;
        }
      }
      if (hit) {
        this.lasers.splice(i, 1);
      }
    }
  }

  private updateBalls(dt: number, settings: GameSettings): void {
    const ballsLostIndices: number[] = [];

    for (let bIdx = 0; bIdx < this.balls.length; bIdx++) {
      const ball = this.balls[bIdx];
      if (ball.stuckToPaddle) continue;

      // Record trail
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 7) {
        ball.trail.shift();
      }

      const moveDist = ball.speed * dt;
      const steps = Math.max(2, Math.ceil(moveDist / 4));
      const subDt = dt / steps;

      for (let s = 0; s < steps; s++) {
        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        // Left / Right playfield walls
        if (ball.x - ball.radius < PLAYFIELD_MARGIN) {
          ball.x = PLAYFIELD_MARGIN + ball.radius;
          ball.vx = Math.abs(ball.vx);
          arcadeAudio.playWallHit();
        } else if (ball.x + ball.radius > CANVAS_WIDTH - PLAYFIELD_MARGIN) {
          ball.x = CANVAS_WIDTH - PLAYFIELD_MARGIN - ball.radius;
          ball.vx = -Math.abs(ball.vx);
          arcadeAudio.playWallHit();
        }

        // Top wall
        if (ball.y - ball.radius < PLAYFIELD_MARGIN) {
          ball.y = PLAYFIELD_MARGIN + ball.radius;
          ball.vy = Math.abs(ball.vy);
          arcadeAudio.playWallHit();
        }

        // Paddle collision
        if (
          ball.vy > 0 &&
          ball.y + ball.radius >= this.paddle.y &&
          ball.y - ball.radius <= this.paddle.y + this.paddle.h &&
          ball.x + ball.radius >= this.paddle.x &&
          ball.x - ball.radius <= this.paddle.x + this.paddle.w
        ) {
          ball.y = this.paddle.y - ball.radius - 0.5;
          const paddleCenter = this.paddle.x + this.paddle.w / 2;
          const hitFactor = Math.max(
            -0.95,
            Math.min(0.95, (ball.x - paddleCenter) / (this.paddle.w / 2))
          );
          const maxAngle = (62 * Math.PI) / 180;
          const bounceAngle = -Math.PI / 2 + hitFactor * maxAngle;

          // Subtle spin from paddle motion
          const spinVx = Math.max(-65, Math.min(65, this.paddle.vx * 0.09));
          ball.vx = Math.cos(bounceAngle) * ball.speed + spinVx;
          ball.vy = Math.sin(bounceAngle) * ball.speed;
          this.normalizeBallVelocity(ball);
          ball.horizontalLoopCounter = 0;

          // Paddle hit sparks
          this.spawnParticles(
            ball.x,
            this.paddle.y,
            getPaddleTheme(this.activePaddleTheme).top,
            6
          );
          arcadeAudio.playPaddleHit();
        }

        // Brick collisions
        this.collideBallWithBricks(ball, settings);
      }

      // Guard against near-horizontal infinite loops
      if (Math.abs(ball.vy) < ball.speed * 0.14) {
        ball.horizontalLoopCounter += dt;
        if (ball.horizontalLoopCounter > 1.8) {
          const signY = ball.vy >= 0 ? 1 : -1;
          ball.vy = signY * ball.speed * 0.28;
          this.normalizeBallVelocity(ball);
          ball.horizontalLoopCounter = 0;
        }
      } else {
        ball.horizontalLoopCounter = 0;
      }

      // Ball fell below bottom
      if (ball.y - ball.radius > CANVAS_HEIGHT + 8) {
        ballsLostIndices.push(bIdx);
      }
    }

    // Remove lost balls
    if (ballsLostIndices.length > 0) {
      for (let i = ballsLostIndices.length - 1; i >= 0; i--) {
        this.balls.splice(ballsLostIndices[i], 1);
      }

      if (this.balls.length === 0 && !this.finished) {
        this.lives -= 1;
        this.combo = 0;
        arcadeAudio.playLifeLost();
        if (settings.screenShake) {
          this.triggerShake(0.22, 6);
        }

        if (this.lives <= 0) {
          this.finished = true;
          this.callbacks.onGameOver(this.getHudSnapshot());
        } else {
          this.resetPaddleAndBall();
          this.spawnFloatingText(
            CANVAS_WIDTH / 2,
            PADDLE_Y - 40,
            `${this.lives} ${this.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`,
            '#FB7185'
          );
        }
      }
    }
  }

  private collideBallWithBricks(ball: Ball, settings: GameSettings): void {
    const isFireball = this.activeEffects.fireball > 0;
    let reflectedX = false;
    let reflectedY = false;

    for (let i = 0; i < this.bricks.length; i++) {
      const brick = this.bricks[i];
      if (!brick.alive) continue;

      // Fast broadphase check
      if (
        ball.x + ball.radius < brick.x ||
        ball.x - ball.radius > brick.x + brick.w ||
        ball.y + ball.radius < brick.y ||
        ball.y - ball.radius > brick.y + brick.h
      ) {
        continue;
      }

      const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.w));
      const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.h));
      const dx = ball.x - closestX;
      const dy = ball.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq > ball.radius * ball.radius) continue;

      const wasOneHit = brick.hp <= (isFireball ? 2 : 1);

      // Reflect ball unless fireball plows cleanly through a 1-hit brick
      if (!(isFireball && wasOneHit)) {
        const overlapLeft = ball.x + ball.radius - brick.x;
        const overlapRight = brick.x + brick.w - (ball.x - ball.radius);
        const overlapTop = ball.y + ball.radius - brick.y;
        const overlapBottom = brick.y + brick.h - (ball.y - ball.radius);
        const minOverlapX = Math.min(overlapLeft, overlapRight);
        const minOverlapY = Math.min(overlapTop, overlapBottom);

        if (minOverlapX < minOverlapY) {
          if (!reflectedX) {
            if (overlapLeft < overlapRight) {
              ball.x = brick.x - ball.radius - 0.3;
              ball.vx = -Math.abs(ball.vx);
            } else {
              ball.x = brick.x + brick.w + ball.radius + 0.3;
              ball.vx = Math.abs(ball.vx);
            }
            reflectedX = true;
          }
        } else {
          if (!reflectedY) {
            if (overlapTop < overlapBottom) {
              ball.y = brick.y - ball.radius - 0.3;
              ball.vy = -Math.abs(ball.vy);
            } else {
              ball.y = brick.y + brick.h + ball.radius + 0.3;
              ball.vy = Math.abs(ball.vy);
            }
            reflectedY = true;
          }
        }
      }

      this.damageBrick(brick, isFireball ? 2 : 1, settings.screenShake);

      if (!isFireball) {
        // Resolve one solid reflection per sub-step for clean physics
        break;
      }
    }
  }

  private damageBrick(brick: Brick, amount: number, allowShake: boolean): void {
    if (!brick.alive) return;

    brick.hp -= amount;
    brick.hitFlash = 1;

    if (brick.hp > 0) {
      arcadeAudio.playBrickArmorHit();
      const palette = getBrickPalette(this.activeBrickTheme);
      this.spawnParticles(
        brick.x + brick.w / 2,
        brick.y + brick.h / 2,
        palette[brick.color].light,
        4
      );
      return;
    }

    // Brick destroyed!
    this.destroyBrick(brick, allowShake, true);
  }

  private destroyBrick(
    brick: Brick,
    allowShake: boolean,
    canChainExplode: boolean
  ): void {
    if (!brick.alive) return;
    brick.alive = false;
    this.bricksRemaining -= 1;

    // Combo progression
    this.combo += 1;
    this.comboTimer = 1.65;
    const comboMult = this.combo >= 10 ? 2 : this.combo >= 5 ? 1.5 : 1;
    const pts = Math.round(brick.points * comboMult);
    this.addScore(pts);

    const cx = brick.x + brick.w / 2;
    const cy = brick.y + brick.h / 2;
    const palette = getBrickPalette(this.activeBrickTheme)[brick.color];

    this.spawnParticles(cx, cy, palette.particle, brick.type === 'golden' ? 12 : 8);

    if (brick.type === 'golden' || brick.type === 'boss') {
      this.spawnFloatingText(cx, cy, `+${pts}`, '#FDE047');
    } else if (this.combo > 0 && this.combo % 10 === 0) {
      this.spawnFloatingText(cx, cy, `COMBO x${this.combo}!`, '#FB923C');
    }

    if (brick.type === 'explosive') {
      arcadeAudio.playExplosion();
      if (allowShake) this.triggerShake(0.25, 7);
      this.shockwaves.push({
        x: cx,
        y: cy,
        radius: 6,
        maxRadius: 58,
        color: '#F97316',
        alpha: 1,
      });
      this.spawnParticles(cx, cy, '#FDBA74', 18);
      this.spawnFloatingText(cx, cy - 8, 'BOOM!', '#FDBA74');

      if (canChainExplode) {
        this.triggerExplosionNeighbors(brick, allowShake);
      }
    } else {
      arcadeAudio.playBrickBreak(this.combo, brick.type === 'golden');
    }

    // Drop power-ups
    if (brick.type === 'mystery') {
      this.spawnPowerUp(cx, cy);
    } else if (brick.type !== 'explosive' && Math.random() < 0.035) {
      this.spawnPowerUp(cx, cy);
    }

    // Check win condition
    if (this.bricksRemaining <= 0 && !this.finished) {
      this.finished = true;
      // Life bonus
      const lifeBonus = this.lives * 100;
      this.addScore(lifeBonus);
      arcadeAudio.playLevelClear();
      this.callbacks.onLevelComplete(this.getHudSnapshot());
    }
  }

  private triggerExplosionNeighbors(origin: Brick, allowShake: boolean): void {
    const queue: Brick[] = [origin];
    const processed = new Set<number>([origin.id]);

    while (queue.length > 0) {
      const current = queue.shift()!;
      const cx = current.x + current.w / 2;
      const cy = current.y + current.h / 2;

      for (const other of this.bricks) {
        if (!other.alive || processed.has(other.id)) continue;
        const ox = other.x + other.w / 2;
        const oy = other.y + other.h / 2;
        const dist = Math.hypot(ox - cx, oy - cy);
        if (dist <= BRICK_SIZE * 1.65) {
          other.hp -= 2;
          other.hitFlash = 1;
          if (other.hp <= 0) {
            processed.add(other.id);
            if (other.type === 'explosive') {
              queue.push(other);
            }
            this.destroyBrick(other, allowShake, false);
          }
        }
      }
    }
  }

  private spawnPowerUp(x: number, y: number): void {
    // Prefer helpful power-ups; only drop extra life occasionally if below max
    const pool =
      this.lives < MAX_LIVES
        ? POWERUP_POOL
        : POWERUP_POOL.filter((t) => t !== 'life');
    const type = pool[Math.floor(Math.random() * pool.length)];
    const meta = POWERUP_META[type];
    this.powerUps.push({
      id: this.nextEntityId++,
      x: Math.max(PLAYFIELD_MARGIN + 18, Math.min(CANVAS_WIDTH - PLAYFIELD_MARGIN - 18, x)),
      y,
      vy: 145,
      w: 32,
      h: 18,
      type,
      label: meta.label,
      color: meta.color,
    });
  }

  private updatePowerUps(dt: number): void {
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.y += pu.vy * dt;

      // Check paddle catch
      if (
        pu.x + pu.w / 2 >= this.paddle.x &&
        pu.x - pu.w / 2 <= this.paddle.x + this.paddle.w &&
        pu.y + pu.h / 2 >= this.paddle.y &&
        pu.y - pu.h / 2 <= this.paddle.y + this.paddle.h
      ) {
        this.applyPowerUp(pu.type, pu.x, this.paddle.y);
        this.powerUps.splice(i, 1);
        continue;
      }

      if (pu.y - pu.h / 2 > CANVAS_HEIGHT + 10) {
        this.powerUps.splice(i, 1);
      }
    }
  }

  private applyPowerUp(type: PowerUpType, x: number, y: number): void {
    arcadeAudio.playPowerUp();
    const meta = POWERUP_META[type];
    this.spawnFloatingText(x, y - 14, meta.popup, meta.color);
    this.addScore(50);

    switch (type) {
      case 'multiball': {
        const source = this.balls.find((b) => !b.stuckToPaddle) ?? this.balls[0];
        if (!source) break;
        if (source.stuckToPaddle) {
          this.launchBall();
        }
        const angles = [-0.42, 0.42];
        for (const offset of angles) {
          if (this.balls.length >= MAX_BALLS) break;
          const baseAngle = Math.atan2(source.vy || -source.speed, source.vx || 40);
          const angle = baseAngle + offset;
          this.balls.push({
            id: this.nextEntityId++,
            x: source.x,
            y: source.y,
            vx: Math.cos(angle) * source.speed,
            vy: Math.sin(angle) * source.speed,
            radius: BALL_RADIUS,
            speed: source.speed,
            stuckToPaddle: false,
            paddleOffset: 0,
            trail: [],
            horizontalLoopCounter: 0,
          });
        }
        break;
      }
      case 'fireball':
        this.activeEffects.fireball = 8;
        break;
      case 'wide': {
        this.activeEffects.wide = 12;
        const center = this.paddle.x + this.paddle.w / 2;
        this.paddle.w = PADDLE_WIDE_WIDTH;
        this.paddle.x = Math.max(
          PLAYFIELD_MARGIN,
          Math.min(CANVAS_WIDTH - PLAYFIELD_MARGIN - this.paddle.w, center - this.paddle.w / 2)
        );
        break;
      }
      case 'slow': {
        this.activeEffects.slow = 10;
        const slowSpeed = BASE_BALL_SPEED * this.levelSpeedMult * 0.74;
        for (const ball of this.balls) {
          this.setBallSpeed(ball, slowSpeed);
        }
        break;
      }
      case 'life':
        if (this.lives < MAX_LIVES) {
          this.lives += 1;
        }
        break;
      case 'laser':
        this.activeEffects.laser = 10;
        this.paddle.laserCooldown = 0.08;
        break;
    }
  }

  private setBallSpeed(ball: Ball, newSpeed: number): void {
    ball.speed = newSpeed;
    if (!ball.stuckToPaddle) {
      this.normalizeBallVelocity(ball);
    }
  }

  private normalizeBallVelocity(ball: Ball): void {
    const mag = Math.hypot(ball.vx, ball.vy);
    if (mag === 0) {
      ball.vx = 0;
      ball.vy = -ball.speed;
      return;
    }
    ball.vx = (ball.vx / mag) * ball.speed;
    ball.vy = (ball.vy / mag) * ball.speed;
  }

  private addScore(points: number): void {
    this.score += points;
    this.levelScore += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewHighScore = true;
    }
    this.callbacks.onScoreMilestone?.(this.score);
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnParticles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 260) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 190;
      const maxLife = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const clampedX = Math.max(60, Math.min(CANVAS_WIDTH - 60, x));
    this.floatingTexts.push({
      x: clampedX,
      y,
      vy: -42,
      text,
      color,
      alpha: 1,
      life: 0.9,
      scale: 1,
    });
  }

  private updateVisualEffects(dt: number): void {
    for (const brick of this.bricks) {
      if (brick.hitFlash > 0) {
        brick.hitFlash = Math.max(0, brick.hitFlash - dt * 6);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt; // subtle arcade gravity
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += 210 * dt;
      sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
      if (sw.radius >= sw.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      ft.alpha = Math.max(0, Math.min(1, ft.life / 0.45));
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, settings?: GameSettings): void {
    if (settings) {
      this.activeBrickTheme = settings.brickTheme;
      this.activePaddleTheme = settings.paddleColor;
      this.activeBallTheme = settings.ballColor;
    }
    ctx.save();

    // Screen shake transform
    if (this.shakeTime > 0) {
      const ox = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      const oy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
      ctx.translate(ox, oy);
    }

    // Deep arcade arena background with clear grid lines & frame
    ctx.fillStyle = '#090C12';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle precision grid guide
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= GRID_COLS; c++) {
      const gx = PLAYFIELD_MARGIN + c * BRICK_SIZE;
      ctx.moveTo(gx, GRID_TOP);
      ctx.lineTo(gx, CANVAS_HEIGHT - 60);
    }
    for (let r = 0; r <= 24; r++) {
      const gy = GRID_TOP + r * BRICK_SIZE;
      ctx.moveTo(PLAYFIELD_MARGIN, gy);
      ctx.lineTo(CANVAS_WIDTH - PLAYFIELD_MARGIN, gy);
    }
    ctx.stroke();

    // Crisp arena border frame
    ctx.strokeStyle = '#2A3142';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      PLAYFIELD_MARGIN - 1,
      PLAYFIELD_MARGIN - 1,
      CANVAS_WIDTH - (PLAYFIELD_MARGIN - 1) * 2,
      CANVAS_HEIGHT - PLAYFIELD_MARGIN + 2
    );

    this.renderBricks(ctx);
    this.renderShockwaves(ctx);
    this.renderLasers(ctx);
    this.renderPowerUps(ctx);
    this.renderPaddle(ctx);
    this.renderBalls(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    ctx.restore();
  }

  private renderBricks(ctx: CanvasRenderingContext2D): void {
    const pad = 1; // creates crisp 2px dark grid border between adjacent bricks
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 5);
    const paletteMap = getBrickPalette(this.activeBrickTheme);

    for (let i = 0; i < this.bricks.length; i++) {
      const b = this.bricks[i];
      if (!b.alive) continue;

      const x = b.x + pad;
      const y = b.y + pad;
      const w = b.w - pad * 2;
      const h = b.h - pad * 2;
      const pal = paletteMap[b.color];

      // Base square brick fill
      ctx.fillStyle = b.hitFlash > 0.2 ? '#FFFFFF' : pal.fill;
      ctx.fillRect(x, y, w, h);

      // Top & left crisp retro-modern highlight bevel
      ctx.fillStyle = pal.light;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y, 2, h);

      // Bottom & right deep shadow bevel
      ctx.fillStyle = pal.dark;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(x, y + h - 2, w, 2);
      ctx.fillRect(x + w - 2, y, 2, h);
      ctx.globalAlpha = 1;

      // Special brick iconography
      if (b.type === 'strong' || b.type === 'boss') {
        // Metallic inner rim + damage crack/pip indicator
        ctx.strokeStyle = b.type === 'boss' ? '#FDE047' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);

        if (b.hp < b.maxHp) {
          // Visible fracture lines when damaged
          ctx.strokeStyle = '#09090B';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 4);
          ctx.lineTo(x + w * 0.5, y + h * 0.55);
          ctx.lineTo(x + w - 4, y + h - 4);
          ctx.stroke();
        }
      } else if (b.type === 'golden') {
        // Subtle animated diagonal glint
        const sheen = Math.sin(this.elapsedTime * 3 + b.col * 0.3 + b.row * 0.2);
        if (sheen > 0.72) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fillRect(x + 3, y + 3, w - 6, 4);
        }
      } else if (b.type === 'explosive') {
        // Pulsing core blast marker
        ctx.fillStyle = `rgba(254, 240, 138, ${0.55 + pulse * 0.45})`;
        const cx = x + w / 2;
        const cy = y + h / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5);
        ctx.lineTo(cx + 5, cy);
        ctx.lineTo(cx, cy + 5);
        ctx.lineTo(cx - 5, cy);
        ctx.closePath();
        ctx.fill();
      } else if (b.type === 'mystery') {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', x + w / 2, y + h / 2 + 1);
      }
    }
  }

  private renderPaddle(ctx: CanvasRenderingContext2D): void {
    const { x, y, w, h } = this.paddle;
    const radius = h / 2;
    const theme = getPaddleTheme(this.activePaddleTheme);

    ctx.save();
    ctx.shadowColor = this.activeEffects.laser > 0 ? '#FBBF24' : theme.glow;
    ctx.shadowBlur = 14;

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, theme.top);
    grad.addColorStop(0.5, theme.mid);
    grad.addColorStop(1, theme.bottom);

    ctx.fillStyle = grad;
    ctx.beginPath();
    traceRoundedRect(ctx, x, y, w, h, radius);
    ctx.fill();
    ctx.restore();

    // Top specular ridge
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    traceRoundedRect(ctx, x + 6, y + 2, w - 12, 3, 1.5);
    ctx.fill();

    // Laser turrets when active
    if (this.activeEffects.laser > 0) {
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(x + 7, y - 5, 4, 6);
      ctx.fillRect(x + w - 11, y - 5, 4, 6);
    }
  }

  private renderBalls(ctx: CanvasRenderingContext2D): void {
    const isFireball = this.activeEffects.fireball > 0;
    const ballTheme = getBallTheme(this.activeBallTheme);

    for (const ball of this.balls) {
      // Subtle motion trail
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        const ratio = (i + 1) / (ball.trail.length + 1);
        ctx.save();
        ctx.globalAlpha = isFireball ? ratio * 0.45 : ratio * 0.25;
        ctx.fillStyle = isFireball ? '#F97316' : ballTheme.fill;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ball.radius * ratio * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.shadowColor = isFireball ? '#F97316' : ballTheme.glow;
      ctx.shadowBlur = isFireball ? 16 : 11;
      ctx.fillStyle = isFireball ? '#FEF08A' : ballTheme.fill;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();

      if (isFireball) {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderPowerUps(ctx: CanvasRenderingContext2D): void {
    for (const pu of this.powerUps) {
      const left = pu.x - pu.w / 2;
      const top = pu.y - pu.h / 2;

      ctx.save();
      ctx.shadowColor = pu.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = pu.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      traceRoundedRect(ctx, left, top, pu.w, pu.h, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = pu.color;
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pu.label, pu.x, pu.y + 0.5);
    }
  }

  private renderLasers(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.shadowColor = '#FDE047';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#FEF08A';
    for (const bolt of this.lasers) {
      ctx.fillRect(bolt.x, bolt.y, bolt.w, bolt.h);
    }
    ctx.restore();
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const sw of this.shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = sw.alpha;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.font = '700 13px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
