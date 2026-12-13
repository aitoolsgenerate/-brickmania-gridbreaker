import { X } from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
}

const BRICK_TYPES = [
  {
    name: 'Normal Bricks',
    desc: 'Red, orange, yellow, or brown. Shatter in one hit.',
    swatch: 'bg-red-500',
  },
  {
    name: 'Strong Bricks',
    desc: 'Reinforced armor requiring 2 to 3 hits to break.',
    swatch: 'bg-amber-800 ring-1 ring-amber-400/40',
  },
  {
    name: 'Golden Bricks',
    desc: 'High-value gilded squares awarding bonus points.',
    swatch: 'bg-amber-400',
  },
  {
    name: 'Explosive Bricks',
    desc: 'Detonate nearby bricks and trigger chain blasts.',
    swatch: 'bg-orange-600 ring-1 ring-yellow-300',
  },
  {
    name: 'Mystery Bricks',
    desc: 'Marked with "?". Release random falling power-ups.',
    swatch: 'bg-sky-500',
  },
];

const POWER_UPS = [
  { code: '3X', name: 'Multi-Ball', desc: 'Splits active ball into 3 balls', color: 'text-sky-400 border-sky-400' },
  { code: 'FB', name: 'Fireball', desc: 'Plows straight through normal bricks', color: 'text-orange-400 border-orange-400' },
  { code: 'WD', name: 'Wide Paddle', desc: 'Expands paddle width for 12s', color: 'text-emerald-400 border-emerald-400' },
  { code: 'SL', name: 'Slow Ball', desc: 'Reduces ball speed for control', color: 'text-blue-400 border-blue-400' },
  { code: 'LZ', name: 'Laser Paddle', desc: 'Fires twin upward laser bolts', color: 'text-amber-400 border-amber-400' },
  { code: '+1', name: 'Extra Life', desc: 'Grants one additional life', color: 'text-rose-400 border-rose-400' },
];

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="How to Play"
    >
      <div className="w-full max-w-xl max-h-[88dvh] bg-[#0E1117] border border-zinc-800 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <h2 className="font-display text-xl font-bold text-white">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6 text-sm">
          <section>
            <h3 className="font-display text-base font-bold text-orange-400 mb-2">
              Controls
            </h3>
            <ul className="space-y-1.5 text-zinc-300">
              <li>
                <strong className="text-white">Touch &amp; Mobile:</strong> Press and hold{' '}
                <span className="text-zinc-100 font-medium">LEFT / RIGHT</span> buttons or drag your finger anywhere on the playfield. Tap{' '}
                <span className="text-zinc-100 font-medium">START</span> to launch the ball.
              </li>
              <li>
                <strong className="text-white">Desktop:</strong> Move with{' '}
                <span className="text-zinc-100 font-medium">Arrow Keys / A &amp; D</span> or mouse drag. Press{' '}
                <span className="text-zinc-100 font-medium">Space</span> to launch and{' '}
                <span className="text-zinc-100 font-medium">P</span> to pause.
              </li>
            </ul>
          </section>

          <section className="border-t border-zinc-800/80 pt-5">
            <h3 className="font-display text-base font-bold text-orange-400 mb-3">
              Brick Types
            </h3>
            <div className="space-y-2.5">
              {BRICK_TYPES.map((brick) => (
                <div key={brick.name} className="flex items-center gap-3">
                  <div className={`w-5 h-5 rounded-[2px] shrink-0 ${brick.swatch}`} />
                  <div>
                    <span className="font-semibold text-zinc-100">{brick.name}</span>
                    <span className="text-zinc-400"> · {brick.desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-zinc-800/80 pt-5">
            <h3 className="font-display text-base font-bold text-orange-400 mb-3">
              Power-Ups
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {POWER_UPS.map((pu) => (
                <div key={pu.code} className="flex items-center gap-3">
                  <span
                    className={`w-9 h-6 rounded border font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0 bg-[#080A0F] ${pu.color}`}
                  >
                    {pu.code}
                  </span>
                  <div>
                    <div className="font-semibold text-zinc-100 text-xs sm:text-sm">
                      {pu.name}
                    </div>
                    <div className="text-xs text-zinc-400">{pu.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="px-5 py-3.5 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
