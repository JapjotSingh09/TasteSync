import type { CloudDraft } from '../types';

const CLOUD_KEY = 'tastesync.cloud.v1';

/** Only safe UI state / own-answer recovery is cached. The local demo key is untouched. */
export function loadCloudDraft(): CloudDraft | null {
  try {
    const raw = window.localStorage.getItem(CLOUD_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
    const value = parsed as Record<string, unknown>;
    if (
      typeof value.sessionId !== 'string' ||
      typeof value.invitationCode !== 'string' ||
      (value.participantSlot !== 'A' && value.participantSlot !== 'B') ||
      typeof value.personA !== 'string' ||
      typeof value.personB !== 'string' ||
      typeof value.ownRatings !== 'object' ||
      value.ownRatings === null
    ) return null;
    return {
      sessionId: value.sessionId,
      invitationCode: value.invitationCode,
      participantSlot: value.participantSlot,
      personA: value.personA,
      personB: value.personB,
      currentIndex: typeof value.currentIndex === 'number' ? value.currentIndex : 0,
      ownRatings: value.ownRatings as CloudDraft['ownRatings'],
    };
  } catch {
    return null;
  }
}

export function saveCloudDraft(draft: CloudDraft): void {
  try {
    window.localStorage.setItem(CLOUD_KEY, JSON.stringify(draft));
  } catch {
    // Storage unavailable — the server is still authoritative.
  }
}

export function clearCloudDraft(): void {
  try {
    window.localStorage.removeItem(CLOUD_KEY);
  } catch {
    // Ignore storage failures.
  }
}
