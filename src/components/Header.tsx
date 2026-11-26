import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AppView =
  | 'scoreboard'
  | 'tools'
  | 'practice'
  | 'level-test'
  | 'grammar'
  | 'study-plan'
  | 'progress'
  | 'format'
  | 'pricing'
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'contact';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
}

const HEADER_ITEMS: { id: AppView; label: string }[] = [
  { id: 'scoreboard', label: 'Scoreboard' },
  { id: 'tools', label: 'Tools' },
  { id: 'practice', label: 'Practice' },
  { id: 'level-test', label: 'Level Test' },
  { id: 'pricing', label: 'Pricing' },
];

const MOBILE_ALL_ITEMS: { id: AppView; label: string }[] = [
  { id: 'scoreboard', label: 'Scoreboard' },
  { id: 'tools', label: 'All Tools' },
  { id: 'practice', label: 'Practice Room' },
  { id: 'level-test', label: 'Level Test' },
  { id: 'grammar', label: 'Grammar Lab' },
  { id: 'study-plan', label: 'Study Plan' },
  { id: 'progress', label: 'Progress' },
  { id: 'format', label: 'Test Format' },
  { id: 'pricing', label: 'Pricing & Account' },
];

export const Header: React.FC<HeaderProps> = ({ activeView, onSelectView }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, quota, signingIn, signInWithGoogle } = useAuth();

  const handleNav = (view: AppView) => {
    setMobileOpen(false);
    onSelectView(view);
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Account';
  const accountLabel = user
    ? quota?.plan === 'pro' || quota?.plan === 'pass30'
      ? `${firstName} · Pro`
      : firstName
    : signingIn
      ? 'Signing in…'
      : 'Sign in';

  return (
    <header className="sticky top-0 z-30 border-b border-[#D5DED7] bg-[#F6F8F5]/95 backdrop-blur-sm dark:border-[#1E352A] dark:bg-[#08130E]/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        <button
          type="button"
          onClick={() => handleNav('scoreboard')}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-[#0B2E22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12633F] dark:text-[#EAF3EC] dark:focus-visible:outline-[#FFC83D]"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 30 30"
            aria-hidden="true"
            className="shrink-0"
          >
            <ellipse
              cx="15"
              cy="15"
              rx="13.5"
              ry="9.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            />
            <ellipse
              cx="15"
              cy="15"
              rx="6.5"
              ry="4.2"
              fill="#FFC83D"
              stroke="currentColor"
              strokeWidth="2.2"
            />
          </svg>
          <span>English Arena</span>
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-semibold md:flex"
        >
          {HEADER_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap py-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#12633F] ${
                  isActive
                    ? 'text-[#12633F] dark:text-[#3DBB7D]'
                    : 'text-[#4D6358] hover:text-[#0B2E22] dark:text-[#9DB3A5] dark:hover:text-[#EAF3EC]'
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => (user ? handleNav('pricing') : void signInWithGoogle())}
            disabled={signingIn}
            className="hidden shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0D4D31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12633F] disabled:opacity-60 sm:inline-flex dark:bg-[#3DBB7D] dark:text-[#06150E] dark:hover:bg-[#52CE91]"
          >
            {accountLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D5DED7] bg-white text-[#0B2E22] md:hidden dark:border-[#21392D] dark:bg-[#10241B] dark:text-[#EAF3EC]"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#D5DED7] bg-[#F6F8F5] px-5 py-3 md:hidden dark:border-[#1E352A] dark:bg-[#08130E]">
          <nav aria-label="Mobile section menu" className="grid grid-cols-2 gap-1.5">
            {MOBILE_ALL_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#12633F] text-white dark:bg-[#3DBB7D] dark:text-[#06150E]'
                      : 'text-[#0B2E22] hover:bg-[#E8EEE9] dark:text-[#EAF3EC] dark:hover:bg-[#10241B]'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => (user ? handleNav('pricing') : void signInWithGoogle())}
              className="flex items-center rounded-lg border border-[#12633F]/30 px-3 py-2.5 text-left text-sm font-semibold text-[#12633F] dark:border-[#3DBB7D]/30 dark:text-[#3DBB7D]"
            >
              <span className="truncate">{accountLabel}</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
