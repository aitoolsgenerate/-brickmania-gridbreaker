export type GameScreen =
  | 'MAIN_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

export type BrickType =
  | 'normal'
  | 'strong'
  | 'golden'
  | 'explosive'
  | 'mystery'
  | 'boss';

export type BrickColorKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'brown'
  | 'gold'
  | 'crimson'
  | 'amber'
  | 'steel'
  | 'cyan';

export interface Brick {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  w: number;
  h: number;
  type: BrickType;
  color: BrickColorKey;
  hp: number;
  maxHp: number;
  points: number;
  hitFlash: number; // 0..1 visual flash timer
  alive: boolean;
}

export type PowerUpType =
  | 'multiball'
  | 'fireball'
  | 'wide'
  | 'slow'
  | 'life'
  | 'laser';

export interface PowerUp {
  id: number;
  x: number;
  y: number;
  vy: number;
  w: number;
  h: number;
  type: PowerUpType;
  label: string;
  color: string;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  stuckToPaddle: boolean;
  paddleOffset: number;
  trail: Array<{ x: number; y: number }>;
  horizontalLoopCounter: number;
}

export interface Paddle {
  x: number;
  y: number;
  w: number;
  baseW: number;
  h: number;
  vx: number;
  laserCooldown: number;
}

export interface LaserBolt {
  x: number;
  y: number;
  vy: number;
  w: number;
  h: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
  scale: number;
}

export interface ActiveEffects {
  fireball: number; // seconds remaining
  wide: number;
  slow: number;
  laser: number;
}

export type BallColorTheme =
  | 'white'
  | 'cyan'
  | 'gold'
  | 'rose'
  | 'emerald'
  | 'violet';

export type PaddleColorTheme =
  | 'orange'
  | 'cyan'
  | 'emerald'
  | 'rose'
  | 'gold'
  | 'violet';

export type BrickTheme =
  | 'classic'
  | 'neon'
  | 'ocean'
  | 'emerald'
  | 'sunset'
  | 'titanium';

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  screenShake: boolean;
  paddleSpeed: number; // 1.0 = normal, 0.7..1.4
  ballColor: BallColorTheme;
  paddleColor: PaddleColorTheme;
  brickTheme: BrickTheme;
}

export interface ProgressData {
  highScore: number;
  unlockedLevel: number; // 1-indexed
  levelBestScores: Record<number, number>;
  completedLevels: number[];
}

export interface LevelDefinition {
  levelNumber: number;
  name: string;
  subtitle: string;
  ballSpeedMultiplier: number;
  isBoss?: boolean;
  isProcedural?: boolean;
  bricks: Omit<Brick, 'id' | 'hitFlash' | 'alive'>[];
}

export interface GameHudSnapshot {
  score: number;
  levelScore: number;
  highScore: number;
  level: number;
  levelName: string;
  lives: number;
  bricksRemaining: number;
  bricksTotal: number;
  combo: number;
  waitingLaunch: boolean;
  activeEffects: ActiveEffects;
  isNewHighScore: boolean;
}
