import type { SupabaseClient } from '@supabase/supabase-js';
import { QUESTION_IDS } from '../data/questions';
import { supabase } from '../lib/supabase';
import { validateRatings } from '../utils/calculateMatch';
import type { RatingMap } from '../types';

export interface SubmitResult {
  bothSubmitted: boolean;
  status: string;
}

export interface RatingService {
  /** Writes one answer immediately (incremental persistence). */
  saveRating(sessionId: string, questionId: string, rating: number): Promise<void>;
  saveProgress(sessionId: string, currentIndex: number): Promise<void>;
  getMyRatings(sessionId: string): Promise<RatingMap>;
  /** Client-side guard only; the database re-validates everything. */
  submitRatings(sessionId: string, ratings: RatingMap): Promise<SubmitResult>;
}

export function ratingServiceValidationError(questionId: string, rating: number): string | null {
  if (!QUESTION_IDS.includes(questionId)) return `Unknown question: ${questionId}`;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return 'Rating must be 1–5';
  return null;
}

export function createRatingService(client: SupabaseClient): RatingService {
  const call = async (fn: string, args: Record<string, unknown>): Promise<unknown> => {
    const { data, error } = await client.rpc(fn, args);
    if (error) throw new Error(error.message || `${fn} failed`);
    return data;
  };

  return {
    async saveRating(sessionId, questionId, rating) {
      const invalid = ratingServiceValidationError(questionId, rating);
      if (invalid) throw new Error(invalid);
      await call('save_rating', {
        p_session_id: sessionId,
        p_question_id: questionId,
        p_rating: rating,
      });
    },

    async saveProgress(sessionId, currentIndex) {
      if (!Number.isInteger(currentIndex) || currentIndex < 0 || currentIndex >= QUESTION_IDS.length) {
        throw new Error('Question index is out of range');
      }
      await call('save_progress', {
        p_session_id: sessionId,
        p_current_index: currentIndex,
      });
    },

    async getMyRatings(sessionId) {
      const data = await call('get_my_ratings', { p_session_id: sessionId });
      if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        throw new Error('Malformed Supabase ratings response.');
      }
      const result: RatingMap = {};
      for (const [questionId, value] of Object.entries(data)) {
        if (!QUESTION_IDS.includes(questionId) || !Number.isInteger(value) || (value as number) < 1 || (value as number) > 5) {
          throw new Error('Malformed Supabase ratings response.');
        }
        result[questionId] = value as number;
      }
      return result;
    },

    async submitRatings(sessionId, ratings) {
      if (!validateRatings(ratings)) {
        throw new Error('All 20 valid ratings are required before submission.');
      }
      const raw = await call('submit_ratings', {
        p_session_id: sessionId,
        p_ratings: ratings,
      });
      if (typeof raw !== 'object' || raw === null) throw new Error('Malformed submission response.');
      const result = raw as { bothSubmitted?: unknown; status?: unknown };
      return {
        bothSubmitted: result.bothSubmitted === true,
        status: typeof result.status === 'string' ? result.status : 'in_progress',
      };
    },
  };
}

export const ratingService: RatingService | null = supabase ? createRatingService(supabase) : null;
