import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import Stripe from 'stripe';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const FREE_MONTHLY_EVALUATIONS = 3;
const ALLOWED_MODES = new Set([
  'reading',
  'listening',
  'writing-task-1',
  'writing-task-2',
  'speaking',
  'general',
]);

const SYSTEM_INSTRUCTION =
  'You are an experienced IELTS examiner and coach. Give honest, specific, structured, and encouraging feedback strictly on IELTS practice work and English learning. Write clean plain text using short labelled sections (no markdown asterisks or hash symbols), and keep the whole evaluation concise and actionable (under 280 words). Always state that scores are estimates, not official IELTS results.';

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

// Session/entitlement HMAC secret: reads env var with in-memory random fallback
const SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

type PlanTier = 'free' | 'pass30' | 'pro';

interface EntitlementPayload {
  uid: string;
  plan: Exclude<PlanTier, 'free'>;
  expiresAt: number;
}

interface QuotaCookiePayload {
  uid: string;
  monthKey: string;
  used: number;
}

const memoryQuota = new Map<string, { monthKey: string; used: number }>();
const memoryEntitlements = new Map<string, EntitlementPayload>();

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

function signPayload(data: unknown): string {
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedPayload<T>(token: string | undefined): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function setPartitionedCookie(
  res: Response,
  name: string,
  value: string,
  maxAgeMs: number
): void {
  res.cookie(name, value, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
    maxAge: maxAgeMs,
  });
}

function getEffectiveEntitlement(
  req: Request,
  uid: string
): EntitlementPayload | null {
  const now = Date.now();

  const headerToken = req.header('x-entitlement-token');
  const fromHeader = verifySignedPayload<EntitlementPayload>(headerToken);
  if (fromHeader && fromHeader.uid === uid && fromHeader.expiresAt > now) {
    return fromHeader;
  }

  const cookies = parseCookies(req.headers.cookie);
  const fromCookie = verifySignedPayload<EntitlementPayload>(cookies.ea_pass);
  if (fromCookie && fromCookie.uid === uid && fromCookie.expiresAt > now) {
    return fromCookie;
  }

  const fromMem = memoryEntitlements.get(uid);
  if (fromMem && fromMem.expiresAt > now) {
    return fromMem;
  }

  return null;
}

function getEffectiveQuotaUsed(req: Request, uid: string): number {
  const monthKey = currentMonthKey();
  const mem = memoryQuota.get(uid);
  const memUsed = mem && mem.monthKey === monthKey ? mem.used : 0;

  const cookies = parseCookies(req.headers.cookie);
  const cookieQuota = verifySignedPayload<QuotaCookiePayload>(cookies.ea_quota);
  const cookieUsed =
    cookieQuota && cookieQuota.uid === uid && cookieQuota.monthKey === monthKey
      ? Math.max(0, Number(cookieQuota.used) || 0)
      : 0;

  return Math.max(memUsed, cookieUsed);
}

function recordFreeUsage(res: Response, uid: string, nextUsed: number): void {
  const monthKey = currentMonthKey();
  memoryQuota.set(uid, { monthKey, used: nextUsed });
  const token = signPayload({ uid, monthKey, used: nextUsed } satisfies QuotaCookiePayload);
  setPartitionedCookie(res, 'ea_quota', token, 35 * 24 * 60 * 60 * 1000);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getStripeClient(): Stripe | null {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret || !secret.startsWith('sk_')) {
    return null;
  }
  return new Stripe(secret);
}

function resolveSafeOrigin(req: Request): string {
  const envUrl = process.env.APP_URL;
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fall back to request host
    }
  }

  const forwardedHost = req.header('x-forwarded-host');
  const host = (forwardedHost || req.header('host') || 'localhost:3000')
    .split(',')[0]
    .trim();
  const safeHost = /^[a-zA-Z0-9.-]+(?::\d+)?$/.test(host) ? host : 'localhost:3000';
  const isLocal = safeHost.startsWith('localhost') || safeHost.startsWith('127.0.0.1');
  const proto = isLocal ? 'http' : 'https';
  return `${proto}://${safeHost}`;
}

interface AuthenticatedRequest extends Request {
  authUser?: DecodedIdToken;
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.header('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Please sign in with Google to use AI Examiner feedback.',
    });
    return;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    req.authUser = decoded;
    next();
  } catch {
    res.status(401).json({
      error: 'Your sign-in session expired. Please sign in again.',
    });
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  const evaluateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many evaluation requests. Please wait a few minutes and try again.' },
  });

  const checkoutLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many checkout requests. Please try again shortly.' },
  });

  // Stripe webhook requires raw body before express.json()
  app.post(
    '/api/stripe/webhook',
    express.raw({ type: 'application/json' }),
    (req: Request, res: Response) => {
      const stripe = getStripeClient();
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      const sig = req.header('stripe-signature');

      if (!stripe || !webhookSecret || !sig) {
        res.status(400).json({ error: 'Webhook verification unavailable.' });
        return;
      }

      try {
        const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
        if (event.type === 'checkout.session.completed') {
          const session = event.data.object as Stripe.Checkout.Session;
          const uid = session.metadata?.uid;
          const plan = session.metadata?.plan === 'pro' ? 'pro' : 'pass30';
          if (uid && session.payment_status === 'paid') {
            const days = plan === 'pro' ? 32 : 30;
            memoryEntitlements.set(uid, {
              uid,
              plan,
              expiresAt: Date.now() + days * 24 * 60 * 60 * 1000,
            });
          }
        }
        res.json({ received: true });
      } catch {
        res.status(400).json({ error: 'Invalid webhook signature.' });
      }
    }
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/account/quota', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const uid = req.authUser!.uid;
    const entitlement = getEffectiveEntitlement(req, uid);
    const used = getEffectiveQuotaUsed(req, uid);
    const stripeConfigured = Boolean(getStripeClient());

    res.json({
      plan: entitlement ? entitlement.plan : 'free',
      expiresAt: entitlement ? entitlement.expiresAt : null,
      used,
      limit: entitlement ? null : FREE_MONTHLY_EVALUATIONS,
      remaining: entitlement ? null : Math.max(0, FREE_MONTHLY_EVALUATIONS - used),
      stripeConfigured,
    });
  });

  app.post(
    '/api/evaluate',
    evaluateLimiter,
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const uid = req.authUser!.uid;
        const entitlement = getEffectiveEntitlement(req, uid);
        const used = getEffectiveQuotaUsed(req, uid);

        if (!entitlement && used >= FREE_MONTHLY_EVALUATIONS) {
          res.status(402).json({
            code: 'QUOTA_EXCEEDED',
            error: `You have used all ${FREE_MONTHLY_EVALUATIONS} free AI evaluations for this month. Upgrade to Exam Pass or Pro for unlimited feedback.`,
            used,
            limit: FREE_MONTHLY_EVALUATIONS,
            remaining: 0,
          });
          return;
        }

        const { mode, promptText } = req.body as {
          mode?: unknown;
          promptText?: unknown;
        };

        if (typeof promptText !== 'string' || promptText.trim().length < 10) {
          res.status(400).json({ error: 'Please provide enough text to evaluate.' });
          return;
        }

        if (promptText.length > 8000) {
          res.status(400).json({ error: 'Submission is too long (maximum 8,000 characters).' });
          return;
        }

        const safeMode =
          typeof mode === 'string' && ALLOWED_MODES.has(mode) ? mode : 'general';

        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error:
              'AI evaluation is waiting for GEMINI_API_KEY in your environment settings. Configure it in Settings > Secrets to enable live examiner feedback.',
          });
          return;
        }

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Task type: ${safeMode}\n\n${promptText.trim()}`,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });

        const feedback = (response.text ?? '').trim();
        if (!feedback) {
          res.status(502).json({
            error: 'The model returned an empty evaluation. Please try again.',
          });
          return;
        }

        let nextUsed = used;
        if (!entitlement) {
          nextUsed = used + 1;
          recordFreeUsage(res, uid, nextUsed);
        }

        res.json({
          feedback,
          quota: {
            plan: entitlement ? entitlement.plan : 'free',
            used: nextUsed,
            limit: entitlement ? null : FREE_MONTHLY_EVALUATIONS,
            remaining: entitlement
              ? null
              : Math.max(0, FREE_MONTHLY_EVALUATIONS - nextUsed),
          },
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to complete AI evaluation right now.';
        const status =
          message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : message.includes('403') || message.includes('API_KEY_INVALID')
              ? 403
              : 500;
        res.status(status).json({ error: message });
      }
    }
  );

  app.post(
    '/api/stripe/create-checkout-session',
    checkoutLimiter,
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({
          error:
            'Stripe payments are not active yet. Add STRIPE_SECRET_KEY in Settings > Secrets to start accepting card payments.',
        });
        return;
      }

      const { plan } = req.body as { plan?: unknown };
      if (plan !== 'pass30' && plan !== 'pro') {
        res.status(400).json({ error: 'Invalid plan selected.' });
        return;
      }

      const uid = req.authUser!.uid;
      const email = req.authUser!.email;
      const origin = resolveSafeOrigin(req);

      try {
        const isPro = plan === 'pro';
        const configuredPriceId = isPro
          ? process.env.STRIPE_PRICE_ID_PRO
          : process.env.STRIPE_PRICE_ID_PASS;

        const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
          configuredPriceId && configuredPriceId.startsWith('price_')
            ? [{ price: configuredPriceId, quantity: 1 }]
            : [
                {
                  price_data: {
                    currency: 'usd',
                    unit_amount: isPro ? 1200 : 900,
                    ...(isPro ? { recurring: { interval: 'month' } } : {}),
                    product_data: {
                      name: isPro
                        ? 'English Arena Pro (Monthly)'
                        : 'English Arena 30-Day Exam Pass',
                      description:
                        'Unlimited Gemini AI IELTS evaluations across Writing Task 1, Task 2, Speaking, Reading, and Listening.',
                    },
                  },
                  quantity: 1,
                },
              ];

        const session = await stripe.checkout.sessions.create({
          mode: isPro ? 'subscription' : 'payment',
          line_items: lineItems,
          customer_email: email || undefined,
          client_reference_id: uid,
          metadata: { uid, plan },
          success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}#pricing`,
          cancel_url: `${origin}/?checkout=cancelled#pricing`,
        });

        if (!session.url) {
          res.status(502).json({ error: 'Unable to open Stripe checkout.' });
          return;
        }

        res.json({ url: session.url });
      } catch (err: unknown) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Could not create Stripe checkout session.',
        });
      }
    }
  );

  app.get(
    '/api/stripe/verify-session',
    checkoutLimiter,
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({ error: 'Stripe is not configured on this server.' });
        return;
      }

      const sessionId = req.query.session_id;
      if (
        typeof sessionId !== 'string' ||
        !/^cs_(test|live)_[a-zA-Z0-9]+$/.test(sessionId)
      ) {
        res.status(400).json({ error: 'Invalid checkout session ID.' });
        return;
      }

      const uid = req.authUser!.uid;

      try {
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.metadata?.uid !== uid && session.client_reference_id !== uid) {
          res.status(403).json({ error: 'Checkout session belongs to a different account.' });
          return;
        }

        if (session.payment_status !== 'paid') {
          res.status(402).json({ error: 'Payment has not completed yet.' });
          return;
        }

        const plan: Exclude<PlanTier, 'free'> =
          session.metadata?.plan === 'pro' ? 'pro' : 'pass30';
        const days = plan === 'pro' ? 32 : 30;
        const entitlement: EntitlementPayload = {
          uid,
          plan,
          expiresAt: Date.now() + days * 24 * 60 * 60 * 1000,
        };

        memoryEntitlements.set(uid, entitlement);
        const token = signPayload(entitlement);
        setPartitionedCookie(res, 'ea_pass', token, days * 24 * 60 * 60 * 1000);

        res.json({
          verified: true,
          plan,
          expiresAt: entitlement.expiresAt,
          entitlementToken: token,
        });
      } catch (err: unknown) {
        res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Unable to verify checkout session.',
        });
      }
    }
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`English Arena listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
