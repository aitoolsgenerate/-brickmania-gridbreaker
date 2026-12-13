import { Check, Lock, ShieldAlert, Sparkles, X } from 'lucide-react';
import { getAllHandcraftedLevelSummaries } from '../game/levels';
import type { ProgressData } from '../types/game';

interface LevelSelectModalProps {
  progress: ProgressData;
  onSelectLevel: (levelNumber: number) => void;
  onClose: () => void;
}

export function LevelSelectModal({
  progress,
  onSelectLevel,
  onClose,
}: LevelSelectModalProps) {
  const levels = getAllHandcraftedLevelSummaries();
  const hasEndless = progress.unlockedLevel > 30;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Level Selection"
    >
      <div className="w-full max-w-2xl max-h-[88dvh] bg-[#0E1117] border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Level Selection
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              30 grid formations · Endless procedural sectors after Level 30
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close level selection"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Level Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 gap-3">
          {levels.map((lvl) => {
            const isUnlocked = lvl.levelNumber <= progress.unlockedLevel;
            const isCompleted = progress.completedLevels.includes(lvl.levelNumber);
            const best = progress.levelBestScores[lvl.levelNumber];

            return (
              <button
                key={lvl.levelNumber}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectLevel(lvl.levelNumber)}
                className={`min-h-[92px] p-3 rounded-xl border text-left flex flex-col justify-between transition-all ${
                  isUnlocked
                    ? lvl.isBoss
                      ? 'bg-[#191114] border-red-900/70 hover:border-orange-500 cursor-pointer active:scale-[0.98]'
                      : 'bg-[#131720] border-zinc-800 hover:border-orange-500 cursor-pointer active:scale-[0.98]'
                    : 'bg-[#0B0D12] border-zinc-900 opacity-50 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono-tabular text-sm font-bold text-orange-400">
                    {String(lvl.levelNumber).padStart(2, '0')}
                  </span>
                  {!isUnlocked ? (
                    <Lock className="w-3.5 h-3.5 text-zinc-600" />
                  ) : isCompleted ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : lvl.isBoss ? (
                    <ShieldAlert className="w-4 h-4 text-red-400" />
                  ) : null}
                </div>

                <div className="mt-2">
                  <div className="text-sm font-semibold text-zinc-100 truncate">
                    {lvl.name}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                    {lvl.isBoss
                      ? 'Boss Stage'
                      : best
                      ? `Best ${best.toLocaleString()}`
                      : isUnlocked
                      ? 'Ready'
                      : 'Locked'}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Procedural Sector Card */}
          <button
            type="button"
            disabled={!hasEndless}
            onClick={() => onSelectLevel(Math.max(31, progress.unlockedLevel))}
            className={`col-span-2 sm:col-span-4 min-h-[72px] p-4 rounded-xl border text-left flex items-center justify-between transition-all ${
              hasEndless
                ? 'bg-[#151822] border-amber-600/50 hover:border-amber-400 cursor-pointer'
                : 'bg-[#0B0D12] border-zinc-900 opacity-55 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-white">
                  Procedural Endless Sectors (Level 31+)
                </div>
                <div className="text-xs text-zinc-400">
                  {hasEndless
                    ? `Continue from Sector ${progress.unlockedLevel}`
                    : 'Complete Level 30 to unlock infinite procedural sectors'}
                </div>
              </div>
            </div>
            {!hasEndless && <Lock className="w-4 h-4 text-zinc-600 shrink-0" />}
          </button>
        </div>
      </div>
    </div>
  );
}
