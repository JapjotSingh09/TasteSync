import type { MatchResult, SessionState } from '../types';

const STORAGE_KEY = 'tastesync.session.v1';

export const initialSession: SessionState = {
  personA: '',
  personB: '',
  ratingsA: {},
  ratingsB: {},
  currentUser: 'A',
  currentIndex: 0,
  screen: 'landing',
  activeNav: 'dashboard',
  completedA: false,
  completedB: false,
  results: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Restores a saved session, discarding anything malformed or outdated. */
export function loadSession(): SessionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialSession;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return initialSession;

    const ratingsA = isRecord(parsed.ratingsA) ? (parsed.ratingsA as SessionState['ratingsA']) : {};
    const ratingsB = isRecord(parsed.ratingsB) ? (parsed.ratingsB as SessionState['ratingsB']) : {};
    const results =
      isRecord(parsed.results) && typeof parsed.results.overall === 'number'
        ? (parsed.results as unknown as MatchResult)
        : null;

    return {
      personA: typeof parsed.personA === 'string' ? parsed.personA : '',
      personB: typeof parsed.personB === 'string' ? parsed.personB : '',
      ratingsA,
      ratingsB,
      currentUser: parsed.currentUser === 'B' ? 'B' : 'A',
      currentIndex: typeof parsed.currentIndex === 'number' ? parsed.currentIndex : 0,
      screen: typeof parsed.screen === 'string'
        ? (parsed.screen as SessionState['screen'])
        : 'landing',
      activeNav: typeof parsed.activeNav === 'string'
        ? (parsed.activeNav as SessionState['activeNav'])
        : 'dashboard',
      completedA: parsed.completedA === true,
      completedB: parsed.completedB === true,
      results,
    };
  } catch {
    return initialSession;
  }
}

export function saveSession(session: SessionState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Storage may be unavailable (private mode / quota). The app still works in memory.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}
