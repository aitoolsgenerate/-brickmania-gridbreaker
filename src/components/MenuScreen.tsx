import {
  Grid3X3,
  HelpCircle,
  Play,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ProgressData } from '../types/game';

interface MenuScreenProps {
  progress: ProgressData;
  soundEnabled: boolean;
  onPlayGame: (levelNumber?: number) => void;
  onOpenLevelSelect: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
}

const PREVIEW_BRICKS = [
  'bg-red-500',
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-400',
  'bg-orange-500',
  'bg-red-500',
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-400',
  'bg-yellow-300',
  'bg-amber-500',
  'bg-yellow-300',
  'bg-amber-400',
  'bg-orange-500',
  'bg-amber-700',
  'bg-orange-500',
  'bg-red-500',
  'bg-amber-400',
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-700',
];

export function MenuScreen({
  progress,
  soundEnabled,
  onPlayGame,
  onOpenLevelSelect,
  onOpenHowToPlay,
  onOpenSettings,
  onToggleSound,
}: MenuScreenProps) {
  const resumeLevel = progress.unlockedLevel;

  return (
    <div className="min-h-dvh w-full bg-[#060709] text-zinc-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top minimal bar */}
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs sm:text-sm text-zinc-400">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Best Score</span>
          <span className="font-mono-tabular font-bold text-zinc-100">
            {progress.highScore.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
          className="min-h-[44px] px-3.5 rounded-lg bg-[#11141B] border border-zinc-800 hover:border-zinc-700 text-zinc-200 flex items-center gap-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-4 h-4 text-orange-400" />
              <span>Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4 text-zinc-500" />
              <span>Sound Off</span>
            </>
          )}
        </button>
      </header>

      {/* Center Hero Arcade Cabinet Card */}
      <main className="w-full max-w-xl mx-auto my-auto py-6 flex flex-col items-center text-center">
        {/* Decorative Mini Grid Matrix */}
        <div
          aria-hidden="true"
          className="grid grid-cols-7 gap-1 p-2.5 rounded-xl bg-[#0D1016] border border-zinc-800/90 mb-6 shadow-lg shadow-black/60"
        >
          {PREVIEW_BRICKS.map((cls, i) => (
            <div key={i} className={`w-4 h-4 sm:w-5 sm:h-5 rounded-[2px] ${cls}`} />
          ))}
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white text-balance">
          BRICK MANIA
        </h1>
        <p className="mt-2 text-sm sm:text-base text-zinc-400 tracking-wide">
          Grid Breaker · 30+ Arcade Formations
        </p>

        {/* Unboxed Progress Summary */}
        <div className="mt-5 flex items-center justify-center gap-3 text-xs sm:text-sm text-zinc-400">
          <span>
            Unlocked{' '}
            <strong className="font-mono-tabular text-zinc-100">
              Level {resumeLevel}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Cleared{' '}
            <strong className="font-mono-tabular text-zinc-100">
              {progress.completedLevels.length}
            </strong>
          </span>
        </div>

        {/* Action Stack */}
        <div className="mt-8 w-full max-w-sm flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onPlayGame(resumeLevel)}
            className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-400 hover:to-red-500 active:scale-[0.99] text-white font-display font-bold text-lg tracking-wide flex items-center justify-center gap-2.5 shadow-lg shadow-orange-600/20 transition-all cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {resumeLevel > 1 ? `Play Game · Level ${resumeLevel}` : 'Play Game'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#11141B] hover:bg-[#171B24] border border-zinc-800 hover:border-zinc-700 text-zinc-100 font-medium text-sm sm:text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
          >
            <Grid3X3 className="w-4 h-4 text-orange-400" />
            <span>Level Selection</span>
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-[#11141B] hover:bg-[#171B24] border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <span>How to Play</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-[#11141B] hover:bg-[#171B24] border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-zinc-400" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="w-full max-w-4xl mx-auto text-center text-xs text-zinc-500">
        Drag paddle on screen, tap Left / Right buttons, or use Arrow Keys &amp; Space
      </footer>
    </div>
  );
}
