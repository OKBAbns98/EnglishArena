import React from 'react';
import { ArrowRight, Minus, Plus, Moon, Sun } from 'lucide-react';
import { SKILL_NAMES, type SkillKey } from '../data/arenaData';
import { getBandDescriptor, roundIeltsBand } from '../utils/storage';

interface HeroScoreboardProps {
  scores: Record<SkillKey, number>;
  targetBand: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUpdateScore: (skill: SkillKey, delta: number) => void;
  onUpdateTarget: (delta: number) => void;
  onStartPractice: () => void;
  onOpenLevelTest: () => void;
  onOpenTools: () => void;
}

export const HeroScoreboard: React.FC<HeroScoreboardProps> = ({
  scores,
  targetBand,
  theme,
  onToggleTheme,
  onUpdateScore,
  onUpdateTarget,
  onStartPractice,
  onOpenLevelTest,
  onOpenTools,
}) => {
  const overall = roundIeltsBand(scores);
  const descriptor = getBandDescriptor(overall);
  const gaps = (Object.keys(SKILL_NAMES) as SkillKey[])
    .filter((k) => scores[k] < targetBand)
    .map((k) => `${SKILL_NAMES[k]} (+${(targetBand - scores[k]).toFixed(1)})`);

  return (
    <section
      id="top"
      className="mx-auto max-w-6xl px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
            <span>Academic &amp; General Training</span>
            <span aria-hidden="true">·</span>
            <span>CEFR A1 to C1</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 font-medium text-[#0B2E22] underline-offset-4 hover:underline dark:text-[#EAF3EC]"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Light mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dark mode</span>
                </>
              )}
            </button>
          </div>

          <h1 className="text-balance font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[#0B2E22] sm:text-5xl lg:text-[3.6rem] dark:text-[#EAF3EC]">
            Train for every band of the IELTS.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4D6358] sm:text-lg dark:text-[#9DB3A5]">
            Practise reading, listening, writing, speaking, grammar, and academic
            vocabulary in one focused workspace, with live band tracking and
            examiner-style feedback.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onStartPractice}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#12633F] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0D4D31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12633F] dark:bg-[#3DBB7D] dark:text-[#06150E] dark:hover:bg-[#52CE91]"
            >
              <span>Open Practice Room</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenLevelTest}
              className="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg border border-[#D5DED7] bg-white px-5 py-3 text-sm font-semibold text-[#0B2E22] transition-colors duration-150 hover:border-[#0B2E22]/35 hover:bg-[#F0F4F1] dark:border-[#21392D] dark:bg-[#10241B] dark:text-[#EAF3EC] dark:hover:bg-[#152E23]"
            >
              Take 25-Q Level Test
            </button>

            <button
              type="button"
              onClick={onOpenTools}
              className="inline-flex shrink-0 cursor-pointer items-center px-2 py-2 text-sm font-semibold text-[#12633F] underline-offset-4 hover:underline dark:text-[#3DBB7D]"
            >
              Browse all tools
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            role="group"
            aria-labelledby="scoreboard-heading"
            className="rounded-2xl border border-[#174634] bg-[#0B2E22] p-6 text-[#EAF3EC] shadow-sm sm:p-7 dark:border-[#21392D] dark:bg-[#0E2219]"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2
                  id="scoreboard-heading"
                  className="font-display text-lg font-bold text-white"
                >
                  Band Score Calculator
                </h2>
                <p className="mt-0.5 text-sm text-[#A5BDB0]">
                  Adjust each skill in 0.5 increments to calculate your overall band.
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {(Object.keys(SKILL_NAMES) as SkillKey[]).map((key) => (
                <div
                  key={key}
                  className="rounded-xl border border-white/10 bg-white/[0.06] p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#C5D8CD]">
                      {SKILL_NAMES[key]}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="tabular-nums font-display text-3xl font-extrabold text-[#FFC83D] sm:text-4xl">
                      {scores[key].toFixed(1)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateScore(key, -0.5)}
                        disabled={scores[key] <= 0}
                        aria-label={`Decrease ${SKILL_NAMES[key]} band`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/12 text-white transition-colors duration-150 hover:bg-white/24 disabled:opacity-35"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateScore(key, 0.5)}
                        disabled={scores[key] >= 9}
                        aria-label={`Increase ${SKILL_NAMES[key]} band`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/12 text-white transition-colors duration-150 hover:bg-white/24 disabled:opacity-35"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              aria-live="polite"
              className="mt-3.5 flex items-center justify-between gap-4 rounded-xl bg-[#FFC83D] px-5 py-4 text-[#0B2E22]"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#0B2E22]/75">
                  Estimated Overall Band
                </div>
                <div className="mt-0.5 text-base font-bold">{descriptor}</div>
              </div>
              <div className="tabular-nums font-display text-4xl font-extrabold leading-none sm:text-5xl">
                {overall.toFixed(1)}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
              <div className="text-sm text-[#C5D8CD]">Target overall band</div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateTarget(-0.5)}
                  disabled={targetBand <= 4}
                  aria-label="Decrease target band"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/12 text-white transition-colors duration-150 hover:bg-white/24 disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="tabular-nums min-w-[2.5rem] text-center font-display text-xl font-bold text-white">
                  {targetBand.toFixed(1)}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateTarget(0.5)}
                  disabled={targetBand >= 9}
                  aria-label="Increase target band"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/12 text-white transition-colors duration-150 hover:bg-white/24 disabled:opacity-35"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <p aria-live="polite" className="mt-2.5 text-sm text-[#A5BDB0]">
              {gaps.length > 0
                ? `Priority gap: ${gaps.join(' · ')}`
                : 'All four skills meet or exceed your target band.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
