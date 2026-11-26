import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { VOCAB_CARDS, type CefrLevel, type SkillKey } from '../data/arenaData';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';
import { loadStorage, saveStorage } from '../utils/storage';

export interface QuotaStatus {
  plan: 'free' | 'pass30' | 'pro';
  expiresAt: number | null;
  used: number;
  limit: number | null;
  remaining: number | null;
  stripeConfigured: boolean;
}

export interface EvaluationHistoryItem {
  id: string;
  mode: string;
  wordCount: number;
  feedbackPreview: string;
}

export interface UserStudyProfile {
  displayName: string;
  targetBand: number;
  scores: Record<SkillKey, number>;
  cefrLevel: 'Unassessed' | 'Below A1' | CefrLevel;
  knownVocab: number[];
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string;
  profile: UserStudyProfile | null;
  quota: QuotaStatus | null;
  entitlementToken: string | null;
  evaluations: EvaluationHistoryItem[];
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
  refreshQuota: () => Promise<void>;
  verifyStripeSession: (sessionId: string) => Promise<{ ok: boolean; message: string }>;
  syncScoreboard: (scores: Record<SkillKey, number>, targetBand: number) => Promise<void>;
  syncStudyProgress: (cefrLevel: UserStudyProfile['cefrLevel'], knownVocab: number[]) => Promise<void>;
  logEvaluation: (mode: string, wordCount: number, feedback: string) => Promise<void>;
  setQuotaFromEvaluate: (nextQuota: Partial<QuotaStatus>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ALLOWED_CEFR = new Set(['Unassessed', 'Below A1', 'A1', 'A2', 'B1', 'B2', 'C1']);
const ALLOWED_MODES = new Set([
  'reading',
  'listening',
  'writing-task-1',
  'writing-task-2',
  'speaking',
  'general',
]);

function clampBand(val: number, min = 0, max = 9): number {
  const num = Number.isFinite(val) ? val : min;
  return Math.min(max, Math.max(min, Math.round(num * 2) / 2));
}

function sanitizeVocab(arr: number[]): number[] {
  return Array.from(
    new Set(
      arr.filter((n) => Number.isInteger(n) && n >= 0 && n < VOCAB_CARDS.length)
    )
  ).slice(0, 50);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [profile, setProfile] = useState<UserStudyProfile | null>(null);
  const [quota, setQuota] = useState<QuotaStatus | null>(null);
  const [entitlementToken, setEntitlementToken] = useState<string | null>(null);
  const [evaluations, setEvaluations] = useState<EvaluationHistoryItem[]>([]);

  const fetchQuotaWithUser = useCallback(
    async (firebaseUser: User, explicitToken?: string | null) => {
      try {
        const idToken = await firebaseUser.getIdToken();
        const headers: Record<string, string> = {
          Authorization: `Bearer ${idToken}`,
        };
        const tokenToSend = explicitToken ?? entitlementToken;
        if (tokenToSend) {
          headers['X-Entitlement-Token'] = tokenToSend;
        }
        const res = await fetch('/api/account/quota', { headers });
        if (res.ok) {
          const data = (await res.json()) as QuotaStatus;
          setQuota(data);
        }
      } catch {
        // Ignore transient network errors when refreshing quota
      }
    },
    [entitlementToken]
  );

  const ensureUserDocument = useCallback(async (firebaseUser: User) => {
    const userPath = `users/${firebaseUser.uid}`;
    const privatePath = `users/${firebaseUser.uid}/private/info`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    if (!snap.exists()) {
      const localScores = loadStorage<Record<SkillKey, number>>('sc', {
        L: 6.5,
        R: 6.5,
        W: 6.0,
        S: 6.0,
      });
      const localTarget = loadStorage<number>('tg', 7.0);
      const localKnown = sanitizeVocab(loadStorage<number[]>('known', []));
      const localProfile = loadStorage<{ level?: string }>('profile', {});
      const localLevel =
        localProfile.level && ALLOWED_CEFR.has(localProfile.level)
          ? (localProfile.level as UserStudyProfile['cefrLevel'])
          : 'Unassessed';

      const displayName = (
        firebaseUser.displayName ||
        firebaseUser.email?.split('@')[0] ||
        'Learner'
      )
        .trim()
        .slice(0, 100);
      const email = (firebaseUser.email || '').trim().slice(0, 254);

      try {
        const batch = writeBatch(db);
        batch.set(userRef, {
          uid: firebaseUser.uid,
          displayName: displayName || 'Learner',
          targetBand: clampBand(localTarget, 4, 9),
          scoreL: clampBand(localScores.L),
          scoreR: clampBand(localScores.R),
          scoreW: clampBand(localScores.W),
          scoreS: clampBand(localScores.S),
          cefrLevel: localLevel,
          knownVocab: localKnown,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (email.length >= 3) {
          const privateRef = doc(db, 'users', firebaseUser.uid, 'private', 'info');
          batch.set(privateRef, {
            uid: firebaseUser.uid,
            email,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `${userPath} + ${privatePath}`);
      }
    }
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setQuota(null);
        setEntitlementToken(null);
        setEvaluations([]);
        return;
      }

      void ensureUserDocument(firebaseUser);
      void fetchQuotaWithUser(firebaseUser);
    });

    return () => unsubAuth();
  }, [ensureUserDocument, fetchQuotaWithUser]);

  useEffect(() => {
    if (!authReady || !user) return;

    const profilePath = `users/${user.uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const nextProfile: UserStudyProfile = {
          displayName: String(data.displayName || 'Learner'),
          targetBand: Number(data.targetBand ?? 7.0),
          scores: {
            L: Number(data.scoreL ?? 6.5),
            R: Number(data.scoreR ?? 6.5),
            W: Number(data.scoreW ?? 6.0),
            S: Number(data.scoreS ?? 6.0),
          },
          cefrLevel: ALLOWED_CEFR.has(String(data.cefrLevel))
            ? (data.cefrLevel as UserStudyProfile['cefrLevel'])
            : 'Unassessed',
          knownVocab: Array.isArray(data.knownVocab)
            ? data.knownVocab.filter((n): n is number => typeof n === 'number')
            : [],
        };
        setProfile(nextProfile);

        saveStorage('sc', nextProfile.scores);
        saveStorage('tg', nextProfile.targetBand);
        saveStorage('known', nextProfile.knownVocab);
        if (nextProfile.cefrLevel !== 'Unassessed') {
          saveStorage('profile', {
            level: nextProfile.cefrLevel,
            date: new Date().toISOString().slice(0, 10),
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }
    );

    const evalsPath = `users/${user.uid}/evaluations`;
    const evalQuery = query(
      collection(db, 'users', user.uid, 'evaluations'),
      where('uid', '==', user.uid),
      limit(20)
    );

    const unsubEvals = onSnapshot(
      evalQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const data = d.data();
            const ts =
              data.createdAt && typeof data.createdAt.toMillis === 'function'
                ? (data.createdAt.toMillis() as number)
                : 0;
            return {
              id: d.id,
              mode: String(data.mode || 'general'),
              wordCount: Number(data.wordCount || 0),
              feedbackPreview: String(data.feedbackPreview || ''),
              ts,
            };
          })
          .sort((a, b) => b.ts - a.ts)
          .slice(0, 10)
          .map(({ id, mode, wordCount, feedbackPreview }) => ({
            id,
            mode,
            wordCount,
            feedbackPreview,
          }));
        setEvaluations(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, evalsPath);
      }
    );

    return () => {
      unsubProfile();
      unsubEvals();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  }, []);

  const refreshQuota = useCallback(async () => {
    if (!auth.currentUser) return;
    await fetchQuotaWithUser(auth.currentUser);
  }, [fetchQuotaWithUser]);

  const verifyStripeSession = useCallback(
    async (sessionId: string) => {
      if (!auth.currentUser) {
        return { ok: false, message: 'Sign in with Google to activate your pass.' };
      }
      const idToken = await auth.currentUser.getIdToken();
      const res = await fetch(
        `/api/stripe/verify-session?session_id=${encodeURIComponent(sessionId)}`,
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );
      const data = (await res.json()) as {
        verified?: boolean;
        plan?: 'pass30' | 'pro';
        expiresAt?: number;
        entitlementToken?: string;
        error?: string;
      };
      if (!res.ok || !data.verified) {
        return {
          ok: false,
          message: data.error || 'Could not confirm payment status.',
        };
      }
      const tok = data.entitlementToken || null;
      setEntitlementToken(tok);
      await fetchQuotaWithUser(auth.currentUser, tok);
      return {
        ok: true,
        message:
          data.plan === 'pro'
            ? 'Pro membership is active. Unlimited AI Examiner feedback is unlocked.'
            : '30-Day Exam Pass is active. Unlimited AI Examiner feedback is unlocked.',
      };
    },
    [fetchQuotaWithUser]
  );

  const syncScoreboard = useCallback(
    async (scores: Record<SkillKey, number>, targetBand: number) => {
      if (!auth.currentUser) return;
      const path = `users/${auth.currentUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          targetBand: clampBand(targetBand, 4, 9),
          scoreL: clampBand(scores.L),
          scoreR: clampBand(scores.R),
          scoreW: clampBand(scores.W),
          scoreS: clampBand(scores.S),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    []
  );

  const syncStudyProgress = useCallback(
    async (cefrLevel: UserStudyProfile['cefrLevel'], knownVocab: number[]) => {
      if (!auth.currentUser) return;
      const path = `users/${auth.currentUser.uid}`;
      const safeLevel = ALLOWED_CEFR.has(cefrLevel) ? cefrLevel : 'Unassessed';
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          cefrLevel: safeLevel,
          knownVocab: sanitizeVocab(knownVocab),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    []
  );

  const logEvaluation = useCallback(
    async (mode: string, wordCount: number, feedback: string) => {
      if (!auth.currentUser) return;
      const safeId = `eval_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const path = `users/${auth.currentUser.uid}/evaluations/${safeId}`;
      const safeMode = ALLOWED_MODES.has(mode) ? mode : 'general';
      const safePreview = feedback.trim().slice(0, 600) || 'Evaluation saved.';
      const safeWords = Math.min(5000, Math.max(0, Math.round(wordCount)));

      try {
        const batch = writeBatch(db);
        batch.set(
          doc(db, 'users', auth.currentUser.uid, 'evaluations', safeId),
          {
            uid: auth.currentUser.uid,
            mode: safeMode,
            wordCount: safeWords,
            feedbackPreview: safePreview,
            createdAt: serverTimestamp(),
          }
        );
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    []
  );

  const setQuotaFromEvaluate = useCallback((nextQuota: Partial<QuotaStatus>) => {
    setQuota((prev) => {
      if (!prev) {
        return {
          plan: nextQuota.plan ?? 'free',
          expiresAt: nextQuota.expiresAt ?? null,
          used: nextQuota.used ?? 0,
          limit: nextQuota.limit ?? 3,
          remaining: nextQuota.remaining ?? 3,
          stripeConfigured: false,
        };
      }
      return { ...prev, ...nextQuota };
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        profile,
        quota,
        entitlementToken,
        evaluations,
        signInWithGoogle,
        signOutUser,
        getIdToken,
        refreshQuota,
        verifyStripeSession,
        syncScoreboard,
        syncStudyProgress,
        logEvaluation,
        setQuotaFromEvaluate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
