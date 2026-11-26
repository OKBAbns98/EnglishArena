import React from 'react';
import {
  IELTS_FORMAT_ROWS,
  READING_PASSAGES,
  VOCAB_CARDS,
} from '../data/arenaData';
import { useAuth } from '../context/AuthContext';
import { countWords, loadStorage } from '../utils/storage';
import type { AppView } from './Header';

interface ProgressSectionProps {
  progressVersion: number;
  onOpenPractice: () => void;
}

export const ProgressSection: React.FC<ProgressSectionProps> = ({
  progressVersion,
  onOpenPractice,
}) => {
  void progressVersion;
  const { user, profile, evaluations } = useAuth();
  const readingScores = READING_PASSAGES.map((_, idx) =>
    loadStorage<number | null>(`best${idx}`, null)
  );
  const listeningBest = loadStorage<number | null>('lbest', null);
  const essay2Words = countWords(loadStorage<string>('essay', ''));
  const essay1Words = countWords(loadStorage<string>('essay1', ''));
  const speakingWords = countWords(loadStorage<string>('stx', ''));
  const knownVocab =
    profile?.knownVocab.length ?? loadStorage<number[]>('known', []).length;
  const localProfile = loadStorage<{ level?: string; date?: string }>('profile', {});
  const levelText =
    profile && profile.cefrLevel !== 'Unassessed'
      ? `Estimated ${profile.cefrLevel} (cloud synced)`
      : localProfile.level
        ? `Estimated ${localProfile.level} (saved ${localProfile.date || 'recently'})`
        : 'Not taken yet';

  const fmtPct = (score: number | null, total: number) =>
    score == null
      ? 'Not attempted yet'
      : `${score} of ${total} correct (${Math.round((score / total) * 100)}%)`;

  const modules = [
    {
      name: 'Reading',
      detail: `Passage 1: ${fmtPct(readingScores[0], 4)} · Passage 2: ${fmtPct(readingScores[1], 4)} · Passage 3: ${fmtPct(readingScores[2], 4)}`,
    },
    {
      name: 'Listening',
      detail: `Best result: ${fmtPct(listeningBest, 4)}`,
    },
    {
      name: 'Writing',
      detail: `Task 2 draft: ${essay2Words} words · Task 1 draft: ${essay1Words} words`,
    },
    {
      name: 'Speaking',
      detail: `Saved Part 2 transcript: ${speakingWords} words`,
    },
    {
      name: 'Vocabulary',
      detail: `${knownVocab} of ${VOCAB_CARDS.length} academic words learned`,
    },
    {
      name: 'Level Test',
      detail: levelText,
    },
  ];

  return (
    <section id="progress" className="py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
              Progress by module
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
              {user
                ? 'Live summary synced with your English Arena account and browser workspace.'
                : 'Live summary of your completed drills, drafts, and flashcards stored in this browser.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPractice}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
          >
            Continue practising →
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <div
              key={m.name}
              className="rounded-xl border border-[#D5DED7] bg-white p-5 dark:border-[#1E352A] dark:bg-[#10241B]"
            >
              <h3 className="font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                {m.name}
              </h3>
              <p className="tabular-nums mt-1.5 text-sm leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
                {m.detail}
              </p>
            </div>
          ))}
        </div>

        {user && evaluations.length > 0 && (
          <div className="mt-8 rounded-2xl border border-[#D5DED7] bg-white p-6 dark:border-[#1E352A] dark:bg-[#10241B]">
            <h3 className="font-display text-lg font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
              Recent AI Examiner evaluations
            </h3>
            <div className="mt-4 space-y-3">
              {evaluations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]"
                >
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                    {item.mode} · {item.wordCount} words
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
                    {item.feedbackPreview}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export const FormatSection: React.FC = () => {
  return (
    <section id="format" className="py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
          The IELTS test at a glance
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
          Academic and General Training share the same Listening and Speaking
          papers, while Reading and Writing Task 1 differ in text style and task
          format.
        </p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-[#D5DED7] bg-white dark:border-[#1E352A] dark:bg-[#10241B]">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECE7] text-xs font-semibold uppercase tracking-wide text-[#4D6358] dark:border-[#1E352A] dark:text-[#9DB3A5]">
                <th className="px-5 py-3.5">Skill</th>
                <th className="px-5 py-3.5">Duration</th>
                <th className="px-5 py-3.5">What you do</th>
              </tr>
            </thead>
            <tbody>
              {IELTS_FORMAT_ROWS.map((row) => (
                <tr
                  key={row.skill}
                  className="border-b border-[#E5ECE7] last:border-b-0 dark:border-[#1E352A]"
                >
                  <th className="px-5 py-4 font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    {row.skill}
                  </th>
                  <td className="tabular-nums whitespace-nowrap px-5 py-4 font-medium text-[#12633F] dark:text-[#3DBB7D]">
                    {row.time}
                  </td>
                  <td className="px-5 py-4 text-[#4D6358] dark:text-[#B4C7BC]">
                    {row.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

interface FooterProps {
  onSelectView: (view: AppView) => void;
}

export const Footer: React.FC<FooterProps> = ({ onSelectView }) => {
  return (
    <footer className="border-t border-[#D5DED7] py-8 text-sm text-[#4D6358] dark:border-[#1E352A] dark:text-[#9DB3A5]">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-8">
        <p className="max-w-xl leading-relaxed">
          English Arena is an independent practice workspace and is not affiliated
          with the IELTS partners. IELTS is a registered trademark of its owners.
          Scores and bands here are practice estimates, not official certifications.
        </p>
        <div className="flex flex-wrap shrink-0 items-center gap-4 font-medium">
          <button
            type="button"
            onClick={() => onSelectView('pricing')}
            className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => onSelectView('privacy')}
            className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onSelectView('terms')}
            className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
          >
            Terms
          </button>
          <button
            type="button"
            onClick={() => onSelectView('refund')}
            className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
          >
            Refunds
          </button>
          <button
            type="button"
            onClick={() => onSelectView('contact')}
            className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
          >
            Contact
          </button>
        </div>
      </div>
    </footer>
  );
};
