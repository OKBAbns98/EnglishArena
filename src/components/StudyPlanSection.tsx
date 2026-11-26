import React, { useEffect, useState } from 'react';
import { Copy, Printer } from 'lucide-react';
import type { CefrLevel, SkillKey } from '../data/arenaData';
import { loadStorage, saveStorage } from '../utils/storage';

type PlanSkillKey = SkillKey | 'V';

const LEVEL_MIDPOINT: Record<CefrLevel, number> = {
  A1: 2.5,
  A2: 3.5,
  B1: 4.5,
  B2: 6.0,
  C1: 7.5,
};

const PILLAR_LABELS: Record<PlanSkillKey, string> = {
  L: 'Listening',
  R: 'Reading',
  W: 'Writing',
  S: 'Speaking',
  V: 'Grammar & Vocabulary',
};

const BASE_WEIGHTS: Record<PlanSkillKey, number> = {
  L: 20,
  R: 20,
  W: 25,
  S: 20,
  V: 15,
};

const SKILL_TIPS: Record<PlanSkillKey, string> = {
  L: 'Listen once without pausing, then read the transcript and note every word you missed. Practise numbers, dates, and names because small slips cost marks.',
  R: 'Skim headings and first lines before reading the questions. Review every wrong answer and locate the exact sentence that proves the right one.',
  W: 'Plan for five minutes and answer every part of the prompt. Compare your draft with a model outline, then rewrite an improved paragraph two days later.',
  S: 'Speak aloud every day, even for five minutes, and record yourself. Extend answers with a reason and a concrete example instead of stopping after one sentence.',
  V: 'Learn words in natural phrases with an example sentence of your own. Keep a mistakes log and resolve the same three recurring grammar errors each week.',
};

function getDayTasks(skill: PlanSkillKey, testType: 'A' | 'G'): [string, string] {
  const map: Record<PlanSkillKey, [string, string]> = {
    L: [
      'One recording with transcript review, then list missed words.',
      'Spelling and numbers drill, then one more timed recording.',
    ],
    R: [
      'One timed passage, then verify evidence for every mistake.',
      'Skimming practice across two passages with strict pacing.',
    ],
    W: [
      'One Task 2 essay in 40 minutes, then check paragraph cohesion.',
      testType === 'A'
        ? 'One Task 1 chart report in 20 minutes covering overview and key figures.'
        : 'One Task 1 letter in 20 minutes matching the required register.',
    ],
    S: [
      'Two Part 2 cue cards with 1 minute of keyword planning.',
      'Part 1 and Part 3 questions aloud with reasons and examples.',
    ],
    V: [
      'Ten academic words in sentences plus one grammar lab lesson.',
      'Review saved vocabulary cards and redo missed grammar items.',
    ],
  };
  return map[skill];
}

interface StudyPlanSectionProps {
  externalLevel: CefrLevel | null;
  onGoToLevelTest: () => void;
}

export const StudyPlanSection: React.FC<StudyPlanSectionProps> = ({
  externalLevel,
  onGoToLevelTest,
}) => {
  const saved = loadStorage<Record<string, string>>('plan', {});
  const profile = loadStorage<{ level?: CefrLevel }>('profile', {});

  const [level, setLevel] = useState<CefrLevel>(
    (saved.lv as CefrLevel) || profile.level || 'B1'
  );
  const [target, setTarget] = useState(saved.tg || '6.5');
  const [weeks, setWeeks] = useState(saved.wk || '12');
  const [hours, setHours] = useState(saved.hr || '8');
  const [weakest, setWeakest] = useState<'' | SkillKey>(
    (saved.wsk as '' | SkillKey) || ''
  );
  const [testType, setTestType] = useState<'A' | 'G'>(
    (saved.tp as 'A' | 'G') || 'A'
  );
  const [generated, setGenerated] = useState(false);
  const [copyMsg, setCopyMsg] = useState('');

  useEffect(() => {
    if (externalLevel) {
      setLevel(externalLevel);
      setGenerated(true);
    }
  }, [externalLevel]);

  const parsedWeeks = Math.max(1, Math.min(52, parseInt(weeks, 10) || 1));
  const parsedHours = Number(hours);
  const parsedTarget = Number(target);
  const gap = parsedTarget - LEVEL_MIDPOINT[level];

  let verdict =
    'Your current level is already close to your target, so focus on exam technique and timing.';
  if (gap > 2) {
    verdict =
      'This target is ambitious. Build language foundations steadily first, and give yourself extra buffer time if needed.';
  } else if (gap > 1) {
    verdict =
      'This target is challenging. Expect several months of consistent weekly study across all four skills.';
  } else if (gap > 0) {
    verdict = 'This target is realistic with regular, focused practice.';
  }
  if (parsedWeeks < 6 && gap > 1) {
    verdict +=
      ' With fewer than six weeks remaining, this schedule prioritises test strategy and timing.';
  }

  const weights: Record<PlanSkillKey, number> = { ...BASE_WEIGHTS };
  if (weakest) {
    weights[weakest] += 10;
    (Object.keys(weights) as PlanSkillKey[]).forEach((k) => {
      if (k !== weakest) weights[k] -= 2.5;
    });
  }

  const keys: PlanSkillKey[] = ['L', 'R', 'W', 'S', 'V'];
  let p1 = Math.round(parsedWeeks * 0.35);
  const p3 = parsedWeeks >= 8 ? 2 : parsedWeeks >= 4 ? 1 : 0;
  let finalP3 = p3;
  if (parsedWeeks < 4) {
    p1 = 0;
    finalP3 = parsedWeeks;
  }
  const p2 = Math.max(0, parsedWeeks - p1 - finalP3);

  const phases: { label: string; title: string; items: string[] }[] = [];
  let cursor = 1;
  const pushPhase = (count: number, title: string, items: string[]) => {
    if (count <= 0) return;
    const label =
      count === 1 ? `Week ${cursor}` : `Weeks ${cursor} to ${cursor + count - 1}`;
    phases.push({ label, title, items });
    cursor += count;
  };

  pushPhase(p1, 'Foundation', [
    'Confirm your baseline with the 25-question level test and update your scoreboard.',
    'Complete the Grammar Lab lessons and learn 10 academic vocabulary words per week.',
    'Review the IELTS test format and try one untimed task per skill.',
  ]);
  pushPhase(p2, 'Skill building', [
    'Run timed Reading and Listening drills every week and audit every wrong answer.',
    'Write one Task 2 essay weekly and evaluate it against Band 8 criteria.',
    'Retake the level test periodically to track grammar and reading gains.',
  ]);
  pushPhase(finalP3, 'Exam simulation', [
    'Complete timed Writing sessions (20 minutes Task 1 + 40 minutes Task 2).',
    'Rehearse Speaking cue cards under strict 1-minute prep and 2-minute talk limits.',
    'Refine your weakest skill and rest the day before your official test.',
  ]);

  const studyDays =
    parsedHours <= 5
      ? ['Monday', 'Tuesday', 'Thursday', 'Saturday']
      : parsedHours <= 10
        ? ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
        : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const sortedOrder = [...keys].sort((a, b) => weights[b] - weights[a]);
  const minsPerSession = Math.max(
    20,
    Math.round((parsedHours * 60) / studyDays.length / 5) * 5
  );
  const usedCount: Record<string, number> = {};

  const timetable = studyDays.map((day, idx) => {
    const k = sortedOrder[idx % sortedOrder.length];
    const count = usedCount[k] || 0;
    usedCount[k] = count + 1;
    const task = getDayTasks(k, testType)[count % 2];
    return { day, skill: PILLAR_LABELS[k], mins: minsPerSession, task };
  });

  const handleGenerate = () => {
    saveStorage('plan', {
      lv: level,
      tg: target,
      wk: String(parsedWeeks),
      hr: hours,
      wsk: weakest,
      tp: testType,
    });
    setGenerated(true);
    setCopyMsg('');
  };

  const handleCopy = async () => {
    const text = [
      `English Arena Study Plan (${level} -> Target Band ${parsedTarget.toFixed(1)}, ${parsedWeeks} weeks, ${parsedHours}h/week)`,
      verdict,
      '',
      'Weekly Timetable:',
      ...timetable.map((r) => `- ${r.day}: ${r.skill} (${r.mins} min) — ${r.task}`),
      '',
      'Phases:',
      ...phases.map((p) => `${p.label} — ${p.title}: ${p.items.join(' ')}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopyMsg('Study plan copied to clipboard.');
    } catch {
      setCopyMsg('Clipboard copying is unavailable in this browser.');
    }
  };

  return (
    <section id="study-plan" className="py-6 sm:py-10">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div>
          <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
            IELTS study plan builder
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
            Answer six quick inputs to generate a week-by-week roadmap, weekly
            timetable, and skill-specific study priorities.
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-[#D5DED7] bg-white p-5 sm:p-7 dark:border-[#1E352A] dark:bg-[#10241B]">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="sp-level"
                className="block text-xs font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
              >
                Current level
              </label>
              <select
                id="sp-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as CefrLevel)}
                className="mt-1.5 w-full rounded-lg border border-[#D5DED7] bg-[#F9FBF9] px-3 py-2.5 text-sm text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
              >
                <option value="A1">A1 (beginner)</option>
                <option value="A2">A2 (elementary)</option>
                <option value="B1">B1 (intermediate)</option>
                <option value="B2">B2 (upper intermediate)</option>
                <option value="C1">C1 (advanced)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sp-target"
                className="block text-xs font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
              >
                Target overall band
              </label>
              <select
                id="sp-target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D5DED7] bg-[#F9FBF9] px-3 py-2.5 text-sm text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
              >
                {['5.0', '5.5', '6.0', '6.5', '7.0', '7.5', '8.0', '8.5', '9.0'].map(
                  (b) => (
                    <option key={b} value={b}>
                      Band {b}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="sp-weeks"
                className="block text-xs font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
              >
                Weeks until your test
              </label>
              <input
                id="sp-weeks"
                type="number"
                min={1}
                max={52}
                value={weeks}
                onChange={(e) => setWeeks(e.target.value)}
                className="tabular-nums mt-1.5 w-full rounded-lg border border-[#D5DED7] bg-[#F9FBF9] px-3 py-2.5 text-sm text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
              />
            </div>

            <div>
              <label
                htmlFor="sp-hours"
                className="block text-xs font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
              >
                Study hours per week
              </label>
              <select
                id="sp-hours"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D5DED7] bg-[#F9FBF9] px-3 py-2.5 text-sm text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
              >
                {['3', '5', '8', '10', '15', '20'].map((h) => (
                  <option key={h} value={h}>
                    {h} hours / week
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sp-weakest"
                className="block text-xs font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
              >
                Weakest skill
              </label>
              <select
                id="sp-weakest"
                value={weakest}
                onChange={(e) => setWeakest(e.target.value as '' | SkillKey)}
                className="mt-1.5 w-full rounded-lg border border-[#D5DED7] bg-[#F9FBF9] px-3 py-2.5 text-sm text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
              >
                <option value="">Balanced / Not sure</option>
                <option value="L">Listening</option>
                <option value="R">Reading</option>
                <option value="W">Writing</option>
                <option value="S">Speaking</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sp-type"
                className="block text-xs font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
              >
                Test module
              </label>
              <select
                id="sp-type"
                value={testType}
                onChange={(e) => setTestType(e.target.value as 'A' | 'G')}
                className="mt-1.5 w-full rounded-lg border border-[#D5DED7] bg-[#F9FBF9] px-3 py-2.5 text-sm text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
              >
                <option value="A">Academic</option>
                <option value="G">General Training</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGenerate}
              className="shrink-0 whitespace-nowrap rounded-lg bg-[#12633F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
            >
              Create my study plan
            </button>
            <button
              type="button"
              onClick={onGoToLevelTest}
              className="cursor-pointer text-xs font-medium text-[#4D6358] underline-offset-4 hover:underline dark:text-[#9DB3A5]"
            >
              Not sure of your CEFR level? Take the 25-question level test
            </button>
          </div>

          {generated && (
            <div className="mt-8 border-t border-[#E5ECE7] pt-7 dark:border-[#1E352A]">
              <div className="rounded-xl border border-[#D5DED7] bg-[#F6F8F5] p-5 dark:border-[#21392D] dark:bg-[#0B1B14]">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                  Personalised Plan · {testType === 'A' ? 'Academic' : 'General Training'}
                </div>
                <p className="mt-1.5 font-display text-lg font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                  Current level {level} (approx. Band {LEVEL_MIDPOINT[level].toFixed(1)}) →
                  Target Band {parsedTarget.toFixed(1)} in {parsedWeeks}{' '}
                  {parsedWeeks === 1 ? 'week' : 'weeks'} ({parsedHours}h/week)
                </p>
                <p className="mt-1 text-sm text-[#4D6358] dark:text-[#9DB3A5]">
                  {verdict}
                </p>
              </div>

              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-[#E5ECE7] p-5 lg:col-span-5 dark:border-[#1E352A]">
                  <h3 className="font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    Weekly hour allocation
                  </h3>
                  <div className="mt-4 space-y-3">
                    {keys.map((k) => {
                      const hrs = ((parsedHours * weights[k]) / 100).toFixed(1);
                      return (
                        <div key={k} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-medium">
                            <span className="text-[#0B2E22] dark:text-[#EAF3EC]">
                              {PILLAR_LABELS[k]}
                              {k === weakest ? ' (priority)' : ''}
                            </span>
                            <span className="tabular-nums text-[#4D6358] dark:text-[#9DB3A5]">
                              {hrs} h/wk
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[#E5ECE7] dark:bg-[#1E352A]">
                            <div
                              className="h-full bg-[#12633F] dark:bg-[#3DBB7D]"
                              style={{ width: `${Math.min(100, weights[k] * 2.2)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#E5ECE7] p-5 lg:col-span-7 dark:border-[#1E352A]">
                  <h3 className="font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    Weekly timetable
                  </h3>
                  <table className="mt-3 w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E5ECE7] text-xs font-semibold text-[#4D6358] dark:border-[#1E352A] dark:text-[#9DB3A5]">
                        <th className="py-2 pr-3">Day</th>
                        <th className="py-2 pr-3">Focus</th>
                        <th className="py-2 pr-3">Time</th>
                        <th className="py-2">Session task</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timetable.map((row) => (
                        <tr
                          key={row.day}
                          className="border-b border-[#E5ECE7] last:border-b-0 dark:border-[#1E352A]"
                        >
                          <th className="py-2.5 pr-3 font-semibold text-[#0B2E22] dark:text-[#EAF3EC]">
                            {row.day}
                          </th>
                          <td className="py-2.5 pr-3 text-[#12633F] dark:text-[#3DBB7D]">
                            {row.skill}
                          </td>
                          <td className="tabular-nums whitespace-nowrap py-2.5 pr-3 text-[#4D6358] dark:text-[#9DB3A5]">
                            {row.mins} min
                          </td>
                          <td className="py-2.5 text-[#4D6358] dark:text-[#B4C7BC]">
                            {row.task}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {phases.map((phase) => (
                  <div
                    key={phase.label}
                    className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]"
                  >
                    <div className="text-xs font-semibold text-[#12633F] dark:text-[#3DBB7D]">
                      {phase.label}
                    </div>
                    <h4 className="mt-1 font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                      {phase.title}
                    </h4>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
                      {phase.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl border border-[#E5ECE7] p-5 dark:border-[#1E352A]">
                <h3 className="font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                  High-yield tips by skill
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {keys.map((k) => (
                    <p
                      key={k}
                      className="text-xs leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]"
                    >
                      <strong className="text-[#0B2E22] dark:text-[#EAF3EC]">
                        {PILLAR_LABELS[k]}
                        {k === weakest ? ' (priority)' : ''}:
                      </strong>{' '}
                      {SKILL_TIPS[k]}
                    </p>
                  ))}
                </div>
              </div>

              <div className="no-print mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DED7] px-4 py-2 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>Print or save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DED7] px-4 py-2 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy plan</span>
                </button>
                {copyMsg && (
                  <span
                    aria-live="polite"
                    className="text-xs font-medium text-[#12633F] dark:text-[#3DBB7D]"
                  >
                    {copyMsg}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
