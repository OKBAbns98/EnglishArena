import type { SkillKey } from '../data/arenaData';

export function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`ia:${key}`);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function saveStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`ia:${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function countWords(text: string): number {
  const matches = text.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

export function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function roundIeltsBand(scores: Record<SkillKey, number>): number {
  const avg = (scores.L + scores.R + scores.W + scores.S) / 4;
  return Math.round(avg * 2) / 2;
}

export function getBandDescriptor(band: number): string {
  if (band >= 9) return 'Expert user';
  if (band >= 8) return 'Very good user';
  if (band >= 7) return 'Good user';
  if (band >= 6) return 'Competent user';
  if (band >= 5) return 'Modest user';
  if (band >= 4) return 'Limited user';
  return 'Below limited user';
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface AiEvalQuotaUpdate {
  plan?: 'free' | 'pass30' | 'pro';
  used?: number;
  limit?: number | null;
  remaining?: number | null;
}

export interface AiEvalResponse {
  feedback: string;
  quota?: AiEvalQuotaUpdate;
}

export class AiQuotaError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export async function requestAiEvaluation(
  mode: string,
  promptText: string,
  authToken: string | null,
  entitlementToken?: string | null
): Promise<AiEvalResponse> {
  if (!authToken) {
    throw new AiQuotaError(
      'Sign in with Google first to run AI Examiner feedback.',
      'AUTH_REQUIRED'
    );
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${authToken}`,
  };
  if (entitlementToken) {
    headers['X-Entitlement-Token'] = entitlementToken;
  }

  const res = await fetch('/api/evaluate', {
    method: 'POST',
    headers,
    body: JSON.stringify({ mode, promptText }),
  });

  const data = (await res.json()) as {
    feedback?: string;
    error?: string;
    code?: string;
    quota?: AiEvalQuotaUpdate;
  };
  if (!res.ok) {
    throw new AiQuotaError(
      data.error || 'Could not evaluate right now. Please try again.',
      data.code
    );
  }
  return {
    feedback: data.feedback ?? '',
    quota: data.quota,
  };
}
