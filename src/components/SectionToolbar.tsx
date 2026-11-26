import React from 'react';
import {
  BarChart2,
  BookOpenCheck,
  CalendarRange,
  CheckSquare,
  Compass,
  CreditCard,
  Gauge,
  GraduationCap,
  Table2,
} from 'lucide-react';
import type { AppView } from './Header';

interface SectionToolbarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

const SECTIONS: {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'scoreboard', label: 'Scoreboard', icon: Gauge },
  { id: 'tools', label: 'All Tools', icon: Compass },
  { id: 'practice', label: 'Practice Room', icon: BookOpenCheck },
  { id: 'level-test', label: 'Level Test', icon: CheckSquare },
  { id: 'grammar', label: 'Grammar Lab', icon: GraduationCap },
  { id: 'study-plan', label: 'Study Plan', icon: CalendarRange },
  { id: 'progress', label: 'Progress', icon: BarChart2 },
  { id: 'format', label: 'Test Format', icon: Table2 },
  { id: 'pricing', label: 'Pricing', icon: CreditCard },
];

export const SectionToolbar: React.FC<SectionToolbarProps> = ({
  activeView,
  onSelectView,
}) => {
  return (
    <div className="border-b border-[#D5DED7] bg-white/85 dark:border-[#1E352A] dark:bg-[#0B1B14]/90">
      <div className="mx-auto max-w-6xl px-5 py-2.5 sm:px-8">
        <div
          role="tablist"
          aria-label="Section toolbar"
          className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive = activeView === section.id;
            return (
              <button
                key={section.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectView(section.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12633F] sm:text-sm ${
                  isActive
                    ? 'bg-[#12633F] text-white shadow-xs dark:bg-[#3DBB7D] dark:text-[#06150E]'
                    : 'text-[#4D6358] hover:bg-[#F0F4F1] hover:text-[#0B2E22] dark:text-[#9DB3A5] dark:hover:bg-[#132A20] dark:hover:text-[#EAF3EC]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{section.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
