import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { CloudSessionState, RatingMap } from '../types';

export interface CreateSessionResult {
  sessionId: string;
  invitationCode: string;
  personAName: string;
  personBName: string;
}

/** Authoritative payload returned by `get_comparison_results` (only when both submitted). */
export interface CloudResultsPayload {
  overall: number;
  categories: unknown;
  details: unknown;
  ratings: { A: RatingMap; B: RatingMap };
  exactMatchCount: number;
  averageDifference: number;
  calculatedAt: string;
}

export interface ComparisonService {
  createSession(personAName: string, personBName: string): Promise<CreateSessionResult>;
  joinSession(invitationCode: string, displayName: string): Promise<CloudSessionState>;
  getSessionState(sessionId: string): Promise<CloudSessionState>;
  getResults(sessionId: string): Promise<CloudResultsPayload | null>;
  deleteSession(sessionId: string): Promise<void>;
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new Error(`Malformed Supabase response: ${field}`);
  return value;
}

function flag(value: unknown): boolean {
  return value === true;
}

export function mapSessionState(value: unknown): CloudSessionState {
  const raw = record(value);
  if (!raw) throw new Error('Malformed Supabase session response.');
  const slot = text(raw.mySlot, 'mySlot');
  if (slot !== 'A' && slot !== 'B') throw new Error('Malformed participant slot.');
  const status = text(raw.status, 'status');
  if (status !== 'waiting' && status !== 'in_progress' && status !== 'completed') {
    throw new Error('Malformed comparison status.');
  }
  const index = Number(raw.myCurrentIndex);
  return {
    id: text(raw.id, 'id'),
    invitationCode: text(raw.invitationCode, 'invitationCode'),
    status,
    personAName: text(raw.personAName, 'personAName'),
    personBName: text(raw.personBName, 'personBName'),
    mySlot: slot,
    mySubmitted: flag(raw.mySubmitted),
    otherSubmitted: flag(raw.otherSubmitted),
    myCurrentIndex: Number.isInteger(index) && index >= 0 && index < 20 ? index : 0,
  };
}

export function createComparisonService(client: SupabaseClient): ComparisonService {
  const call = async (fn: string, args: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw new Error(error.message || `${fn} failed`);
    return data;
  };

  return {
    async createSession(personAName, personBName) {
      const raw = record(await call('create_comparison_session', {
        p_person_a_name: personAName,
        p_person_b_name: personBName,
      }));
      if (!raw) throw new Error('Malformed Supabase create-session response.');
      return {
        sessionId: text(raw.sessionId, 'sessionId'),
        invitationCode: text(raw.invitationCode, 'invitationCode'),
        personAName: text(raw.personAName, 'personAName'),
        personBName: text(raw.personBName, 'personBName'),
      };
    },

    async joinSession(invitationCode, displayName) {
      return mapSessionState(await call('join_comparison_session', {
        p_invitation_code: invitationCode,
        p_display_name: displayName,
      }));
    },

    async getSessionState(sessionId) {
      return mapSessionState(await call('get_comparison_session_state', { p_session_id: sessionId }));
    },

    async getResults(sessionId) {
      const raw = await call('get_comparison_results', { p_session_id: sessionId });
      if (raw === null) return null;
      const payload = record(raw);
      if (!payload) throw new Error('Malformed Supabase results response.');
      const ratings = record(payload.ratings);
      if (!ratings) throw new Error('Malformed Supabase results ratings.');
      return payload as unknown as CloudResultsPayload;
    },

    async deleteSession(sessionId) {
      await call('delete_comparison_session', { p_session_id: sessionId });
    },
  };
}

export const comparisonService: ComparisonService | null = supabase
  ? createComparisonService(supabase)
  : null;
