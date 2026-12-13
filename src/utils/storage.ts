import type { GameSettings, ProgressData } from '../types/game';

const PROGRESS_KEY = 'brick_mania_progress_v1';
const SETTINGS_KEY = 'brick_mania_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: false,
  screenShake: true,
  paddleSpeed: 1.0,
  ballColor: 'white',
  paddleColor: 'orange',
  brickTheme: 'classic',
};

export const DEFAULT_PROGRESS: ProgressData = {
  highScore: 0,
  unlockedLevel: 1,
  levelBestScores: {},
  completedLevels: [],
};

export function loadProgress(): ProgressData {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    return {
      highScore: typeof parsed.highScore === 'number' ? parsed.highScore : 0,
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number' && parsed.unlockedLevel >= 1
          ? parsed.unlockedLevel
          : 1,
      levelBestScores:
        parsed.levelBestScores && typeof parsed.levelBestScores === 'object'
          ? parsed.levelBestScores
          : {},
      completedLevels: Array.isArray(parsed.completedLevels)
        ? parsed.completedLevels
        : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: ProgressData): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function resetProgressStorage(): ProgressData {
  const fresh: ProgressData = {
    highScore: 0,
    unlockedLevel: 1,
    levelBestScores: {},
    completedLevels: [],
  };
  saveProgress(fresh);
  return fresh;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : DEFAULT_SETTINGS.soundEnabled,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_SETTINGS.musicEnabled,
      screenShake:
        typeof parsed.screenShake === 'boolean'
          ? parsed.screenShake
          : DEFAULT_SETTINGS.screenShake,
      paddleSpeed:
        typeof parsed.paddleSpeed === 'number'
          ? Math.min(1.5, Math.max(0.6, parsed.paddleSpeed))
          : DEFAULT_SETTINGS.paddleSpeed,
      ballColor: parsed.ballColor ?? DEFAULT_SETTINGS.ballColor,
      paddleColor: parsed.paddleColor ?? DEFAULT_SETTINGS.paddleColor,
      brickTheme: parsed.brickTheme ?? DEFAULT_SETTINGS.brickTheme,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
