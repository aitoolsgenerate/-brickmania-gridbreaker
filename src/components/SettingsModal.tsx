import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  BALL_COLOR_OPTIONS,
  BRICK_THEME_OPTIONS,
  PADDLE_COLOR_OPTIONS,
} from '../game/constants';
import type { GameSettings } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggle = (key: 'soundEnabled' | 'musicEnabled' | 'screenShake') => {
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="w-full max-w-md max-h-[88dvh] bg-[#0E1117] border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="font-display text-xl font-bold text-white">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-sm overflow-y-auto">
          {/* Ball Color */}
          <div>
            <div className="font-semibold text-zinc-100 mb-2">Ball Color</div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {BALL_COLOR_OPTIONS.map((opt) => {
                const active = settings.ballColor === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, ballColor: opt.id })
                    }
                    className={`min-h-[48px] px-2 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      active
                        ? 'bg-zinc-800 border-orange-400 text-white'
                        : 'bg-[#131720] border-zinc-800 hover:border-zinc-700 text-zinc-400'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/40"
                      style={{
                        backgroundColor: opt.fill,
                        boxShadow: `0 0 8px ${opt.glow}`,
                      }}
                    />
                    <span className="text-[11px] font-medium">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stick / Paddle Color */}
          <div className="border-t border-zinc-800/80 pt-4">
            <div className="font-semibold text-zinc-100 mb-2">
              Stick (Paddle) Color
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {PADDLE_COLOR_OPTIONS.map((opt) => {
                const active = settings.paddleColor === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, paddleColor: opt.id })
                    }
                    className={`min-h-[48px] px-2 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-zinc-800 border-orange-400 text-white'
                        : 'bg-[#131720] border-zinc-800 hover:border-zinc-700 text-zinc-400'
                    }`}
                  >
                    <span
                      className="w-8 h-2.5 rounded-full"
                      style={{
                        background: `linear-gradient(180deg, ${opt.top}, ${opt.bottom})`,
                        boxShadow: `0 0 8px ${opt.glow}`,
                      }}
                    />
                    <span className="text-[11px] font-medium">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bricks Color Theme */}
          <div className="border-t border-zinc-800/80 pt-4">
            <div className="font-semibold text-zinc-100 mb-2">
              Bricks Color Theme
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BRICK_THEME_OPTIONS.map((opt) => {
                const active = settings.brickTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ ...settings, brickTheme: opt.id })
                    }
                    className={`min-h-[48px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? 'bg-zinc-800 border-orange-400 text-white'
                        : 'bg-[#131720] border-zinc-800 hover:border-zinc-700 text-zinc-300'
                    }`}
                  >
                    <span className="text-xs font-medium">{opt.label}</span>
                    <span className="flex items-center gap-0.5 shrink-0">
                      {opt.preview.map((hex, i) => (
                        <span
                          key={i}
                          className="w-3 h-3 rounded-[2px]"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound Effects */}
          <div className="border-t border-zinc-800/80 pt-4 flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-zinc-100">Sound Effects</div>
              <div className="text-xs text-zinc-400">
                Arcade hits, explosions, and power-up chimes
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => toggle('soundEnabled')}
              className={`min-h-[36px] min-w-[64px] px-3 rounded-lg font-medium text-xs transition-colors cursor-pointer ${
                settings.soundEnabled
                  ? 'bg-orange-500 text-white'
                  : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {settings.soundEnabled ? 'On' : 'Off'}
            </button>
          </div>

          {/* Background Music */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-zinc-100">Arcade Music</div>
              <div className="text-xs text-zinc-400">
                Optional synthesized retro synth loop
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.musicEnabled}
              onClick={() => toggle('musicEnabled')}
              className={`min-h-[36px] min-w-[64px] px-3 rounded-lg font-medium text-xs transition-colors cursor-pointer ${
                settings.musicEnabled
                  ? 'bg-orange-500 text-white'
                  : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {settings.musicEnabled ? 'On' : 'Off'}
            </button>
          </div>

          {/* Screen Shake */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-semibold text-zinc-100">Screen Shake</div>
              <div className="text-xs text-zinc-400">
                Subtle impact tremor on explosions
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.screenShake}
              onClick={() => toggle('screenShake')}
              className={`min-h-[36px] min-w-[64px] px-3 rounded-lg font-medium text-xs transition-colors cursor-pointer ${
                settings.screenShake
                  ? 'bg-orange-500 text-white'
                  : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {settings.screenShake ? 'On' : 'Off'}
            </button>
          </div>

          {/* Button Paddle Speed */}
          <div className="border-t border-zinc-800/80 pt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-zinc-100">
                Button Paddle Speed
              </span>
              <span className="font-mono-tabular text-xs text-orange-400">
                {Math.round(settings.paddleSpeed * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.4}
              step={0.1}
              value={settings.paddleSpeed}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  paddleSpeed: Number(e.target.value),
                })
              }
              className="w-full accent-orange-500 cursor-pointer"
            />
          </div>

          {/* Reset Progress */}
          <div className="border-t border-zinc-800/80 pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-red-900/60 bg-red-950/30 hover:bg-red-950/60 text-red-300 font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Reset Saved High Scores &amp; Levels</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 px-5 py-3.5 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
