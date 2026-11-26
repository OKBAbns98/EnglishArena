import React, { useState } from 'react';
import { Check, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from './Header';

interface PricingSectionProps {
  checkoutBanner: { type: 'success' | 'info' | 'error'; message: string } | null;
  onSelectView: (view: AppView) => void;
}

const PLANS = [
  {
    id: 'free' as const,
    name: 'Starter',
    price: '$0',
    cadence: 'forever',
    summary: 'Complete IELTS practice workspace with 3 free AI Examiner reviews each month.',
    features: [
      'All Reading, Listening, Writing, Speaking & Vocab drills',
      '25-question A1–C1 Level Test & 4-week Study Plan',
      '3 Gemini AI Examiner evaluations per month',
      'Cloud sync across devices with Google Sign-In',
    ],
  },
  {
    id: 'pass30' as const,
    name: '30-Day Exam Pass',
    price: '$9',
    cadence: 'one-time',
    summary: 'Built for final-month exam sprints with unlimited AI grading and feedback.',
    features: [
      'Everything in Starter',
      'Unlimited AI Examiner reviews for Writing, Speaking, Reading & Listening',
      'Saved evaluation history in your account',
      'No recurring subscription — expires automatically after 30 days',
    ],
  },
  {
    id: 'pro' as const,
    name: 'Monthly Pro',
    price: '$12',
    cadence: 'per month',
    summary: 'Continuous AI coaching and full study sync for multi-month band improvement.',
    features: [
      'Everything in 30-Day Exam Pass',
      'Continuous unlimited AI Examiner grading',
      'Priority support via email',
      'Cancel anytime in one click',
    ],
  },
];

export const PricingSection: React.FC<PricingSectionProps> = ({
  checkoutBanner,
  onSelectView,
}) => {
  const { user, signingIn, authError, quota, signInWithGoogle, signOutUser, getIdToken } =
    useAuth();
  const [loadingPlan, setLoadingPlan] = useState<'pass30' | 'pro' | null>(null);
  const [checkoutError, setCheckoutError] = useState('');

  const handleCheckout = async (plan: 'pass30' | 'pro') => {
    setCheckoutError('');
    if (!user) {
      await signInWithGoogle();
      return;
    }

    setLoadingPlan(plan);
    try {
      const idToken = await getIdToken();
      if (!idToken) {
        setCheckoutError('Please sign in with Google before checking out.');
        return;
      }

      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ plan }),
      });

      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setCheckoutError(data.error || 'Unable to start Stripe Checkout right now.');
        return;
      }

      // Verify URL is a genuine HTTPS Stripe Checkout URL before navigating
      const parsed = new URL(data.url);
      if (parsed.protocol !== 'https:') {
        setCheckoutError('Invalid checkout destination received.');
        return;
      }
      window.location.assign(parsed.toString());
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Unable to start checkout right now.'
      );
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <section id="pricing" className="py-8 sm:py-12">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-balance font-display text-2xl font-extrabold tracking-tight text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
              Account &amp; Exam Pass Pricing
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4D6358] sm:text-base dark:text-[#9DB3A5]">
              Every core IELTS drill, timer, level test, and study plan is free.
              Upgrade only if you want unlimited Gemini AI Examiner evaluations.
            </p>
          </div>
        </div>

        {/* Account Status Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D5DED7] bg-white p-5 dark:border-[#1E352A] dark:bg-[#10241B]">
          {user ? (
            <>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                  Signed in with Google
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                  {user.displayName || user.email}
                </div>
                <p className="mt-0.5 text-sm text-[#4D6358] dark:text-[#9DB3A5]">
                  {quota?.plan === 'pro'
                    ? 'Active plan: Monthly Pro · Unlimited AI Examiner evaluations'
                    : quota?.plan === 'pass30'
                      ? 'Active plan: 30-Day Exam Pass · Unlimited AI Examiner evaluations'
                      : `Active plan: Starter · ${quota?.remaining ?? 3} of ${quota?.limit ?? 3} free AI evaluations remaining this month`}
                </p>
              </div>
              <button
                type="button"
                onClick={signOutUser}
                className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#D5DED7] px-4 py-2 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC] dark:hover:bg-[#152E23]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-[#12633F] dark:text-[#3DBB7D]">
                  Cloud Sync &amp; AI Access
                </div>
                <div className="mt-1 font-display text-lg font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                  Sign in to sync your band scores and unlock 3 free AI reviews/month
                </div>
                <p className="mt-0.5 text-sm text-[#4D6358] dark:text-[#9DB3A5]">
                  Your drafts and scores sync automatically across sessions once signed in.
                </p>
              </div>
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={signingIn}
                className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[#12633F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D4D31] disabled:opacity-60 dark:bg-[#3DBB7D] dark:text-[#06150E] dark:hover:bg-[#52CE91]"
              >
                {signingIn ? 'Signing in…' : 'Sign in with Google'}
              </button>
            </>
          )}
        </div>

        {(checkoutBanner || checkoutError || authError) && (
          <div
            aria-live="polite"
            className={`mt-4 rounded-xl border p-4 text-sm font-medium ${
              checkoutBanner?.type === 'success' && !checkoutError && !authError
                ? 'border-[#12633F]/30 bg-[#12633F]/8 text-[#0B2E22] dark:border-[#3DBB7D]/40 dark:bg-[#3DBB7D]/10 dark:text-[#EAF3EC]'
                : 'border-[#B3261E]/35 bg-[#B3261E]/8 text-[#B3261E] dark:border-[#FF8A80]/35 dark:text-[#FF8A80]'
            }`}
          >
            {checkoutError || authError || checkoutBanner?.message}
          </div>
        )}

        {/* Pricing Tiers */}
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent =
              (plan.id === 'free' && (!quota || quota.plan === 'free')) ||
              quota?.plan === plan.id;
            const isHighlighted = plan.id === 'pass30';

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  isHighlighted
                    ? 'border-[#12633F] bg-[#0B2E22] text-[#EAF3EC] dark:border-[#3DBB7D] dark:bg-[#0E2219]'
                    : 'border-[#D5DED7] bg-white text-[#0B2E22] dark:border-[#1E352A] dark:bg-[#10241B] dark:text-[#EAF3EC]'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                    {isCurrent && user && (
                      <span
                        className={`text-xs font-semibold ${
                          isHighlighted
                            ? 'text-[#FFC83D]'
                            : 'text-[#12633F] dark:text-[#3DBB7D]'
                        }`}
                      >
                        Current plan
                      </span>
                    )}
                  </div>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span
                      className={`tabular-nums font-display text-4xl font-extrabold ${
                        isHighlighted ? 'text-[#FFC83D]' : ''
                      }`}
                    >
                      {plan.price}
                    </span>
                    <span
                      className={`text-sm ${
                        isHighlighted
                          ? 'text-[#A5BDB0]'
                          : 'text-[#4D6358] dark:text-[#9DB3A5]'
                      }`}
                    >
                      {plan.cadence}
                    </span>
                  </div>

                  <p
                    className={`mt-3 text-sm leading-relaxed ${
                      isHighlighted
                        ? 'text-[#C5D8CD]'
                        : 'text-[#4D6358] dark:text-[#9DB3A5]'
                    }`}
                  >
                    {plan.summary}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-sm">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isHighlighted
                              ? 'text-[#FFC83D]'
                              : 'text-[#12633F] dark:text-[#3DBB7D]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 border-t border-current/10 pt-5">
                  {plan.id === 'free' ? (
                    <button
                      type="button"
                      onClick={() => onSelectView('practice')}
                      className="w-full cursor-pointer rounded-lg border border-[#D5DED7] px-4 py-2.5 text-sm font-semibold text-[#0B2E22] hover:bg-[#F0F4F1] dark:border-[#21392D] dark:text-[#EAF3EC] dark:hover:bg-[#152E23]"
                    >
                      Continue with Starter
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCheckout(plan.id)}
                      disabled={loadingPlan === plan.id || isCurrent}
                      className={`w-full cursor-pointer rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-55 ${
                        isHighlighted
                          ? 'bg-[#FFC83D] text-[#0B2E22] hover:bg-[#FFD361]'
                          : 'bg-[#12633F] text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]'
                      }`}
                    >
                      {isCurrent
                        ? 'Active on your account'
                        : loadingPlan === plan.id
                          ? 'Opening Stripe Checkout…'
                          : user
                            ? `Get ${plan.name}`
                            : 'Sign in & Continue'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D5DED7] bg-white px-5 py-4 text-xs text-[#4D6358] dark:border-[#1E352A] dark:bg-[#10241B] dark:text-[#9DB3A5]">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#12633F] dark:text-[#3DBB7D]" aria-hidden="true" />
            <span>
              Payments processed securely via Stripe Checkout. Protected by our 14-day refund policy.
            </span>
          </span>
          <div className="flex flex-wrap gap-4 font-semibold">
            <button
              type="button"
              onClick={() => onSelectView('refund')}
              className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
            >
              Refund Policy
            </button>
            <button
              type="button"
              onClick={() => onSelectView('terms')}
              className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => onSelectView('privacy')}
              className="cursor-pointer hover:text-[#0B2E22] dark:hover:text-[#EAF3EC]"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
