import { useEffect, useState } from 'react';
import { VOCAB_CARDS, type CefrLevel, type SkillKey } from './data/arenaData';
import { useAuth } from './context/AuthContext';
import { loadStorage, saveStorage } from './utils/storage';
import { Header, type AppView } from './components/Header';
import { SectionToolbar } from './components/SectionToolbar';
import { HeroScoreboard } from './components/HeroScoreboard';
import { ToolsDirectory } from './components/ToolsDirectory';
import { PracticeRoom, type PracticeTabId } from './components/PracticeRoom';
import { LevelTestSection } from './components/LevelTestSection';
import { GrammarLabSection } from './components/GrammarLabSection';
import { StudyPlanSection } from './components/StudyPlanSection';
import {
  Footer,
  FormatSection,
  ProgressSection,
} from './components/ProgressAndFormat';
import { PricingSection } from './components/PricingSection';
import { LegalViews } from './components/LegalViews';

const VALID_VIEWS = new Set<AppView>([
  'scoreboard',
  'tools',
  'practice',
  'level-test',
  'grammar',
  'study-plan',
  'progress',
  'format',
  'pricing',
  'privacy',
  'terms',
  'refund',
  'contact',
]);

function resolveInitialView(): AppView {
  if (typeof window === 'undefined') return 'scoreboard';
  const hash = window.location.hash.slice(1) as AppView;
  if (VALID_VIEWS.has(hash)) {
    return hash;
  }
  return 'scoreboard';
}

export default function App() {
  const { user, profile, syncScoreboard, verifyStripeSession } = useAuth();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = loadStorage<'light' | 'dark' | null>('theme', null);
    if (saved === 'light' || saved === 'dark') return saved;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
    return 'light';
  });

  const [activeView, setActiveView] = useState<AppView>(resolveInitialView);
  const [scores, setScores] = useState<Record<SkillKey, number>>(() =>
    loadStorage<Record<SkillKey, number>>('sc', {
      L: 6.5,
      R: 6.5,
      W: 6.0,
      S: 6.0,
    })
  );
  const [targetBand, setTargetBand] = useState<number>(() =>
    loadStorage<number>('tg', 7.0)
  );
  const [activeTab, setActiveTab] = useState<PracticeTabId>('reading');
  const [examMode, setExamMode] = useState(false);
  const [planLevelOverride, setPlanLevelOverride] = useState<CefrLevel | null>(null);
  const [progressVersion, setProgressVersion] = useState(0);
  const [checkoutBanner, setCheckoutBanner] = useState<{
    type: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!profile) return;
    setScores(profile.scores);
    setTargetBand(profile.targetBand);
  }, [profile]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveStorage('theme', theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveView(resolveInitialView());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkout = params.get('checkout');
    const sessionId = params.get('session_id');
    if (!checkout) return;

    if (checkout === 'cancelled') {
      setActiveView('pricing');
      setCheckoutBanner({
        type: 'info',
        message: 'Checkout was cancelled. Your account has not been charged.',
      });
      window.history.replaceState(null, '', '/#pricing');
      return;
    }

    if (checkout === 'success' && sessionId && user) {
      setActiveView('pricing');
      void verifyStripeSession(sessionId).then((res) => {
        setCheckoutBanner({
          type: res.ok ? 'success' : 'error',
          message: res.message,
        });
        window.history.replaceState(null, '', '/#pricing');
      });
    }
  }, [user, verifyStripeSession]);

  const handleUpdateScore = (skill: SkillKey, delta: number) => {
    setScores((prev) => {
      const next = {
        ...prev,
        [skill]: Math.min(9, Math.max(0, Number((prev[skill] + delta).toFixed(1)))),
      };
      saveStorage('sc', next);
      if (user) {
        void syncScoreboard(next, targetBand);
      }
      return next;
    });
  };

  const handleUpdateTarget = (delta: number) => {
    setTargetBand((prev) => {
      const next = Math.min(9, Math.max(4, Number((prev + delta).toFixed(1))));
      saveStorage('tg', next);
      if (user) {
        void syncScoreboard(scores, next);
      }
      return next;
    });
  };

  const handleSelectView = (view: AppView) => {
    setExamMode(false);
    setActiveView(view);
    window.history.replaceState(null, '', `#${view}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPracticeTab = (tab: PracticeTabId) => {
    setActiveTab(tab);
    handleSelectView('practice');
  };

  const handleApplyLevelToPlan = (lvl: CefrLevel) => {
    setPlanLevelOverride(lvl);
    handleSelectView('study-plan');
  };

  const knownVocabCount =
    profile?.knownVocab.length ?? loadStorage<number[]>('known', []).length;
  const localProfile = loadStorage<{ level?: string }>('profile', {});
  const levelEstimate =
    profile && profile.cefrLevel !== 'Unassessed'
      ? profile.cefrLevel
      : localProfile.level ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8F5] text-[#0B2E22] transition-colors duration-150 dark:bg-[#08130E] dark:text-[#EAF3EC]">
      {!examMode && (
        <>
          <Header activeView={activeView} onSelectView={handleSelectView} />
          <SectionToolbar activeView={activeView} onSelectView={handleSelectView} />
        </>
      )}

      <main className="flex-1">
        {activeView === 'scoreboard' && !examMode && (
          <HeroScoreboard
            scores={scores}
            targetBand={targetBand}
            theme={theme}
            onToggleTheme={() =>
              setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
            }
            onUpdateScore={handleUpdateScore}
            onUpdateTarget={handleUpdateTarget}
            onStartPractice={() => handleSelectView('practice')}
            onOpenLevelTest={() => handleSelectView('level-test')}
            onOpenTools={() => handleSelectView('tools')}
          />
        )}

        {activeView === 'tools' && !examMode && (
          <ToolsDirectory
            onOpenPracticeTab={handleOpenPracticeTab}
            onSelectView={handleSelectView}
            knownVocabCount={knownVocabCount}
            totalVocabCount={VOCAB_CARDS.length}
            levelEstimate={levelEstimate}
          />
        )}

        {activeView === 'practice' && (
          <PracticeRoom
            activeTab={activeTab}
            onTabChange={setActiveTab}
            examMode={examMode}
            onToggleExamMode={() => {
              setExamMode((prev) => !prev);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onProgressUpdate={() => setProgressVersion((v) => v + 1)}
            onOpenPricing={() => handleSelectView('pricing')}
          />
        )}

        {activeView === 'level-test' && !examMode && (
          <LevelTestSection
            onApplyLevelToPlan={handleApplyLevelToPlan}
            onProgressUpdate={() => setProgressVersion((v) => v + 1)}
          />
        )}

        {activeView === 'grammar' && !examMode && <GrammarLabSection />}

        {activeView === 'study-plan' && !examMode && (
          <StudyPlanSection
            externalLevel={planLevelOverride}
            onGoToLevelTest={() => handleSelectView('level-test')}
          />
        )}

        {activeView === 'progress' && !examMode && (
          <ProgressSection
            progressVersion={progressVersion}
            onOpenPractice={() => handleSelectView('practice')}
          />
        )}

        {activeView === 'format' && !examMode && <FormatSection />}

        {activeView === 'pricing' && !examMode && (
          <PricingSection
            checkoutBanner={checkoutBanner}
            onSelectView={handleSelectView}
          />
        )}

        {(activeView === 'privacy' ||
          activeView === 'terms' ||
          activeView === 'refund' ||
          activeView === 'contact') &&
          !examMode && <LegalViews view={activeView} onSelectView={handleSelectView} />}
      </main>

      {!examMode && <Footer onSelectView={handleSelectView} />}
    </div>
  );
}
