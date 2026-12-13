import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  Home,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../game/constants';
import { BrickManiaEngine, type InputState } from '../game/engine';
import type { GameHudSnapshot, GameScreen, GameSettings } from '../types/game';
import { arcadeAudio } from '../utils/audio';

interface GameViewProps {
  initialLevel: number;
  highScore: number;
  settings: GameSettings;
  screen: Exclude<GameScreen, 'MAIN_MENU'>;
  onChangeScreen: (screen: Exclude<GameScreen, 'MAIN_MENU'>) => void;
  onLevelComplete: (snapshot: GameHudSnapshot) => void;
  onGameOver: (snapshot: GameHudSnapshot) => void;
  onHighScoreUpdate: (score: number) => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onExitToMenu: () => void;
}

export function GameView({
  initialLevel,
  highScore,
  settings,
  screen,
  onChangeScreen,
  onLevelComplete,
  onGameOver,
  onHighScoreUpdate,
  onToggleSound,
  onOpenSettings,
  onExitToMenu,
}: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BrickManiaEngine | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const screenRef = useRef(screen);
  screenRef.current = screen;

  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    pointerActive: false,
    pointerTargetX: null,
  });

  const [leftPressed, setLeftPressed] = useState(false);
  const [rightPressed, setRightPressed] = useState(false);
  const [canvasError, setCanvasError] = useState<string | null>(null);

  const [hud, setHud] = useState<GameHudSnapshot>(() => ({
    score: 0,
    levelScore: 0,
    highScore,
    level: initialLevel,
    levelName: '',
    lives: 3,
    bricksRemaining: 0,
    bricksTotal: 0,
    combo: 0,
    waitingLaunch: true,
    activeEffects: { fireball: 0, wide: 0, slow: 0, laser: 0 },
    isNewHighScore: false,
  }));

  // Keep latest callbacks in refs so RAF loop doesn't restart unnecessarily
  const callbacksRef = useRef({
    onLevelComplete,
    onGameOver,
    onHighScoreUpdate,
  });
  callbacksRef.current = { onLevelComplete, onGameOver, onHighScoreUpdate };

  // Initialize engine once per mount
  if (!engineRef.current) {
    engineRef.current = new BrickManiaEngine(highScore, {
      onLevelComplete: (snap) => {
        setHud(snap);
        callbacksRef.current.onLevelComplete(snap);
      },
      onGameOver: (snap) => {
        setHud(snap);
        callbacksRef.current.onGameOver(snap);
      },
      onScoreMilestone: (newScore) => {
        callbacksRef.current.onHighScoreUpdate(newScore);
      },
    });
    engineRef.current.loadLevel(initialLevel, true);
  }

  // Sync HUD immediately when initialLevel changes from outside
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.level !== initialLevel) {
      engine.loadLevel(initialLevel, true);
      setHud(engine.getHudSnapshot());
    } else {
      setHud(engine.getHudSnapshot());
    }
  }, [initialLevel]);

  // Keep engine highScore synced if reset
  useEffect(() => {
    if (engineRef.current && highScore === 0) {
      engineRef.current.highScore = 0;
      engineRef.current.isNewHighScore = false;
    }
  }, [highScore]);

  // Main 60fps requestAnimationFrame loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) {
      setCanvasError('Game canvas failed to mount.');
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(CANVAS_WIDTH * dpr));
    canvas.height = Math.max(1, Math.round(CANVAS_HEIGHT * dpr));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCanvasError('2D Canvas rendering context is unavailable on this browser.');
      return;
    }

    setCanvasError(null);

    // Draw initial frame synchronously so bricks & paddle are visible immediately
    try {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.render(ctx, settingsRef.current);
    } catch (err) {
      setCanvasError(err instanceof Error ? err.message : 'Initial render error.');
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const frame = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      try {
        if (screenRef.current === 'PLAYING') {
          engine.update(dt, inputRef.current, settingsRef.current);
        }

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        engine.render(ctx, settingsRef.current);

        hudTick += dt;
        if (hudTick >= 0.08) {
          hudTick = 0;
          setHud(engine.getHudSnapshot());
        }
      } catch (err) {
        setCanvasError(
          err instanceof Error ? err.message : 'Game loop encountered an error.'
        );
        return;
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleLaunch = useCallback(() => {
    arcadeAudio.unlock();
    if (screenRef.current !== 'PLAYING') return;
    engineRef.current?.launchBall();
    if (engineRef.current) {
      setHud(engineRef.current.getHudSnapshot());
    }
  }, []);

  const handleRestartLevel = useCallback(() => {
    arcadeAudio.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    // Keep cumulative score only if restarting? Standard arcade restarts current level cleanly
    engine.loadLevel(engine.level, true);
    setHud(engine.getHudSnapshot());
    onChangeScreen('PLAYING');
  }, [onChangeScreen]);

  const handleNextLevel = useCallback(() => {
    arcadeAudio.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    const nextLvl = engine.level + 1;
    engine.loadLevel(nextLvl, false);
    setHud(engine.getHudSnapshot());
    onChangeScreen('PLAYING');
  }, [onChangeScreen]);

  const handleReplayLevel = useCallback(() => {
    arcadeAudio.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    engine.loadLevel(engine.level, true);
    setHud(engine.getHudSnapshot());
    onChangeScreen('PLAYING');
  }, [onChangeScreen]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.left = true;
        inputRef.current.pointerActive = false;
        setLeftPressed(true);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.right = true;
        inputRef.current.pointerActive = false;
        setRightPressed(true);
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
          handleLaunch();
        }
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (screenRef.current === 'PLAYING') {
          onChangeScreen('PAUSED');
        } else if (screenRef.current === 'PAUSED') {
          onChangeScreen('PLAYING');
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (screenRef.current === 'PLAYING' || screenRef.current === 'PAUSED') {
          handleRestartLevel();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        inputRef.current.left = false;
        setLeftPressed(false);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        inputRef.current.right = false;
        setRightPressed(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleLaunch, handleRestartLevel, onChangeScreen]);

  // Finger / pointer drag across the playfield & stick
  const pointerOriginRef = useRef<{ x: number; y: number; moved: boolean } | null>(
    null
  );

  const updatePointerToCanvas = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normX = ((clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    inputRef.current.pointerTargetX = Math.max(0, Math.min(CANVAS_WIDTH, normX));
  };

  const handleArenaPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    arcadeAudio.unlock();
    if (screenRef.current !== 'PLAYING') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    inputRef.current.pointerActive = true;
    pointerOriginRef.current = { x: e.clientX, y: e.clientY, moved: false };
    updatePointerToCanvas(e.clientX);
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!inputRef.current.pointerActive) return;
    if (pointerOriginRef.current && !pointerOriginRef.current.moved) {
      const dist = Math.hypot(
        e.clientX - pointerOriginRef.current.x,
        e.clientY - pointerOriginRef.current.y
      );
      if (dist > 8) {
        pointerOriginRef.current.moved = true;
      }
    }
    updatePointerToCanvas(e.clientX);
  };

  const handleArenaPointerUp = () => {
    const origin = pointerOriginRef.current;
    pointerOriginRef.current = null;
    inputRef.current.pointerActive = false;
    if (
      origin &&
      !origin.moved &&
      screenRef.current === 'PLAYING' &&
      engineRef.current?.balls.some((b) => b.stuckToPaddle)
    ) {
      handleLaunch();
    }
  };

  // Hold button handlers for LEFT / RIGHT mobile buttons
  const setMoveLeft = (active: boolean) => {
    if (active) {
      arcadeAudio.unlock();
      inputRef.current.pointerActive = false;
    }
    inputRef.current.left = active;
    setLeftPressed(active);
  };

  const setMoveRight = (active: boolean) => {
    if (active) {
      arcadeAudio.unlock();
      inputRef.current.pointerActive = false;
    }
    inputRef.current.right = active;
    setRightPressed(active);
  };

  const clearedPct =
    hud.bricksTotal > 0
      ? Math.round(((hud.bricksTotal - hud.bricksRemaining) / hud.bricksTotal) * 100)
      : 0;

  return (
    <div className="h-dvh w-full bg-[#060709] text-zinc-100 flex flex-col overflow-hidden select-none">
      {/* Top Gameplay HUD */}
      <header className="shrink-0 w-full bg-[#0B0D13] border-b border-zinc-800/90 px-2.5 sm:px-5 py-2">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          {/* Metrics Cluster */}
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <div>
              <div className="text-[10px] text-zinc-400 leading-none">Score</div>
              <div className="font-mono-tabular text-sm sm:text-base font-bold text-white leading-tight mt-0.5">
                {hud.score.toLocaleString()}
              </div>
            </div>

            <div className="hidden xs:block sm:block">
              <div className="text-[10px] text-zinc-400 leading-none">Best</div>
              <div className="font-mono-tabular text-sm sm:text-base font-bold text-amber-400 leading-tight mt-0.5">
                {hud.highScore.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[10px] text-zinc-400 leading-none">Level</div>
              <div className="font-mono-tabular text-sm sm:text-base font-bold text-orange-400 leading-tight mt-0.5">
                {String(hud.level).padStart(2, '0')}
              </div>
            </div>

            <div>
              <div className="text-[10px] text-zinc-400 leading-none">Lives</div>
              <div className="flex items-center gap-1 mt-0.5">
                <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />
                <span className="font-mono-tabular text-sm sm:text-base font-bold text-white leading-tight">
                  {hud.lives}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="min-h-[40px] min-w-[40px] rounded-lg bg-[#131720] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-orange-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Open settings"
              title="Settings & Colors"
              className="min-h-[40px] min-w-[40px] rounded-lg bg-[#131720] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-zinc-300" />
            </button>

            <button
              type="button"
              onClick={handleRestartLevel}
              aria-label="Restart level"
              title="Restart Level"
              className="min-h-[40px] min-w-[40px] rounded-lg bg-[#131720] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                onChangeScreen(screen === 'PAUSED' ? 'PLAYING' : 'PAUSED')
              }
              aria-label={screen === 'PAUSED' ? 'Resume game' : 'Pause game'}
              className="min-h-[40px] px-3 rounded-lg bg-[#131720] hover:bg-zinc-800 border border-zinc-800 text-zinc-100 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {screen === 'PAUSED' ? (
                <>
                  <Play className="w-3.5 h-3.5 fill-current text-orange-400" />
                  <span className="hidden sm:inline">Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-bar: Level Name + Active Powerups */}
        <div className="max-w-6xl mx-auto mt-1.5 pt-1.5 border-t border-zinc-800/60 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
          <div className="truncate">
            <span className="text-zinc-200 font-medium">{hud.levelName}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span className="font-mono-tabular">
              {hud.bricksRemaining} bricks left ({clearedPct}%)
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 font-mono-tabular">
            {hud.activeEffects.fireball > 0 && (
              <span className="text-orange-400 flex items-center gap-0.5">
                <Flame className="w-3 h-3" />
                {Math.ceil(hud.activeEffects.fireball)}s
              </span>
            )}
            {hud.activeEffects.laser > 0 && (
              <span className="text-amber-300 flex items-center gap-0.5">
                <Zap className="w-3 h-3" />
                {Math.ceil(hud.activeEffects.laser)}s
              </span>
            )}
            {hud.activeEffects.wide > 0 && (
              <span className="text-emerald-400">
                WIDE {Math.ceil(hud.activeEffects.wide)}s
              </span>
            )}
            {hud.activeEffects.slow > 0 && (
              <span className="text-sky-400">
                SLOW {Math.ceil(hud.activeEffects.slow)}s
              </span>
            )}
            {hud.combo >= 3 && (
              <span className="text-amber-400 font-bold">
                x{hud.combo}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Arena + Desktop Side Info */}
      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto flex items-center justify-center gap-6 px-2 py-1.5 sm:px-4 sm:py-3">
        {/* Canvas Container - full finger touch & drag zone */}
        <div
          onPointerDown={handleArenaPointerDown}
          onPointerMove={handleArenaPointerMove}
          onPointerUp={handleArenaPointerUp}
          onPointerCancel={handleArenaPointerUp}
          className="relative h-full min-h-[260px] w-full lg:w-auto flex items-center justify-center touch-none-select"
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            style={{ aspectRatio: '3 / 4' }}
            className="max-h-full max-w-full w-auto h-auto rounded-lg border border-zinc-800/80 shadow-2xl shadow-black/80 touch-none-select cursor-crosshair block"
          />

          {canvasError && (
            <div
              role="alert"
              className="absolute inset-4 bg-[#0E1117]/95 border border-red-700/70 rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-3 z-20"
            >
              <div className="font-display text-lg font-bold text-red-400">
                Display Error
              </div>
              <p className="text-xs text-zinc-300 max-w-xs">{canvasError}</p>
              <button
                type="button"
                onClick={onExitToMenu}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold cursor-pointer"
              >
                Return to Menu
              </button>
            </div>
          )}

          {/* Launch prompt badge on canvas bottom when ball rests on paddle */}
          {!canvasError && screen === 'PLAYING' && hud.waitingLaunch && (
            <div className="pointer-events-none absolute bottom-[14%] inset-x-0 flex justify-center">
              <div className="px-3.5 py-1.5 rounded-lg bg-black/75 border border-orange-500/50 text-xs font-semibold text-orange-300 tracking-wide">
                Drag Finger to Aim · Tap START to Launch
              </div>
            </div>
          )}
        </div>

        {/* Desktop Side Info Panel (keeps 1440px desktop balanced without crowding mobile) */}
        <aside className="hidden lg:flex flex-col w-72 shrink-0 bg-[#0D1016] border border-zinc-800/90 rounded-2xl p-5 gap-5 self-center">
          <div>
            <div className="text-xs text-zinc-400">Current Stage</div>
            <div className="font-display text-2xl font-bold text-white mt-0.5">
              Level {hud.level}
            </div>
            <div className="text-sm text-orange-400 font-medium">
              {hud.levelName}
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-400">Score</span>
              <span className="font-mono-tabular font-bold text-white">
                {hud.score.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">High Score</span>
              <span className="font-mono-tabular font-bold text-amber-400">
                {hud.highScore.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Bricks Left</span>
              <span className="font-mono-tabular font-bold text-zinc-200">
                {hud.bricksRemaining} / {hud.bricksTotal}
              </span>
            </div>
          </div>

          <div className="border-t border-zinc-800 pt-4 text-xs text-zinc-400 space-y-1.5">
            <div className="font-semibold text-zinc-200 mb-1">Desktop Controls</div>
            <div>Move: Arrow Keys, A/D, or Mouse Drag</div>
            <div>Launch / Fire: Space or Start Button</div>
            <div>Pause: P or Escape</div>
          </div>

          <button
            type="button"
            onClick={onExitToMenu}
            className="mt-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#141821] hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </aside>
      </main>

      {/* Always-Visible Bottom Mobile Controls (LEFT · START · RIGHT) */}
      <footer className="shrink-0 w-full bg-[#0B0D13] border-t border-zinc-800/90 px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="max-w-lg mx-auto grid grid-cols-3 gap-2.5">
          <button
            type="button"
            aria-label="Move paddle left"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setMoveLeft(true);
            }}
            onPointerUp={() => setMoveLeft(false)}
            onPointerCancel={() => setMoveLeft(false)}
            onPointerLeave={() => setMoveLeft(false)}
            onContextMenu={(e) => e.preventDefault()}
            className={`min-h-[54px] rounded-xl border font-display font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-1.5 touch-none-select transition-colors cursor-pointer ${
              leftPressed
                ? 'bg-orange-500/25 border-orange-400 text-white'
                : 'bg-[#141822] border-zinc-700/80 hover:border-zinc-600 text-zinc-100'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
            <span>LEFT</span>
          </button>

          <button
            type="button"
            aria-label="Launch ball"
            onClick={handleLaunch}
            className={`min-h-[54px] rounded-xl font-display font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-1.5 touch-none-select transition-all cursor-pointer active:scale-[0.97] ${
              hud.waitingLaunch
                ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg shadow-orange-600/25'
                : hud.activeEffects.laser > 0
                ? 'bg-amber-500/20 border border-amber-400 text-amber-300'
                : 'bg-[#181C27] border border-zinc-700 text-zinc-200 hover:border-orange-500/60'
            }`}
          >
            <span>
              {hud.waitingLaunch
                ? 'START'
                : hud.activeEffects.laser > 0
                ? 'FIRE'
                : 'START'}
            </span>
          </button>

          <button
            type="button"
            aria-label="Move paddle right"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setMoveRight(true);
            }}
            onPointerUp={() => setMoveRight(false)}
            onPointerCancel={() => setMoveRight(false)}
            onPointerLeave={() => setMoveRight(false)}
            onContextMenu={(e) => e.preventDefault()}
            className={`min-h-[54px] rounded-xl border font-display font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-1.5 touch-none-select transition-colors cursor-pointer ${
              rightPressed
                ? 'bg-orange-500/25 border-orange-400 text-white'
                : 'bg-[#141822] border-zinc-700/80 hover:border-zinc-600 text-zinc-100'
            }`}
          >
            <span>RIGHT</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </footer>

      {/* PAUSE OVERLAY */}
      {screen === 'PAUSED' && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
        >
          <div className="w-full max-w-sm bg-[#0E1117] border border-zinc-800 rounded-2xl p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">
              Game Paused
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Level {hud.level} · {hud.levelName}
            </p>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onChangeScreen('PLAYING')}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Game</span>
              </button>

              <button
                type="button"
                onClick={handleRestartLevel}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#151923] hover:bg-zinc-800 border border-zinc-800 text-zinc-100 font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Level</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#151923] hover:bg-zinc-800 border border-zinc-800 text-zinc-100 font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={onExitToMenu}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-transparent hover:bg-zinc-800/60 border border-zinc-800 text-zinc-300 font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / LEVEL COMPLETED OVERLAY */}
      {screen === 'LEVEL_COMPLETE' && (
        <div
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Level Completed"
        >
          <div className="w-full max-w-sm bg-[#0E1117] border border-zinc-800 rounded-2xl p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center justify-center mx-auto mb-3">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Level Completed
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Level {hud.level} · {hud.levelName}
            </p>

            <div className="mt-5 py-3.5 border-y border-zinc-800 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Level Score</span>
                <span className="font-mono-tabular font-bold text-orange-400">
                  {hud.levelScore.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Total Score</span>
                <span className="font-mono-tabular font-bold text-white">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Best Score</span>
                <span className="font-mono-tabular font-bold text-amber-400">
                  {hud.highScore.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleNextLevel}
                className="min-h-[50px] px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white font-display font-bold text-base tracking-wide flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Next Level</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleReplayLevel}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#151923] hover:bg-zinc-800 border border-zinc-800 text-zinc-100 font-medium text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#151923] hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-medium text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>Menu</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {screen === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-40 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game Over"
        >
          <div className="w-full max-w-sm bg-[#0E1117] border border-red-900/50 rounded-2xl p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-red-500">
              Game Over
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Reached Level {hud.level} · {hud.levelName}
            </p>

            {hud.isNewHighScore && (
              <div className="mt-3 text-xs font-semibold text-amber-400">
                New High Score Achieved
              </div>
            )}

            <div className="mt-5 py-3.5 border-y border-zinc-800 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Final Score</span>
                <span className="font-mono-tabular font-bold text-white">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Best Score</span>
                <span className="font-mono-tabular font-bold text-amber-400">
                  {hud.highScore.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleRestartLevel}
                className="min-h-[50px] px-5 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 text-white font-display font-bold text-base tracking-wide flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Level</span>
              </button>

              <button
                type="button"
                onClick={onExitToMenu}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#151923] hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
