export type TestType = 'reading' | 'writing' | 'listening' | 'speaking';

export interface TestResult {
  _id?: string;
  email: string;
  testType: TestType;
  bandScore: number;
  date: string; // ISO string
}

const BASE = process.env.NEXT_PUBLIC_BACKEND_URL;

/**
 * Persist a completed test result. Non-fatal by design: a failed save must not
 * block the user's results screen, so we swallow the error and return false so
 * callers can optionally surface it.
 */
export async function saveTestResult(result: Omit<TestResult, '_id'>): Promise<boolean> {
  try {
    const res = await fetch(`${BASE}/test-history`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result),
    });
    return res.ok;
  } catch (err) {
    console.error('Failed to save test result', err);
    return false;
  }
}

/** All results for a single user, oldest first. */
export async function getTestHistory(email: string): Promise<TestResult[]> {
  const res = await fetch(`${BASE}/test-history/${encodeURIComponent(email)}`);
  if (!res.ok) throw new Error('Failed to fetch test history');
  const data: TestResult[] = await res.json();
  return [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/** Every result across all users (admin view). */
export async function getAllTestHistory(): Promise<TestResult[]> {
  const res = await fetch(`${BASE}/admin/test-history`);
  if (!res.ok) throw new Error('Failed to fetch test history');
  return res.json();
}
