import React from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import type { AppView } from './Header';

interface LegalViewProps {
  view: 'privacy' | 'terms' | 'refund' | 'contact';
  onSelectView: (view: AppView) => void;
}

const CONTACT_EMAIL = 'okbabenabess@gmail.com';

export const LegalViews: React.FC<LegalViewProps> = ({ view, onSelectView }) => {
  return (
    <section className="py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <button
          type="button"
          onClick={() => onSelectView('scoreboard')}
          className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#12633F] hover:underline dark:text-[#3DBB7D]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Scoreboard</span>
        </button>

        <div className="mt-5 rounded-2xl border border-[#D5DED7] bg-white p-6 sm:p-8 dark:border-[#1E352A] dark:bg-[#10241B]">
          {view === 'privacy' && (
            <div className="space-y-4 text-sm leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
              <h2 className="font-display text-2xl font-extrabold text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
                Privacy Policy
              </h2>
              <p className="text-xs font-medium">Effective date: November 2026</p>
              <p>
                English Arena respects your privacy. This policy explains what data we
                collect when you practise IELTS skills, sign in, or purchase an Exam Pass.
              </p>
              <h3 className="pt-2 font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                1. Information We Store
              </h3>
              <p>
                Without an account, your band scoreboard, drafts, and flashcards are saved
                locally in your browser. When you sign in with Google, we store your display
                name, target band, skill scores, CEFR level, learned vocabulary indices, and
                recent AI evaluation summaries in Firebase Firestore, with your email
                isolated in a private owner-only subcollection.
              </p>
              <h3 className="pt-2 font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                2. AI Examiner Processing &amp; Payments
              </h3>
              <p>
                Text submitted to the AI Examiner is sent over HTTPS to our backend solely
                to generate formative feedback. Card payments are handled directly by
                Stripe Checkout; English Arena never receives or stores your card number.
              </p>
              <h3 className="pt-2 font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                3. Data Deletion &amp; Questions
              </h3>
              <p>
                You may request account or data deletion anytime by emailing{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-semibold text-[#12633F] underline dark:text-[#3DBB7D]"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </div>
          )}

          {view === 'terms' && (
            <div className="space-y-4 text-sm leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
              <h2 className="font-display text-2xl font-extrabold text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
                Terms of Service
              </h2>
              <p className="text-xs font-medium">Effective date: November 2026</p>
              <p>
                By using English Arena, you agree to use the platform for personal English
                and IELTS preparation in compliance with applicable law.
              </p>
              <h3 className="pt-2 font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                1. Practice Estimates &amp; Non-Affiliation
              </h3>
              <p>
                English Arena is an independent study workspace and is not affiliated with,
                endorsed by, or connected to the IELTS partners (British Council, IDP, or
                Cambridge University Press &amp; Assessment). All CEFR levels and band
                evaluations are practice estimates, not official exam scores.
              </p>
              <h3 className="pt-2 font-display text-base font-bold text-[#0B2E22] dark:text-[#EAF3EC]">
                2. Fair Use &amp; Accounts
              </h3>
              <p>
                Starter accounts receive 3 complimentary AI Examiner evaluations per month.
                Automated scraping, credential sharing, or bypassing usage limits may result
                in access suspension.
              </p>
            </div>
          )}

          {view === 'refund' && (
            <div className="space-y-4 text-sm leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
              <h2 className="font-display text-2xl font-extrabold text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
                Refund Policy
              </h2>
              <p className="text-xs font-medium">14-Day Money-Back Guarantee</p>
              <p>
                If you purchased a 30-Day Exam Pass or Monthly Pro subscription and are not
                satisfied, you may request a full refund within 14 days of your purchase.
              </p>
              <p>
                To request a refund or cancel a recurring Monthly Pro subscription, email{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-semibold text-[#12633F] underline dark:text-[#3DBB7D]"
                >
                  {CONTACT_EMAIL}
                </a>{' '}
                from your Google account email with your checkout confirmation date. Refunds
                are issued back to your original payment method via Stripe within 5–10
                business days.
              </p>
            </div>
          )}

          {view === 'contact' && (
            <div className="space-y-4 text-sm leading-relaxed text-[#4D6358] dark:text-[#B4C7BC]">
              <h2 className="font-display text-2xl font-extrabold text-[#0B2E22] sm:text-3xl dark:text-[#EAF3EC]">
                Contact &amp; Support
              </h2>
              <p>
                Need help with your account, Exam Pass billing, or IELTS practice modules?
                Reach out directly and we typically respond within one business day.
              </p>
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#D5DED7] bg-[#F9FBF9] p-4 dark:border-[#1E352A] dark:bg-[#0B1B14]">
                <Mail
                  className="h-5 w-5 shrink-0 text-[#12633F] dark:text-[#3DBB7D]"
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#4D6358] dark:text-[#9DB3A5]">
                    Support &amp; Billing Email
                  </div>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="font-display text-base font-bold text-[#0B2E22] hover:underline dark:text-[#EAF3EC]"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
