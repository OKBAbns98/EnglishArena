import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Highlighter,
  Headphones,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  BarChart3,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  LISTENING_TRACKS,
  READING_PASSAGES,
  SPEAKING_CUE_CARDS,
  TASK1_CHARTS,
  TASK2_PROMPTS,
  VOCAB_CARDS,
} from '../data/arenaData';
import { useAuth } from '../context/AuthContext';
import {
  AiQuotaError,
  countWords,
  formatMmSs,
  loadStorage,
  requestAiEvaluation,
  saveStorage,
} from '../utils/storage';

export type PracticeTabId =
  | 'reading'
  | 'vocab'
  | 'writing'
  | 'speaking'
  | 'listening'
  | 'task1';

interface PracticeRoomProps {
  activeTab: PracticeTabId;
  onTabChange: (tab: PracticeTabId) => void;
  examMode: boolean;
  onToggleExamMode: () => void;
  onProgressUpdate: () => void;
  onOpenPricing: () => void;
}

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}
interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
}

export const PracticeRoom: React.FC<PracticeRoomProps> = ({
  activeTab,
  onTabChange,
  examMode,
  onToggleExamMode,
  onProgressUpdate,
  onOpenPricing,
}) => {
  const {
    user,
    profile,
    quota,
    entitlementToken,
    signInWithGoogle,
    getIdToken,
    logEvaluation,
    syncStudyProgress,
    setQuotaFromEvaluate,
  } = useAuth();

  const runAiEvaluation = async (
    mode: string,
    promptText: string,
    wordCount: number
  ): Promise<string> => {
    const idToken = await getIdToken();
    const res = await requestAiEvaluation(mode, promptText, idToken, entitlementToken);
    if (res.quota) {
      setQuotaFromEvaluate(res.quota);
    }
    if (user && res.feedback) {
      void logEvaluation(mode, wordCount, res.feedback);
    }
    return res.feedback;
  };

  // --- Reading State ---
  const [readingIndex, setReadingIndex] = useState(0);
  const [readingAnswers, setReadingAnswers] = useState<Record<number, number>>({});
  const [readingChecked, setReadingChecked] = useState(false);
  const [readingMsg, setReadingMsg] = useState('');
  const [readingAiOut, setReadingAiOut] = useState('');
  const [readingAiErr, setReadingAiErr] = useState('');
  const [readingAiLoading, setReadingAiLoading] = useState(false);
  const passageRef = useRef<HTMLParagraphElement | null>(null);

  const currentPassage = READING_PASSAGES[readingIndex];

  useEffect(() => {
    if (passageRef.current) {
      passageRef.current.textContent = currentPassage.passage;
    }
    setReadingAnswers({});
    setReadingChecked(false);
    setReadingMsg('');
    setReadingAiOut('');
    setReadingAiErr('');
  }, [readingIndex, currentPassage.passage]);

  const handleHighlightSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !passageRef.current) {
      setReadingMsg('Select a phrase inside the reading passage first to highlight it.');
      return;
    }
    const range = sel.getRangeAt(0);
    if (!passageRef.current.contains(range.commonAncestorContainer)) {
      setReadingMsg('Please select text inside the reading passage.');
      return;
    }
    try {
      const mark = document.createElement('mark');
      mark.className =
        'rounded bg-[#FFC83D]/55 px-0.5 text-[#0B2E22] dark:bg-[#FFC83D]/35 dark:text-[#EAF3EC]';
      range.surroundContents(mark);
      sel.removeAllRanges();
      setReadingMsg('');
    } catch {
      setReadingMsg('Select a single continuous sentence or phrase without overlapping existing highlights.');
    }
  };

  const handleClearHighlights = () => {
    if (passageRef.current) {
      passageRef.current.textContent = currentPassage.passage;
    }
    setReadingMsg('');
  };

  const handleCheckReading = () => {
    const total = currentPassage.questions.length;
    const answeredCount = Object.keys(readingAnswers).length;
    if (answeredCount < total) {
      setReadingChecked(true);
      setReadingMsg(
        `${total - answeredCount} question${total - answeredCount > 1 ? 's' : ''} still unanswered.`
      );
      return;
    }
    let correct = 0;
    currentPassage.questions.forEach((q, idx) => {
      if (readingAnswers[idx] === q.answerIndex) correct++;
    });
    setReadingChecked(true);
    const prevBest = loadStorage<number>(`best${readingIndex}`, 0);
    const best = Math.max(correct, prevBest);
    saveStorage(`best${readingIndex}`, best);
    onProgressUpdate();
    setReadingMsg(`You scored ${correct} out of ${total}. Best score for this passage: ${best}.`);
  };

  const handleReadingAi = async () => {
    setReadingAiLoading(true);
    setReadingAiErr('');
    try {
      const rows = currentPassage.questions
        .map((q, idx) => {
          const picked = readingAnswers[idx];
          return `${idx + 1}. ${q.q} | Student: ${picked !== undefined ? q.options[picked] : 'blank'} | Correct: ${q.options[q.answerIndex]}`;
        })
        .join('\n');
      const feedback = await runAiEvaluation(
        'reading',
        `Passage:\n${currentPassage.passage}\n\nQuestions:\n${rows}\n\nExplain where the evidence is in the passage for each question, why mistakes happen on wrong/blank items, and give two short tips for this question type.`,
        countWords(currentPassage.passage)
      );
      setReadingAiOut(feedback);
    } catch (err) {
      if (err instanceof AiQuotaError && err.code === 'QUOTA_EXCEEDED') {
        setReadingAiErr(`${err.message} Open Pricing to upgrade.`);
      } else {
        setReadingAiErr(err instanceof Error ? err.message : 'Unable to evaluate right now.');
      }
    } finally {
      setReadingAiLoading(false);
    }
  };

  // --- Listening State ---
  const [listeningIndex, setListeningIndex] = useState(0);
  const [speechRate, setSpeechRate] = useState(0.95);
  const [listeningPlaying, setListeningPlaying] = useState(false);
  const [listeningNote, setListeningNote] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);
  const [listeningAnswers, setListeningAnswers] = useState<Record<number, number>>({});
  const [listeningChecked, setListeningChecked] = useState(false);
  const [listeningScoreMsg, setListeningScoreMsg] = useState('');
  const [listeningAiOut, setListeningAiOut] = useState('');
  const [listeningAiErr, setListeningAiErr] = useState('');
  const [listeningAiLoading, setListeningAiLoading] = useState(false);

  const currentTrack = LISTENING_TRACKS[listeningIndex];

  useEffect(() => {
    setListeningAnswers({});
    setListeningChecked(false);
    setListeningScoreMsg('');
    setListeningNote('');
    setShowTranscript(false);
    setListeningAiOut('');
    setListeningAiErr('');
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setListeningPlaying(false);
  }, [listeningIndex]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handlePlayListening = () => {
    if (!('speechSynthesis' in window)) {
      setListeningNote('Speech playback is unavailable in this browser. Open the transcript below.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentTrack.script);
    utterance.lang = 'en-GB';
    utterance.rate = speechRate;
    utterance.onend = () => {
      setListeningPlaying(false);
      setListeningNote('Recording finished. Check your answers below.');
    };
    utterance.onerror = () => {
      setListeningPlaying(false);
      setListeningNote('Could not play audio. Use the transcript toggle instead.');
    };
    setListeningPlaying(true);
    setListeningNote('Playing recording. Answer the questions as you listen.');
    window.speechSynthesis.speak(utterance);
  };

  const handleStopListening = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setListeningPlaying(false);
    setListeningNote('Playback stopped.');
  };

  const handleCheckListening = () => {
    const total = currentTrack.questions.length;
    const answered = Object.keys(listeningAnswers).length;
    if (answered < total) {
      setListeningChecked(true);
      setListeningScoreMsg(
        `${total - answered} question${total - answered > 1 ? 's' : ''} still unanswered.`
      );
      return;
    }
    let correct = 0;
    currentTrack.questions.forEach((q, idx) => {
      if (listeningAnswers[idx] === q.answerIndex) correct++;
    });
    setListeningChecked(true);
    const prevBest = loadStorage<number>('lbest', 0);
    saveStorage('lbest', Math.max(correct, prevBest));
    onProgressUpdate();
    setListeningScoreMsg(`You scored ${correct} out of ${total}.`);
  };

  const handleListeningAi = async () => {
    setListeningAiLoading(true);
    setListeningAiErr('');
    try {
      const rows = currentTrack.questions
        .map((q, idx) => {
          const picked = listeningAnswers[idx];
          return `${idx + 1}. ${q.q} | Student: ${picked !== undefined ? q.options[picked] : 'blank'} | Correct: ${q.options[q.answerIndex]}`;
        })
        .join('\n');
      const feedback = await runAiEvaluation(
        'listening',
        `Transcript:\n${currentTrack.script}\n\nQuestions:\n${rows}\n\nQuote the exact part of the transcript that answers any missed or blank question, explain common distractor traps, and give two short listening tips.`,
        countWords(currentTrack.script)
      );
      setListeningAiOut(feedback);
    } catch (err) {
      setListeningAiErr(err instanceof Error ? err.message : 'Unable to evaluate right now.');
    } finally {
      setListeningAiLoading(false);
    }
  };

  // --- Task 1 Chart Writing ---
  const [chartIndex, setChartIndex] = useState(0);
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const [t1Seconds, setT1Seconds] = useState(1200);
  const [t1Running, setT1Running] = useState(false);
  const [essay1, setEssay1] = useState(() => loadStorage<string>('essay1', ''));
  const [t1AiOut, setT1AiOut] = useState('');
  const [t1AiErr, setT1AiErr] = useState('');
  const [t1AiLoading, setT1AiLoading] = useState(false);

  const currentChart = TASK1_CHARTS[chartIndex];
  const t1Words = countWords(essay1);

  useEffect(() => {
    if (!t1Running) return;
    const id = window.setInterval(() => {
      setT1Seconds((prev) => {
        if (prev <= 1) {
          setT1Running(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [t1Running]);

  const handleEssay1Change = (val: string) => {
    setEssay1(val);
    saveStorage('essay1', val);
    onProgressUpdate();
  };

  const handleTask1Ai = async () => {
    if (t1Words < 50) {
      setT1AiErr('Write at least 50 words first so there is enough report text to evaluate.');
      return;
    }
    setT1AiLoading(true);
    setT1AiErr('');
    try {
      const feedback = await runAiEvaluation(
        'writing-task-1',
        `Prompt: ${currentChart.prompt}\nChart figures: ${currentChart.summaryNote}\n\nReport:\n${essay1}\n\nGive an estimated band (0 to 9, half bands allowed) for Task Achievement, Coherence and Cohesion, Lexical Resource, and Grammatical Range and Accuracy, then an overall band. Verify figure accuracy and overview quality, list two strengths, three priority fixes, and rewrite one sentence at a higher band.`,
        t1Words
      );
      setT1AiOut(feedback);
    } catch (err) {
      setT1AiErr(err instanceof Error ? err.message : 'Unable to evaluate right now.');
    } finally {
      setT1AiLoading(false);
    }
  };

  // --- Task 2 Essay Writing ---
  const [promptIndex, setPromptIndex] = useState(0);
  const [showOutline, setShowOutline] = useState(false);
  const [w2Seconds, setW2Seconds] = useState(2400);
  const [w2Running, setW2Running] = useState(false);
  const [essay2, setEssay2] = useState(() => loadStorage<string>('essay', ''));
  const [w2AiOut, setW2AiOut] = useState('');
  const [w2AiErr, setW2AiErr] = useState('');
  const [w2AiLoading, setW2AiLoading] = useState(false);

  const currentPrompt = TASK2_PROMPTS[promptIndex];
  const w2Words = countWords(essay2);

  useEffect(() => {
    if (!w2Running) return;
    const id = window.setInterval(() => {
      setW2Seconds((prev) => {
        if (prev <= 1) {
          setW2Running(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [w2Running]);

  const handleEssay2Change = (val: string) => {
    setEssay2(val);
    saveStorage('essay', val);
    onProgressUpdate();
  };

  const handleTask2Ai = async () => {
    if (w2Words < 80) {
      setW2AiErr('Write at least 80 words first so there is enough essay text to evaluate.');
      return;
    }
    setW2AiLoading(true);
    setW2AiErr('');
    try {
      const feedback = await runAiEvaluation(
        'writing-task-2',
        `Question: ${currentPrompt.prompt}\n\nEssay:\n${essay2}\n\nGive an estimated band (0 to 9, half bands allowed) for Task Response, Coherence and Cohesion, Lexical Resource, and Grammatical Range and Accuracy, then an overall band. Include two strengths, three priority fixes quoting short phrases from the essay, and one rewritten sentence at Band 8 level.`,
        w2Words
      );
      setW2AiOut(feedback);
    } catch (err) {
      setW2AiErr(err instanceof Error ? err.message : 'Unable to evaluate right now.');
    } finally {
      setW2AiLoading(false);
    }
  };

  // --- Speaking Part 2 ---
  const [cueIndex, setCueIndex] = useState(0);
  const [sPhase, setSPhase] = useState<'idle' | 'prep' | 'speak' | 'done'>('idle');
  const [sSeconds, setSSeconds] = useState(60);
  const [transcript, setTranscript] = useState(() => loadStorage<string>('stx', ''));
  const [isDictating, setIsDictating] = useState(false);
  const [dictationMsg, setDictationMsg] = useState('');
  const [sAiOut, setSAiOut] = useState('');
  const [sAiErr, setSAiErr] = useState('');
  const [sAiLoading, setSAiLoading] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const currentCue = SPEAKING_CUE_CARDS[cueIndex];
  const sWords = countWords(transcript);

  useEffect(() => {
    if (sPhase !== 'prep' && sPhase !== 'speak') return;
    const id = window.setInterval(() => {
      setSSeconds((prev) => {
        if (prev <= 1) {
          if (sPhase === 'prep') {
            setSPhase('speak');
            return 120;
          }
          setSPhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sPhase]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleToggleDictation = () => {
    if (isDictating) {
      recognitionRef.current?.stop();
      setIsDictating(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setDictationMsg(
        'Live voice dictation is not supported in this browser. Type your spoken response below to receive feedback.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-GB';
      rec.onresult = (event) => {
        let added = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            added += event.results[i][0].transcript + ' ';
          }
        }
        if (added) {
          setTranscript((prev) => {
            const next = (prev ? prev.trimEnd() + ' ' : '') + added.trim();
            saveStorage('stx', next);
            onProgressUpdate();
            return next;
          });
        }
      };
      rec.onerror = () => {
        setIsDictating(false);
        setDictationMsg('Microphone access was blocked or interrupted.');
      };
      rec.onend = () => {
        setIsDictating(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsDictating(true);
      setDictationMsg('Listening… speak clearly into your microphone.');
    } catch {
      setDictationMsg('Could not start microphone dictation.');
    }
  };

  const handleSpeakingAi = async () => {
    if (sWords < 30) {
      setSAiErr('Add at least 30 words to your speaking transcript first.');
      return;
    }
    setSAiLoading(true);
    setSAiErr('');
    try {
      const feedback = await runAiEvaluation(
        'speaking',
        `Cue card: ${currentCue.prompt} (${currentCue.bullets.join('; ')})\n\nCandidate transcript (typed or dictated, ignore minor punctuation):\n${transcript}\n\nGive an estimated band (0 to 9) for Fluency and Coherence, Lexical Resource, and Grammatical Range and Accuracy, plus an overall estimate (note pronunciation cannot be assessed from text). List two strengths, three ways to extend the talk, and one upgraded sentence.`,
        sWords
      );
      setSAiOut(feedback);
    } catch (err) {
      setSAiErr(err instanceof Error ? err.message : 'Unable to evaluate right now.');
    } finally {
      setSAiLoading(false);
    }
  };

  // --- Vocabulary Flashcards ---
  const [knownWords, setKnownWords] = useState<number[]>(() => loadStorage<number[]>('known', []));
  const [skippedWords, setSkippedWords] = useState<number[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [currentCardIdx, setCurrentCardIdx] = useState<number>(() => {
    const initialKnown = loadStorage<number[]>('known', []);
    const remaining = VOCAB_CARDS.map((_, i) => i).filter((i) => !initialKnown.includes(i));
    return remaining.length > 0 ? remaining[0] : -1;
  });

  const advanceVocab = (nextKnown: number[], nextSkipped: number[]) => {
    const left = VOCAB_CARDS.map((_, i) => i).filter((i) => !nextKnown.includes(i));
    const pool = left.filter((i) => !nextSkipped.includes(i));
    const activePool = pool.length > 0 ? pool : left;
    const resetSkipped = pool.length === 0 ? [] : nextSkipped;
    setSkippedWords(resetSkipped);
    if (activePool.length === 0) {
      setCurrentCardIdx(-1);
    } else {
      const next = activePool.find((i) => i !== currentCardIdx) ?? activePool[0];
      setCurrentCardIdx(next);
    }
    setFlipped(false);
  };

  const handleKnowWord = () => {
    if (currentCardIdx < 0) return;
    const nextKnown = knownWords.includes(currentCardIdx)
      ? knownWords
      : [...knownWords, currentCardIdx];
    setKnownWords(nextKnown);
    saveStorage('known', nextKnown);
    if (user) {
      void syncStudyProgress(profile?.cefrLevel ?? 'Unassessed', nextKnown);
    }
    onProgressUpdate();
    advanceVocab(nextKnown, skippedWords);
  };

  const handleLaterWord = () => {
    if (currentCardIdx < 0) return;
    const nextSkipped = [...skippedWords, currentCardIdx];
    advanceVocab(knownWords, nextSkipped);
  };

  const handleResetVocab = () => {
    setKnownWords([]);
    setSkippedWords([]);
    saveStorage('known', []);
    if (user) {
      void syncStudyProgress(profile?.cefrLevel ?? 'Unassessed', []);
    }
    onProgressUpdate();
    setCurrentCardIdx(0);
    setFlipped(false);
  };

  const tabs: { id: PracticeTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'reading', label: 'Reading', icon: BookOpen },
    { id: 'listening', label: 'Listening', icon: Headphones },
    { id: 'task1', label: 'Chart Writing', icon: BarChart3 },
    { id: 'writing', label: 'Essay Writing', icon: PenLine },
    { id: 'speaking', label: 'Speaking', icon: Mic },
    { id: 'vocab', label: 'Vocabulary', icon: Sparkles },
  ];

  return (
    <section
      id="practice"
      className={`py-6 sm:py-10 ${
        examMode ? 'min-h-screen bg-[#FFFFFF] dark:bg-[#07110C]' : ''
      }`}
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
              Practice room
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
              Focused test-pace drills across all six IELTS modules with timers,
              passage highlighting, speech playback, and Gemini AI evaluation.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
              {user ? (
                <>
                  <span>
                    {quota?.plan === 'pro' || quota?.plan === 'pass30'
                      ? 'Unlimited AI Examiner reviews active'
                      : `AI Examiner: ${quota?.remaining ?? 3} of ${quota?.limit ?? 3} free reviews left this month`}
                  </span>
                  {(!quota || quota.plan === 'free') && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={onOpenPricing}
                        className="cursor-pointer font-semibold text-[#12633F] hover:underline dark:text-[#3DBB7D]"
                      >
                        Upgrade for unlimited
                      </button>
                    </>
                  )}
                </>
              ) : (
                <>
                  <span>Sign in to unlock 3 free AI Examiner reviews/month</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="cursor-pointer font-semibold text-[#12633F] hover:underline dark:text-[#3DBB7D]"
                  >
                    Sign in with Google
                  </button>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            aria-pressed={examMode}
            onClick={onToggleExamMode}
            className={`inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-lg border px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
              examMode
                ? 'border-[#12633F] bg-[#12633F] text-white dark:border-[#3DBB7D] dark:bg-[#3DBB7D] dark:text-[#06150E]'
                : 'border-[#D5DED7] bg-white text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:bg-[#10241B] dark:text-[#EAF3EC]'
            }`}
          >
            {examMode ? (
              <>
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                <span>Exit exam mode</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                <span>Enter exam mode</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-[#D5DED7] bg-white p-5 sm:p-7 dark:border-[#1E352A] dark:bg-[#10241B]">
          {/* Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Practice skill modules"
            className="flex flex-wrap gap-1.5 rounded-xl bg-[#F0F4F1] p-1.5 dark:bg-[#0A1812]"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  id={`tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => onTabChange(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ${
                    selected
                      ? 'bg-[#12633F] text-white shadow-xs dark:bg-[#3DBB7D] dark:text-[#06150E]'
                      : 'text-[#4D6358] hover:text-[#0B2E22] dark:text-[#9DB3A5] dark:hover:text-[#EAF3EC]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 1. READING */}
          {activeTab === 'reading' && (
            <div
              id="panel-reading"
              role="tabpanel"
              aria-labelledby="tab-reading"
              className="mt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE7] pb-4 dark:border-[#1E352A]">
                <div>
                  <div className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                    {currentPassage.category} · {currentPassage.readTime} · Passage{' '}
                    {readingIndex + 1} of {READING_PASSAGES.length}
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    {currentPassage.title}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleHighlightSelection}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DED7] bg-[#F6F8F5] px-3 py-1.5 text-xs font-semibold text-[#0B2E22] hover:bg-[#EAEFEA] dark:border-[#21392D] dark:bg-[#0A1812] dark:text-[#EAF3EC]"
                  >
                    <Highlighter className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Highlight selection</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearHighlights}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-1.5 text-xs font-semibold text-[#4D6358] hover:text-[#0B2E22] dark:border-[#21392D] dark:text-[#9DB3A5]"
                  >
                    Clear highlights
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReadingIndex((i) => (i + 1) % READING_PASSAGES.length)
                    }
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-1.5 text-xs font-semibold text-[#12633F] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#3DBB7D]"
                  >
                    Next passage →
                  </button>
                </div>
              </div>

              <div className="mt-6 grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <p
                    ref={passageRef}
                    className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-5 text-[1.03rem] leading-[1.8] text-[#0B2E22] dark:border-[#1E352A] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                  >
                    {currentPassage.passage}
                  </p>
                  <p className="mt-2.5 text-xs text-[#4D6358] dark:text-[#9DB3A5]">
                    Tip: Select any key phrase in the passage above, then click Highlight selection.
                  </p>
                </div>

                <div className="space-y-5 lg:col-span-5">
                  {currentPassage.questions.map((q, qIdx) => {
                    const selected = readingAnswers[qIdx];
                    const isCorrect = selected === q.answerIndex;
                    return (
                      <fieldset key={q.q} className="space-y-2">
                        <legend className="text-sm font-semibold text-[#0B2E22] dark:text-[#EAF3EC]">
                          {qIdx + 1}. {q.q}
                        </legend>
                        <div className="flex flex-wrap gap-2">
                          {q.options.map((opt, optIdx) => {
                            const active = selected === optIdx;
                            return (
                              <label
                                key={opt}
                                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                                  active
                                    ? 'border-[#12633F] bg-[#12633F]/10 font-medium text-[#0B2E22] dark:border-[#3DBB7D] dark:bg-[#3DBB7D]/15 dark:text-[#EAF3EC]'
                                    : 'border-[#D5DED7] text-[#4D6358] hover:border-[#12633F]/40 dark:border-[#21392D] dark:text-[#B4C7BC]'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`reading-q-${qIdx}`}
                                  checked={active}
                                  onChange={() =>
                                    setReadingAnswers((prev) => ({
                                      ...prev,
                                      [qIdx]: optIdx,
                                    }))
                                  }
                                  className="accent-[#12633F] dark:accent-[#3DBB7D]"
                                />
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                        {readingChecked && (
                          <p
                            className={`text-xs font-medium ${
                              selected === undefined
                                ? 'text-[#B3261E] dark:text-[#FF8A80]'
                                : isCorrect
                                  ? 'text-[#12633F] dark:text-[#6EDBA3]'
                                  : 'text-[#B3261E] dark:text-[#FF8A80]'
                            }`}
                          >
                            {selected === undefined
                              ? 'Choose an answer.'
                              : isCorrect
                                ? 'Correct.'
                                : `Not quite — answer: ${q.options[q.answerIndex]}.`}
                          </p>
                        )}
                      </fieldset>
                    );
                  })}

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={handleCheckReading}
                      className="shrink-0 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
                    >
                      Check answers
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReadingAnswers({});
                        setReadingChecked(false);
                        setReadingMsg('');
                        setReadingAiOut('');
                        setReadingAiErr('');
                      }}
                      className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-4 py-2 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={handleReadingAi}
                      disabled={readingAiLoading}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#12633F]/40 px-3.5 py-2 text-sm font-semibold text-[#12633F] hover:bg-[#12633F]/5 disabled:opacity-60 dark:border-[#3DBB7D]/40 dark:text-[#3DBB7D]"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {readingAiLoading ? 'Explaining…' : 'Explain with AI'}
                      </span>
                    </button>
                  </div>

                  {readingMsg && (
                    <p
                      aria-live="polite"
                      className="text-sm font-medium text-[#0B2E22] dark:text-[#EAF3EC]"
                    >
                      {readingMsg}
                    </p>
                  )}

                  {(readingAiOut || readingAiErr) && (
                    <div
                      aria-live="polite"
                      className="rounded-xl border border-[#D5DED7] bg-[#F6F8F5] p-4 text-sm leading-relaxed whitespace-pre-line text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                    >
                      {readingAiErr ? (
                        <span className="text-[#B3261E] dark:text-[#FF8A80]">
                          {readingAiErr}
                        </span>
                      ) : (
                        readingAiOut
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. LISTENING */}
          {activeTab === 'listening' && (
            <div
              id="panel-listening"
              role="tabpanel"
              aria-labelledby="tab-listening"
              className="mt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE7] pb-4 dark:border-[#1E352A]">
                <div>
                  <div className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                    {currentTrack.context} · Track {listeningIndex + 1} of{' '}
                    {LISTENING_TRACKS.length}
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    {currentTrack.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setListeningIndex((i) => (i + 1) % LISTENING_TRACKS.length)
                  }
                  className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-1.5 text-xs font-semibold text-[#12633F] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#3DBB7D]"
                >
                  Switch recording →
                </button>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePlayListening}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{listeningPlaying ? 'Restart audio' : 'Play recording'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleStopListening}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DED7] bg-white px-3.5 py-2 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:bg-[#10241B] dark:text-[#EAF3EC]"
                  >
                    <Square className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3.5 py-2 text-sm font-semibold text-[#4D6358] hover:text-[#0B2E22] dark:border-[#21392D] dark:text-[#9DB3A5]"
                  >
                    {showTranscript ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hide transcript</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Show transcript</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                  <span>Speed:</span>
                  {[0.85, 0.95, 1.1].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => setSpeechRate(rate)}
                      className={`tabular-nums rounded-md px-2.5 py-1 font-semibold transition-colors ${
                        speechRate === rate
                          ? 'bg-[#12633F] text-white dark:bg-[#3DBB7D] dark:text-[#06150E]'
                          : 'bg-white text-[#4D6358] dark:bg-[#10241B] dark:text-[#9DB3A5]'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>
              </div>

              {listeningNote && (
                <p
                  aria-live="polite"
                  className="mt-3 text-sm text-[#4D6358] dark:text-[#9DB3A5]"
                >
                  {listeningNote}
                </p>
              )}

              {showTranscript && (
                <p className="mt-4 rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 text-sm leading-relaxed text-[#0B2E22] dark:border-[#1E352A] dark:bg-[#0B1B14] dark:text-[#EAF3EC]">
                  {currentTrack.script}
                </p>
              )}

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {currentTrack.questions.map((q, qIdx) => {
                  const selected = listeningAnswers[qIdx];
                  const isCorrect = selected === q.answerIndex;
                  return (
                    <fieldset
                      key={q.q}
                      className="rounded-xl border border-[#E5ECE7] p-4 dark:border-[#1E352A]"
                    >
                      <legend className="text-sm font-semibold text-[#0B2E22] dark:text-[#EAF3EC]">
                        {qIdx + 1}. {q.q}
                      </legend>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {q.options.map((opt, optIdx) => {
                          const active = selected === optIdx;
                          return (
                            <label
                              key={opt}
                              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${
                                active
                                  ? 'border-[#12633F] bg-[#12633F]/10 font-medium text-[#0B2E22] dark:border-[#3DBB7D] dark:bg-[#3DBB7D]/15 dark:text-[#EAF3EC]'
                                  : 'border-[#D5DED7] text-[#4D6358] dark:border-[#21392D] dark:text-[#B4C7BC]'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`listening-q-${qIdx}`}
                                checked={active}
                                onChange={() =>
                                  setListeningAnswers((prev) => ({
                                    ...prev,
                                    [qIdx]: optIdx,
                                  }))
                                }
                                className="accent-[#12633F] dark:accent-[#3DBB7D]"
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                      {listeningChecked && (
                        <p
                          className={`mt-2 text-xs font-medium ${
                            selected === undefined
                              ? 'text-[#B3261E] dark:text-[#FF8A80]'
                              : isCorrect
                                ? 'text-[#12633F] dark:text-[#6EDBA3]'
                                : 'text-[#B3261E] dark:text-[#FF8A80]'
                          }`}
                        >
                          {selected === undefined
                            ? 'Choose an answer.'
                            : isCorrect
                              ? 'Correct.'
                              : `Not quite — answer: ${q.options[q.answerIndex]}.`}
                        </p>
                      )}
                    </fieldset>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleCheckListening}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
                >
                  Check answers
                </button>
                <button
                  type="button"
                  onClick={handleListeningAi}
                  disabled={listeningAiLoading}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#12633F]/40 px-4 py-2 text-sm font-semibold text-[#12633F] hover:bg-[#12633F]/5 disabled:opacity-60 dark:border-[#3DBB7D]/40 dark:text-[#3DBB7D]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {listeningAiLoading ? 'Analysing…' : 'Get AI feedback'}
                  </span>
                </button>
                {listeningScoreMsg && (
                  <span
                    aria-live="polite"
                    className="text-sm font-semibold text-[#0B2E22] dark:text-[#EAF3EC]"
                  >
                    {listeningScoreMsg}
                  </span>
                )}
              </div>

              {(listeningAiOut || listeningAiErr) && (
                <div
                  aria-live="polite"
                  className="mt-4 rounded-xl border border-[#D5DED7] bg-[#F6F8F5] p-4 text-sm leading-relaxed whitespace-pre-line text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                >
                  {listeningAiErr ? (
                    <span className="text-[#B3261E] dark:text-[#FF8A80]">
                      {listeningAiErr}
                    </span>
                  ) : (
                    listeningAiOut
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. TASK 1 CHART WRITING */}
          {activeTab === 'task1' && (
            <div
              id="panel-task1"
              role="tabpanel"
              aria-labelledby="tab-task1"
              className="mt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE7] pb-4 dark:border-[#1E352A]">
                <div>
                  <div className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                    Academic Writing Task 1 · Minimum 150 words · 20 minutes
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    {currentChart.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setChartIndex((i) => (i + 1) % TASK1_CHARTS.length)}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-1.5 text-xs font-semibold text-[#12633F] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#3DBB7D]"
                >
                  Switch chart →
                </button>
              </div>

              <div className="mt-6 grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <p className="text-sm font-medium leading-relaxed text-[#0B2E22] dark:text-[#EAF3EC]">
                    {currentChart.prompt}
                  </p>

                  <div className="mt-4 rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                    <div className="mb-3 flex items-center justify-between text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                      <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-[#12633F] dark:bg-[#3DBB7D]" />
                          {currentChart.seriesLabels[0]}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-[#FFC83D]" />
                          {currentChart.seriesLabels[1]}
                        </span>
                      </div>
                      <span className="tabular-nums">
                        {hoveredBar || 'Hover bars for figures'}
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 420 220"
                      role="img"
                      aria-label={currentChart.title}
                      className="w-full"
                    >
                      {[0, 50, 100].map((tick) => {
                        const y = 180 - (tick / 100) * 150;
                        return (
                          <g key={tick}>
                            <line
                              x1="42"
                              x2="405"
                              y1={y}
                              y2={y}
                              stroke="currentColor"
                              className="text-[#D5DED7] dark:text-[#21392D]"
                            />
                            <text
                              x="4"
                              y={y + 4}
                              className="fill-[#4D6358] text-[11px] dark:fill-[#9DB3A5]"
                            >
                              {tick}%
                            </text>
                          </g>
                        );
                      })}

                      {currentChart.categories.map((cat, idx) => {
                        const xBase = 68 + idx * 116;
                        const v1 = currentChart.values2010[idx];
                        const v2 = currentChart.values2020[idx];
                        const h1 = (v1 / 100) * 150;
                        const h2 = (v2 / 100) * 150;
                        return (
                          <g key={cat}>
                            <rect
                              x={xBase}
                              y={180 - h1}
                              width="34"
                              height={h1}
                              rx="4"
                              className="cursor-pointer fill-[#12633F] transition-opacity hover:opacity-85 dark:fill-[#3DBB7D]"
                              onMouseEnter={() =>
                                setHoveredBar(
                                  `${cat} (${currentChart.seriesLabels[0]}): ${v1}%`
                                )
                              }
                              onMouseLeave={() => setHoveredBar(null)}
                            />
                            <text
                              x={xBase + 17}
                              y={174 - h1}
                              textAnchor="middle"
                              className="fill-[#0B2E22] text-[11px] font-semibold dark:fill-[#EAF3EC]"
                            >
                              {v1}%
                            </text>
                            <rect
                              x={xBase + 40}
                              y={180 - h2}
                              width="34"
                              height={h2}
                              rx="4"
                              className="cursor-pointer fill-[#FFC83D] transition-opacity hover:opacity-85"
                              onMouseEnter={() =>
                                setHoveredBar(
                                  `${cat} (${currentChart.seriesLabels[1]}): ${v2}%`
                                )
                              }
                              onMouseLeave={() => setHoveredBar(null)}
                            />
                            <text
                              x={xBase + 57}
                              y={174 - h2}
                              textAnchor="middle"
                              className="fill-[#0B2E22] text-[11px] font-semibold dark:fill-[#EAF3EC]"
                            >
                              {v2}%
                            </text>
                            <text
                              x={xBase + 37}
                              y="202"
                              textAnchor="middle"
                              className="fill-[#0B2E22] text-[12px] font-medium dark:fill-[#EAF3EC]"
                            >
                              {cat}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="tabular-nums font-display text-3xl font-extrabold text-[#0B2E22] dark:text-[#EAF3EC]">
                      {formatMmSs(t1Seconds)}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setT1Running((r) => !r)}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#12633F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
                      >
                        {t1Running ? (
                          <>
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pause timer</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Start 20-min timer</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setT1Running(false);
                          setT1Seconds(1200);
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-2 text-xs font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    </div>
                  </div>

                  <label
                    htmlFor="task1-textarea"
                    className="mt-4 block text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]"
                  >
                    Write your Task 1 report below (draft saved automatically in this browser).
                  </label>
                  <textarea
                    id="task1-textarea"
                    value={essay1}
                    onChange={(e) => handleEssay1Change(e.target.value)}
                    placeholder="Start with an overview sentence summarising the overall trend across all three categories..."
                    className="mt-2 min-h-[210px] w-full rounded-xl border border-[#D5DED7] bg-[#F9FBF9] p-4 text-sm leading-relaxed text-[#0B2E22] focus:border-[#12633F] focus:outline-none dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span
                      aria-live="polite"
                      className={`tabular-nums text-xs font-semibold ${
                        t1Words >= 150
                          ? 'text-[#12633F] dark:text-[#6EDBA3]'
                          : 'text-[#4D6358] dark:text-[#9DB3A5]'
                      }`}
                    >
                      {t1Words} {t1Words === 1 ? 'word' : 'words'} ·{' '}
                      {t1Words >= 150
                        ? '150-word target met'
                        : `${150 - t1Words} more to reach 150 words`}
                    </span>

                    <button
                      type="button"
                      onClick={handleTask1Ai}
                      disabled={t1AiLoading}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] disabled:opacity-60 dark:bg-[#3DBB7D] dark:text-[#06150E]"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{t1AiLoading ? 'Evaluating…' : 'Evaluate with AI'}</span>
                    </button>
                  </div>

                  {(t1AiOut || t1AiErr) && (
                    <div
                      aria-live="polite"
                      className="mt-4 rounded-xl border border-[#D5DED7] bg-[#F6F8F5] p-4 text-sm leading-relaxed whitespace-pre-line text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                    >
                      {t1AiErr ? (
                        <span className="text-[#B3261E] dark:text-[#FF8A80]">
                          {t1AiErr}
                        </span>
                      ) : (
                        t1AiOut
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. TASK 2 ESSAY WRITING */}
          {activeTab === 'writing' && (
            <div
              id="panel-writing"
              role="tabpanel"
              aria-labelledby="tab-writing"
              className="mt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE7] pb-4 dark:border-[#1E352A]">
                <div>
                  <div className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                    {currentPrompt.topic} · Writing Task 2 · Minimum 250 words
                  </div>
                  <h3 className="mt-1 max-w-3xl font-display text-lg font-bold leading-snug text-[#0B2E22] sm:text-xl dark:text-[#EAF3EC]">
                    {currentPrompt.prompt}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOutline((v) => !v)}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-1.5 text-xs font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
                  >
                    {showOutline ? 'Hide Band 8 outline' : 'View Band 8 outline'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPromptIndex((i) => (i + 1) % TASK2_PROMPTS.length);
                      setShowOutline(false);
                      setW2AiOut('');
                      setW2AiErr('');
                    }}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-1.5 text-xs font-semibold text-[#12633F] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#3DBB7D]"
                  >
                    New question →
                  </button>
                </div>
              </div>

              {showOutline && (
                <div className="mt-4 grid gap-3 rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-4 text-sm sm:grid-cols-2 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                      Thesis
                    </div>
                    <p className="mt-1 text-[#0B2E22] dark:text-[#EAF3EC]">
                      {currentPrompt.band8Outline.thesis}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                      Body Paragraph 1
                    </div>
                    <p className="mt-1 text-[#0B2E22] dark:text-[#EAF3EC]">
                      {currentPrompt.band8Outline.body1}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                      Body Paragraph 2
                    </div>
                    <p className="mt-1 text-[#0B2E22] dark:text-[#EAF3EC]">
                      {currentPrompt.band8Outline.body2}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                      Conclusion
                    </div>
                    <p className="mt-1 text-[#0B2E22] dark:text-[#EAF3EC]">
                      {currentPrompt.band8Outline.conclusion}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className="tabular-nums font-display text-3xl font-extrabold text-[#0B2E22] dark:text-[#EAF3EC]">
                  {formatMmSs(w2Seconds)}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setW2Running((r) => !r)}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#12633F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
                  >
                    {w2Running ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause timer</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Start 40-min timer</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setW2Running(false);
                      setW2Seconds(2400);
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-2 text-xs font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              <textarea
                aria-label="Writing Task 2 essay editor"
                value={essay2}
                onChange={(e) => handleEssay2Change(e.target.value)}
                placeholder="Plan your stance in 5 minutes, then draft your introduction, two body paragraphs, and conclusion..."
                className="mt-3 min-h-[240px] w-full rounded-xl border border-[#D5DED7] bg-[#F9FBF9] p-4 text-sm leading-relaxed text-[#0B2E22] focus:border-[#12633F] focus:outline-none dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span
                  aria-live="polite"
                  className={`tabular-nums text-xs font-semibold ${
                    w2Words >= 250
                      ? 'text-[#12633F] dark:text-[#6EDBA3]'
                      : 'text-[#4D6358] dark:text-[#9DB3A5]'
                  }`}
                >
                  {w2Words} {w2Words === 1 ? 'word' : 'words'} ·{' '}
                  {w2Words >= 250
                    ? '250-word target met'
                    : `${250 - w2Words} more to reach 250 words`}
                </span>

                <button
                  type="button"
                  onClick={handleTask2Ai}
                  disabled={w2AiLoading}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] disabled:opacity-60 dark:bg-[#3DBB7D] dark:text-[#06150E]"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>{w2AiLoading ? 'Evaluating…' : 'Evaluate with AI'}</span>
                </button>
              </div>

              {(w2AiOut || w2AiErr) && (
                <div
                  aria-live="polite"
                  className="mt-4 rounded-xl border border-[#D5DED7] bg-[#F6F8F5] p-4 text-sm leading-relaxed whitespace-pre-line text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                >
                  {w2AiErr ? (
                    <span className="text-[#B3261E] dark:text-[#FF8A80]">
                      {w2AiErr}
                    </span>
                  ) : (
                    w2AiOut
                  )}
                </div>
              )}
            </div>
          )}

          {/* 5. SPEAKING PART 2 */}
          {activeTab === 'speaking' && (
            <div
              id="panel-speaking"
              role="tabpanel"
              aria-labelledby="tab-speaking"
              className="mt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE7] pb-4 dark:border-[#1E352A]">
                <div>
                  <div className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                    Speaking Part 2 Cue Card · 1 min prepare · 2 min speak
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    {currentCue.prompt}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCueIndex((i) => (i + 1) % SPEAKING_CUE_CARDS.length);
                    setSPhase('idle');
                    setSSeconds(60);
                    setSAiOut('');
                    setSAiErr('');
                  }}
                  className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3 py-1.5 text-xs font-semibold text-[#12633F] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#3DBB7D]"
                >
                  New cue card →
                </button>
              </div>

              <div className="mt-6 grid gap-8 lg:grid-cols-12">
                <div className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-5 lg:col-span-5 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#4D6358] dark:text-[#9DB3A5]">
                    You should say:
                  </p>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#0B2E22] dark:text-[#EAF3EC]">
                    {currentCue.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>

                  <div className="mt-6 border-t border-[#E5ECE7] pt-4 dark:border-[#1E352A]">
                    <div className="tabular-nums font-display text-3xl font-extrabold text-[#0B2E22] dark:text-[#EAF3EC]">
                      {formatMmSs(sSeconds)}
                    </div>
                    <p
                      aria-live="polite"
                      className="mt-1 text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]"
                    >
                      {sPhase === 'idle' &&
                        'Part 2 gives you 1 minute to prepare keywords, then 2 minutes to speak.'}
                      {sPhase === 'prep' &&
                        'Prepare now: jot down brief keywords rather than full sentences.'}
                      {sPhase === 'speak' &&
                        'Speak now: keep talking steadily until the 2-minute timer finishes.'}
                      {sPhase === 'done' &&
                        'Time is up. Review your transcript or try extending your examples.'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSPhase('prep');
                          setSSeconds(60);
                        }}
                        className="shrink-0 whitespace-nowrap rounded-lg bg-[#12633F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
                      >
                        {sPhase === 'idle' ? 'Start preparing' : 'Restart prep'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSPhase('idle');
                          setSSeconds(60);
                        }}
                        className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-3.5 py-2 text-xs font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]"
                      >
                        Stop
                      </button>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="speaking-transcript"
                      className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]"
                    >
                      Type or dictate what you said for AI band estimation (pronunciation is not scored from text).
                    </label>
                    <button
                      type="button"
                      onClick={handleToggleDictation}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                        isDictating
                          ? 'border-[#B3261E] bg-[#B3261E]/10 text-[#B3261E] dark:border-[#FF8A80] dark:text-[#FF8A80]'
                          : 'border-[#D5DED7] text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC]'
                      }`}
                    >
                      {isDictating ? (
                        <>
                          <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Stop dictating</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Dictate response</span>
                        </>
                      )}
                    </button>
                  </div>

                  {dictationMsg && (
                    <p className="mt-2 text-xs text-[#4D6358] dark:text-[#9DB3A5]">
                      {dictationMsg}
                    </p>
                  )}

                  <textarea
                    id="speaking-transcript"
                    value={transcript}
                    onChange={(e) => {
                      setTranscript(e.target.value);
                      saveStorage('stx', e.target.value);
                      onProgressUpdate();
                    }}
                    placeholder="Dictate using your microphone or type your Part 2 response here..."
                    className="mt-2.5 min-h-[190px] w-full rounded-xl border border-[#D5DED7] bg-[#F9FBF9] p-4 text-sm leading-relaxed text-[#0B2E22] focus:border-[#12633F] focus:outline-none dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="tabular-nums text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                      {sWords} {sWords === 1 ? 'word' : 'words'} recorded
                    </span>
                    <button
                      type="button"
                      onClick={handleSpeakingAi}
                      disabled={sAiLoading}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] disabled:opacity-60 dark:bg-[#3DBB7D] dark:text-[#06150E]"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>{sAiLoading ? 'Evaluating…' : 'Evaluate with AI'}</span>
                    </button>
                  </div>

                  {(sAiOut || sAiErr) && (
                    <div
                      aria-live="polite"
                      className="mt-4 rounded-xl border border-[#D5DED7] bg-[#F6F8F5] p-4 text-sm leading-relaxed whitespace-pre-line text-[#0B2E22] dark:border-[#21392D] dark:bg-[#0B1B14] dark:text-[#EAF3EC]"
                    >
                      {sAiErr ? (
                        <span className="text-[#B3261E] dark:text-[#FF8A80]">
                          {sAiErr}
                        </span>
                      ) : (
                        sAiOut
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 6. VOCABULARY FLASHCARDS */}
          {activeTab === 'vocab' && (
            <div
              id="panel-vocab"
              role="tabpanel"
              aria-labelledby="tab-vocab"
              className="mt-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5ECE7] pb-4 dark:border-[#1E352A]">
                <div>
                  <div className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                    Academic Vocabulary Deck · Spaced repetition
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                    High-utility Band 7+ words
                  </h3>
                </div>
                <span className="tabular-nums text-sm font-semibold text-[#12633F] dark:text-[#3DBB7D]">
                  {knownWords.length} of {VOCAB_CARDS.length} learned
                </span>
              </div>

              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#E5ECE7] dark:bg-[#1E352A]">
                <div
                  className="h-full bg-[#12633F] transition-all duration-200 dark:bg-[#3DBB7D]"
                  style={{
                    width: `${(knownWords.length / VOCAB_CARDS.length) * 100}%`,
                  }}
                />
              </div>

              <div className="mt-6">
                {currentCardIdx < 0 ? (
                  <div className="rounded-xl border border-[#E5ECE7] bg-[#F9FBF9] p-8 text-center dark:border-[#1E352A] dark:bg-[#0B1B14]">
                    <CheckCircle2
                      className="mx-auto h-8 w-8 text-[#12633F] dark:text-[#3DBB7D]"
                      aria-hidden="true"
                    />
                    <h4 className="mt-3 font-display text-2xl font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                      All {VOCAB_CARDS.length} words mastered
                    </h4>
                    <p className="mt-1.5 text-sm text-[#4D6358] dark:text-[#9DB3A5]">
                      Reset the deck whenever you want a fresh round of spaced review.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    aria-live="polite"
                    className="w-full cursor-pointer rounded-xl border border-[#D5DED7] bg-[#F9FBF9] p-7 text-left transition-colors hover:border-[#12633F]/50 dark:border-[#21392D] dark:bg-[#0B1B14] dark:hover:border-[#3DBB7D]/50"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#4D6358] dark:text-[#9DB3A5]">
                        {VOCAB_CARDS[currentCardIdx].pos} ·{' '}
                        <span className="font-mono">
                          {VOCAB_CARDS[currentCardIdx].phonetic}
                        </span>
                      </span>
                      <span className="text-xs font-medium text-[#12633F] dark:text-[#3DBB7D]">
                        {flipped ? 'Click to hide definition' : 'Click card to reveal meaning'}
                      </span>
                    </div>

                    <div className="mt-3 font-display text-3xl font-extrabold text-[#0B2E22] sm:text-4xl dark:text-[#EAF3EC]">
                      {VOCAB_CARDS[currentCardIdx].word}
                    </div>

                    {flipped && (
                      <div className="mt-4 border-t border-[#E5ECE7] pt-4 dark:border-[#1E352A]">
                        <p className="text-base font-medium text-[#0B2E22] dark:text-[#EAF3EC]">
                          {VOCAB_CARDS[currentCardIdx].meaning}
                        </p>
                        <p className="mt-2 text-sm italic text-[#4D6358] dark:text-[#9DB3A5]">
                          “{VOCAB_CARDS[currentCardIdx].example}”
                        </p>
                      </div>
                    )}
                  </button>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={currentCardIdx < 0}
                    onClick={handleKnowWord}
                    className="shrink-0 whitespace-nowrap rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] disabled:opacity-45 dark:bg-[#3DBB7D] dark:text-[#06150E]"
                  >
                    I know it
                  </button>
                  <button
                    type="button"
                    disabled={currentCardIdx < 0}
                    onClick={handleLaterWord}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-4 py-2 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] disabled:opacity-45 dark:border-[#21392D] dark:text-[#EAF3EC]"
                  >
                    Show me later
                  </button>
                  <button
                    type="button"
                    onClick={handleResetVocab}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#D5DED7] px-4 py-2 text-sm font-semibold text-[#4D6358] hover:text-[#0B2E22] dark:border-[#21392D] dark:text-[#9DB3A5]"
                  >
                    Start over
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
