import React, { useMemo, useState } from 'react';
import { LEVEL_TEST_QUESTIONS, type CefrLevel, type LevelSkillCat } from '../data/arenaData';
import { useAuth } from '../context/AuthContext';
import { loadStorage, saveStorage, shuffleArray } from '../utils/storage';

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const IELTS_RANGES: Record<CefrLevel, string> = {
  A1: 'below 4.0',
  A2: 'below 4.0',
  B1: 'about 4.0 to 5.0',
  B2: 'about 5.5 to 6.5',
  C1: 'about 7.0 to 8.0 or higher',
};
const CAT_LABELS: Record<LevelSkillCat, string> = {
  G: 'Grammar',
  V: 'Vocabulary',
  R: 'Reading',
};

interface LevelTestSectionProps {
  onApplyLevelToPlan: (level: CefrLevel) => void;
  onProgressUpdate: () => void;
}

export const LevelTestSection: React.FC<LevelTestSectionProps> = ({
  onApplyLevelToPlan,
  onProgressUpdate,
}) => {
  const { user, syncStudyProgress } = useAuth();
  const [seed, setSeed] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [validationMsg, setValidationMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const items = useMemo(() => {
    return LEVEL_TEST_QUESTIONS.map((item) => ({
      ...item,
      options: shuffleArray([item.correct, ...item.wrong]),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  const answeredCount = Object.keys(answers).length;
  const totalCount = items.length;

  const result = useMemo(() => {
    if (!submitted) return null;
    const levelCorrect: Record<CefrLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    const levelTotal: Record<CefrLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    const catCorrect: Record<LevelSkillCat, number> = { G: 0, V: 0, R: 0 };
    const catTotal: Record<LevelSkillCat, number> = { G: 0, V: 0, R: 0 };
    const missed: { id: number; q: string; correct: string }[] = [];

    let totalCorrect = 0;
    items.forEach((item) => {
      levelTotal[item.level]++;
      catTotal[item.cat]++;
      if (answers[item.id] === item.correct) {
        totalCorrect++;
        levelCorrect[item.level]++;
        catCorrect[item.cat]++;
      } else {
        missed.push({ id: item.id, q: item.q, correct: item.correct });
      }
    });

    let estIndex = -1;
    for (let k = 0; k < LEVELS.length; k++) {
      if (levelCorrect[LEVELS[k]] >= 3) {
        estIndex = k;
      } else {
        break;
      }
    }

    const estimatedLabel = estIndex >= 0 ? LEVELS[estIndex] : 'Below A1';
    const planLevel: CefrLevel = estIndex >= 0 ? LEVELS[estIndex] : 'A1';
    const ieltsRange = estIndex >= 0 ? IELTS_RANGES[LEVELS[estIndex]] : 'below 4.0';

    return {
      totalCorrect,
      estimatedLabel,
      planLevel,
      ieltsRange,
      levelCorrect,
      levelTotal,
      catCorrect,
      catTotal,
      missed,
    };
  }, [submitted, items, answers]);

  const handleFinish = () => {
    const left = totalCount - answeredCount;
    if (left > 0) {
      setValidationMsg(`Please answer all questions (${left} remaining).`);
      return;
    }
    setValidationMsg('');
    setSubmitted(true);

    // Compute and persist CEFR profile
    const levelCorrect: Record<CefrLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0 };
    items.forEach((item) => {
      if (answers[item.id] === item.correct) {
        levelCorrect[item.level]++;
      }
    });
    let estIndex = -1;
    for (let k = 0; k < LEVELS.length; k++) {
      if (levelCorrect[LEVELS[k]] >= 3) estIndex = k;
      else break;
    }
    const lvl: CefrLevel = estIndex >= 0 ? LEVELS[estIndex] : 'A1';
    saveStorage('profile', {
      level: lvl,
      date: new Date().toISOString().slice(0, 10),
    });
    if (user) {
      const known = loadStorage<number[]>('known', []);
      void syncStudyProgress(lvl, known);
    }
    onProgressUpdate();
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
    setValidationMsg('');
    setSeed((s) => s + 1);
  };

  return (
    <section id="level-test" className="py-6 sm:py-10">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
              Free English level test (A1 to C1)
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
              Twenty-five graded questions spanning beginner (A1) to advanced (C1).
              Receive an estimated CEFR level, indicative IELTS range, and skill
              breakdown.
            </p>
          </div>
          <span className="tabular-nums shrink-0 text-sm font-semibold text-[#12633F] dark:text-[#3DBB7D]">
            {answeredCount} of {totalCount} answered
          </span>
        </div>

        <div className="mt-6 rounded-2xl border border-[#D5DED7] bg-white p-5 sm:p-7 dark:border-[#1E352A] dark:bg-[#10241B]">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E5ECE7] dark:bg-[#1E352A]">
            <div
              className="h-full bg-[#12633F] transition-all duration-200 dark:bg-[#3DBB7D]"
              style={{ width: `${(answeredCount / totalCount) * 100}%` }}
            />
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {items.map((item, idx) => (
              <fieldset
                key={item.id}
                className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]"
              >
                <legend className="text-sm font-semibold leading-snug text-[#0B2E22] dark:text-[#EAF3EC]">
                  {idx + 1}. {item.q}
                </legend>
                <div className="mt-3 space-y-1.5">
                  {item.options.map((opt) => {
                    const checked = answers[item.id] === opt;
                    return (
                      <label
                        key={opt}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                          checked
                            ? 'border-[#12633F] bg-[#12633F]/10 font-medium text-[#0B2E22] dark:border-[#3DBB7D] dark:bg-[#3DBB7D]/15 dark:text-[#EAF3EC]'
                            : 'border-[#D5DED7] bg-white text-[#4D6358] hover:border-[#12633F]/40 dark:border-[#21392D] dark:bg-[#10241B] dark:text-[#B4C7BC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`level-q-${item.id}`}
                          checked={checked}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [item.id]: opt }))
                          }
                          className="accent-[#12633F] dark:accent-[#3DBB7D]"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleFinish}
              className="shrink-0 whitespace-nowrap rounded-lg bg-[#12633F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
            >
              See my result
            </button>
            <button
              type="button"
              onClick={handleRetake}
              className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-4 py-2.5 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
            >
              Retake test
            </button>
            {validationMsg && (
              <p
                aria-live="polite"
                className="text-sm font-medium text-[#B3261E] dark:text-[#FF8A80]"
              >
                {validationMsg}
              </p>
            )}
          </div>

          {result && (
            <div
              aria-live="polite"
              className="mt-8 border-t border-[#E5ECE7] pt-7 dark:border-[#1E352A]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                    Diagnostic Estimate
                  </div>
                  <h3 className="mt-1 font-display text-2xl font-extrabold text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
                    Estimated CEFR level: {result.estimatedLabel}
                  </h3>
                  <p className="mt-1.5 text-sm text-[#4D6358] dark:text-[#9DB3A5]">
                    Score: <strong className="tabular-nums">{result.totalCorrect}</strong>{' '}
                    of {totalCount} · Indicative IELTS range: {result.ieltsRange} · Quick
                    practice estimate, not an official score.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onApplyLevelToPlan(result.planLevel)}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
                >
                  Build my {result.planLevel} study plan →
                </button>
              </div>

              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                  <h4 className="font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    Breakdown by CEFR level
                  </h4>
                  <div className="mt-3 space-y-2.5">
                    {LEVELS.map((lvl) => {
                      const c = result.levelCorrect[lvl];
                      const t = result.levelTotal[lvl];
                      return (
                        <div key={lvl} className="grid grid-cols-12 items-center gap-3 text-sm">
                          <span className="col-span-2 font-semibold text-[#0B2E22] dark:text-[#EAF3EC]">
                            {lvl}
                          </span>
                          <span className="tabular-nums col-span-3 text-xs text-[#4D6358] dark:text-[#9DB3A5]">
                            {c} of {t}
                          </span>
                          <div className="col-span-7 h-2 overflow-hidden rounded-full bg-[#E5ECE7] dark:bg-[#1E352A]">
                            <div
                              className="h-full bg-[#12633F] dark:bg-[#3DBB7D]"
                              style={{ width: `${(c / t) * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                  <h4 className="font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    Breakdown by skill
                  </h4>
                  <div className="mt-3 space-y-2.5">
                    {(Object.keys(CAT_LABELS) as LevelSkillCat[]).map((cat) => {
                      const c = result.catCorrect[cat];
                      const t = result.catTotal[cat];
                      return (
                        <div key={cat} className="grid grid-cols-12 items-center gap-3 text-sm">
                          <span className="col-span-4 font-semibold text-[#0B2E22] dark:text-[#EAF3EC]">
                            {CAT_LABELS[cat]}
                          </span>
                          <span className="tabular-nums col-span-2 text-xs text-[#4D6358] dark:text-[#9DB3A5]">
                            {c}/{t}
                          </span>
                          <div className="col-span-6 h-2 overflow-hidden rounded-full bg-[#E5ECE7] dark:bg-[#1E352A]">
                            <div
                              className="h-full bg-[#12633F] dark:bg-[#3DBB7D]"
                              style={{ width: `${(c / t) * 100}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {result.missed.length > 0 && (
                <div className="mt-6 rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                  <h4 className="font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    Questions to review ({result.missed.length})
                  </h4>
                  <ul className="mt-3 space-y-2 text-sm text-[#4D6358] dark:text-[#B4C7BC]">
                    {result.missed.map((m) => (
                      <li key={m.id}>
                        <span className="font-semibold text-[#0B2E22] dark:text-[#EAF3EC]">
                          {m.id}. {m.q}
                        </span>{' '}
                        — Correct answer:{' '}
                        <strong className="text-[#12633F] dark:text-[#3DBB7D]">
                          {m.correct}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
