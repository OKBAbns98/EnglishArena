import React from 'react';
import {
  BookOpen,
  CalendarRange,
  CheckSquare,
  GraduationCap,
  Headphones,
  Mic,
  PenLine,
  Sparkles,
} from 'lucide-react';
import type { AppView } from './Header';
import type { PracticeTabId } from './PracticeRoom';

interface ToolsDirectoryProps {
  onOpenPracticeTab: (tab: PracticeTabId) => void;
  onSelectView: (view: AppView, anchorId?: string) => void;
  knownVocabCount: number;
  totalVocabCount: number;
  levelEstimate: string | null;
}

export const ToolsDirectory: React.FC<ToolsDirectoryProps> = ({
  onOpenPracticeTab,
  onSelectView,
  knownVocabCount,
  totalVocabCount,
  levelEstimate,
}) => {
  const tools = [
    {
      title: 'Reading & Highlighter Studio',
      meta: '3 passages · TFNG & MCQ · Text highlighter',
      description:
        'Practise skimming and scanning with an interactive passage highlighter and instant answer verification.',
      icon: BookOpen,
      actionLabel: 'Open Reading',
      onClick: () => onOpenPracticeTab('reading'),
    },
    {
      title: 'Listening Audio Drills',
      meta: '2 recordings · Speed control · Transcript',
      description:
        'Listen to spoken briefings via browser speech synthesis at adjustable speeds before checking comprehension.',
      icon: Headphones,
      actionLabel: 'Open Listening',
      onClick: () => onOpenPracticeTab('listening'),
    },
    {
      title: 'Writing Task 1 & Task 2',
      meta: '20m & 40m timers · Band 8 outlines · Gemini AI',
      description:
        'Draft data reports from interactive SVG charts or Task 2 essays with auto-saved drafts and examiner scoring.',
      icon: PenLine,
      actionLabel: 'Open Writing',
      onClick: () => onOpenPracticeTab('writing'),
    },
    {
      title: 'Speaking Part 2 Simulator',
      meta: '1m prep + 2m talk · Voice dictation · Gemini AI',
      description:
        'Rehearse cue cards with a two-stage exam timer, browser voice dictation, and detailed transcript feedback.',
      icon: Mic,
      actionLabel: 'Open Speaking',
      onClick: () => onOpenPracticeTab('speaking'),
    },
    {
      title: '25-Question Level Test',
      meta: levelEstimate
        ? `Last result: ${levelEstimate} · CEFR A1–C1`
        : 'CEFR A1–C1 · Grammar, Vocab & Reading',
      description:
        'Measure your current English level across 25 graded questions and get an indicative IELTS band range.',
      icon: CheckSquare,
      actionLabel: 'Start Level Test',
      onClick: () => onSelectView('level-test'),
    },
    {
      title: 'IELTS Study Plan Builder',
      meta: 'Custom weekly timetable · Printable PDF',
      description:
        'Generate a week-by-week preparation schedule tailored to your target band, available hours, and weakest skill.',
      icon: CalendarRange,
      actionLabel: 'Build Study Plan',
      onClick: () => onSelectView('study-plan'),
    },
    {
      title: 'Academic Vocabulary Deck',
      meta: `${knownVocabCount} of ${totalVocabCount} mastered · Spaced review`,
      description:
        'Master high-value IELTS academic words with IPA phonetics, definitions, and contextual example sentences.',
      icon: Sparkles,
      actionLabel: 'Review Flashcards',
      onClick: () => onOpenPracticeTab('vocab'),
    },
    {
      title: 'Grammar Mastery Lab',
      meta: '4 core modules · Instant rule explanations',
      description:
        'Eliminate recurring grammar slips in conditionals, relative clauses, articles, and verb tense choice.',
      icon: GraduationCap,
      actionLabel: 'Open Grammar Lab',
      onClick: () => onSelectView('grammar'),
    },
  ];

  return (
    <section id="tools" className="py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
              All IELTS &amp; English tools
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
              Select any tool below or use the toolbar above to jump directly to
              any section.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectView('progress')}
            className="shrink-0 cursor-pointer whitespace-nowrap text-sm font-semibold text-[#12633F] underline-offset-4 hover:underline dark:text-[#3DBB7D]"
          >
            View module progress →
          </button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.title}
                className="flex flex-col justify-between rounded-xl border border-[#D5DED7] bg-white p-5 transition-colors duration-150 hover:border-[#12633F]/50 dark:border-[#1E352A] dark:bg-[#10241B] dark:hover:border-[#3DBB7D]/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F0F4F1] text-[#12633F] dark:bg-[#163427] dark:text-[#3DBB7D]">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    {tool.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                    {tool.meta}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
                    {tool.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={tool.onClick}
                  className="mt-5 inline-flex w-fit cursor-pointer items-center whitespace-nowrap text-sm font-semibold text-[#12633F] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12633F] dark:text-[#3DBB7D]"
                >
                  {tool.actionLabel} →
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
