import React, { useMemo, useState } from 'react';
import { GRAMMAR_LESSONS } from '../data/arenaData';
import { shuffleArray } from '../utils/storage';

export const GrammarLabSection: React.FC = () => {
  const [lessonIndex, setLessonIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const lesson = GRAMMAR_LESSONS[lessonIndex];

  const shuffledQuestions = useMemo(() => {
    return lesson.questions.map((q) => ({
      ...q,
      options: shuffleArray([q.correct, ...q.wrong]),
    }));
  }, [lesson]);

  const correctCount = shuffledQuestions.filter(
    (q, idx) => answers[idx] === q.correct
  ).length;
  const answeredCount = Object.keys(answers).length;

  const handleSelectLesson = (idx: number) => {
    setLessonIndex(idx);
    setAnswers({});
  };

  return (
    <section id="grammar" className="py-6 sm:py-10">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div>
          <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
            Grammar practice lab
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
            Build the grammatical range behind a higher writing and speaking band.
            Choose a lesson, read the rule, and test yourself with instant explanations.
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-[#D5DED7] bg-white p-5 sm:p-7 dark:border-[#1E352A] dark:bg-[#10241B]">
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-[#F0F4F1] p-1.5 dark:bg-[#0A1812]">
            {GRAMMAR_LESSONS.map((item, idx) => {
              const active = idx === lessonIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectLesson(idx)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ${
                    active
                      ? 'bg-[#12633F] text-white shadow-xs dark:bg-[#3DBB7D] dark:text-[#06150E]'
                      : 'text-[#4D6358] hover:text-[#0B2E22] dark:text-[#9DB3A5] dark:hover:text-[#EAF3EC]'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
          </div>

          <div className="mt-6 border-b border-[#E5ECE7] pb-5 dark:border-[#1E352A]">
            <h3 className="font-display text-xl font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
              {lesson.title}
            </h3>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#B4C7BC]">
              {lesson.summary}
            </p>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {shuffledQuestions.map((q, qIdx) => {
              const picked = answers[qIdx];
              const isLocked = picked !== undefined;
              const isRight = picked === q.correct;
              return (
                <fieldset
                  key={q.q}
                  className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]"
                >
                  <legend className="text-sm font-semibold text-[#0B2E22] dark:text-[#EAF3EC]">
                    {qIdx + 1}. {q.q}
                  </legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {q.options.map((opt) => {
                      const active = picked === opt;
                      return (
                        <label
                          key={opt}
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                            active
                              ? 'border-[#12633F] bg-[#12633F]/10 font-medium text-[#0B2E22] dark:border-[#3DBB7D] dark:bg-[#3DBB7D]/15 dark:text-[#EAF3EC]'
                              : 'border-[#D5DED7] bg-white text-[#4D6358] dark:border-[#21392D] dark:bg-[#10241B] dark:text-[#B4C7BC]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`grammar-${lesson.id}-${qIdx}`}
                            checked={active}
                            disabled={isLocked}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [qIdx]: opt }))
                            }
                            className="accent-[#12633F] dark:accent-[#3DBB7D]"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                  {isLocked && (
                    <p
                      className={`mt-2.5 text-xs font-medium leading-relaxed ${
                        isRight
                          ? 'text-[#12633F] dark:text-[#6EDBA3]'
                          : 'text-[#B3261E] dark:text-[#FF8A80]'
                      }`}
                    >
                      {isRight
                        ? `Correct. ${q.explanation}`
                        : `Not quite — answer is “${q.correct}”. ${q.explanation}`}
                    </p>
                  )}
                </fieldset>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p
              aria-live="polite"
              className="tabular-nums text-sm font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
            >
              {answeredCount === shuffledQuestions.length
                ? `Lesson score: ${correctCount} of ${shuffledQuestions.length}`
                : `${answeredCount} of ${shuffledQuestions.length} answered`}
            </p>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3.5 py-1.5 text-xs font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
              >
                Reset lesson
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
