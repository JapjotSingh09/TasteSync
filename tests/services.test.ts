import { strict as assert } from 'node:assert';
import type { SupabaseClient } from '@supabase/supabase-js';
import { QUESTION_IDS } from '../src/data/questions';
import { createAuthService } from '../src/services/authService';
import { createComparisonService, mapSessionState } from '../src/services/comparisonService';
import { createRatingService } from '../src/services/ratingService';
import type { RatingMap } from '../src/types';

interface RpcCall { fn: string; args: Record<string, unknown> }

interface FakeOptions {
  rpcResult?: unknown;
  rpcError?: string;
  user?: { id: string } | null;
  getUserError?: string;
  signedInUser?: { id: string } | null;
  signInError?: string;
}

function fakeClient(options: FakeOptions = {}) {
  const calls: RpcCall[] = [];
  const signInCalls: unknown[] = [];
  const client = {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args });
      return {
        data: options.rpcError ? null : ('rpcResult' in options ? options.rpcResult : { ok: true }),
        error: options.rpcError ? { message: options.rpcError } : null,
      };
    },
    auth: {
      getUser: async () => ({
        data: { user: options.user === undefined ? { id: 'user-1' } : options.user },
        error: options.getUserError ? { message: options.getUserError } : null,
      }),
      signInAnonymously: async () => {
        signInCalls.push(true);
        return {
          data: { user: options.signedInUser ?? { id: 'anon-1' } },
          error: options.signInError ? { message: options.signInError } : null,
        };
      },
    },
  };
  return { client: client as unknown as SupabaseClient, calls, signInCalls };
}

const fullRatings: RatingMap = Object.fromEntries(QUESTION_IDS.map((id, i) => [id, (i % 5) + 1]));

let passed = 0;
const test = (name: string, fn: () => void | Promise<void>) => {
  Promise.resolve(fn()).then(() => {
    passed++;
    console.log(`  PASS  ${name}`);
  });
};

console.log('\nTasteSync Supabase service verification\n');

// Auth -----------------------------------------------------------------------
test('reuses an existing authenticated (including anonymous) user', async () => {
  const { client, signInCalls } = fakeClient({ user: { id: 'existing-user' } });
  assert.equal(await createAuthService(client).ensureAnonymousUser(), 'existing-user');
  assert.equal(signInCalls.length, 0);
});

test('signs in anonymously when no session exists', async () => {
  const { client, signInCalls } = fakeClient({ user: null, signedInUser: { id: 'anon-1' } });
  assert.equal(await createAuthService(client).ensureAnonymousUser(), 'anon-1');
  assert.equal(signInCalls.length, 1);
});

test('surfaces anonymous sign-in failures', async () => {
  const { client } = fakeClient({ user: null, signInError: 'signup disabled' });
  await assert.rejects(() => createAuthService(client).ensureAnonymousUser(), /signup disabled/);
});

// Comparison ------------------------------------------------------------------
test('createSession sends only names, never participant IDs or flags', async () => {
  const result = {
    sessionId: 'session-1', invitationCode: 'AB12CD34',
    personAName: 'Alex', personBName: 'Sam',
  };
  const { client, calls } = fakeClient({ rpcResult: result });
  const created = await createComparisonService(client).createSession('Alex', 'Sam');
  assert.deepEqual(created, result);
  assert.equal(calls[0].fn, 'create_comparison_session');
  assert.deepEqual(Object.keys(calls[0].args).sort(), ['p_person_a_name', 'p_person_b_name']);
});

const statePayload = {
  id: 'session-1', invitationCode: 'AB12CD34', status: 'in_progress',
  personAName: 'Alex', personBName: 'Sam', mySlot: 'B',
  mySubmitted: false, otherSubmitted: true, myCurrentIndex: 7,
};

test('joinSession maps secure server state without ratings', async () => {
  const { client, calls } = fakeClient({ rpcResult: statePayload });
  const state = await createComparisonService(client).joinSession('ab12cd34', 'Sam');
  assert.equal(state.mySlot, 'B');
  assert.equal(state.myCurrentIndex, 7);
  assert.equal(state.otherSubmitted, true);
  assert.equal(calls[0].fn, 'join_comparison_session');
  assert.deepEqual(calls[0].args, { p_invitation_code: 'ab12cd34', p_display_name: 'Sam' });
  assert.ok(!JSON.stringify(state).includes('rating'));
});

test('malformed session state is rejected instead of rendered', () => {
  assert.throws(() => mapSessionState({ ...statePayload, mySlot: 'C' }), /Malformed participant slot/);
  assert.throws(() => mapSessionState({ ...statePayload, status: 'hacked' }), /Malformed comparison status/);
});

test('getResults returns null until the server unlocks results', async () => {
  const locked = fakeClient({ rpcResult: null });
  assert.equal(await createComparisonService(locked.client).getResults('session-1'), null);
  assert.equal(locked.calls[0].fn, 'get_comparison_results');

  const payload = {
    overall: 60, categories: [], details: {}, ratings: { A: fullRatings, B: fullRatings },
    exactMatchCount: 20, averageDifference: 0, calculatedAt: '2026-01-01T00:00:00Z',
  };
  const unlocked = fakeClient({ rpcResult: payload });
  const result = await createComparisonService(unlocked.client).getResults('session-1');
  assert.equal(result?.overall, 60);
});

test('database errors are surfaced with their message', async () => {
  const { client } = fakeClient({ rpcError: 'Invalid invitation code' });
  await assert.rejects(() => createComparisonService(client).deleteSession('session-1'), /Invalid invitation code/);
});

// Ratings ---------------------------------------------------------------------
test('saveRating validates locally before any RPC and forwards only own answers', async () => {
  const { client, calls } = fakeClient();
  const service = createRatingService(client);
  await assert.rejects(() => service.saveRating('session-1', 'not-a-question', 3), /Unknown question/);
  await assert.rejects(() => service.saveRating('session-1', 'food-pizza', 9), /Rating must be/);
  assert.equal(calls.length, 0);
  await service.saveRating('session-1', 'food-pizza', 5);
  assert.deepEqual(calls[0], {
    fn: 'save_rating',
    args: { p_session_id: 'session-1', p_question_id: 'food-pizza', p_rating: 5 },
  });
});

test('saveProgress only accepts a valid question index', async () => {
  const { client, calls } = fakeClient();
  const service = createRatingService(client);
  await assert.rejects(() => service.saveProgress('session-1', 20), /out of range/);
  assert.equal(calls.length, 0);
  await service.saveProgress('session-1', 19);
  assert.equal(calls[0].args.p_current_index, 19);
});

test('getMyRatings rejects malformed server payloads', async () => {
  const valid = fakeClient({ rpcResult: { 'food-pizza': 5, 'movies-horror': 1 } });
  assert.deepEqual(await createRatingService(valid.client).getMyRatings('session-1'), {
    'food-pizza': 5, 'movies-horror': 1,
  });
  const invalid = fakeClient({ rpcResult: { 'food-pizza': 9 } });
  await assert.rejects(() => createRatingService(invalid.client).getMyRatings('session-1'), /Malformed/);
});

test('submitRatings requires all 20 answers and never sends completion flags', async () => {
  const { client, calls } = fakeClient({ rpcResult: { bothSubmitted: false, status: 'in_progress' } });
  const service = createRatingService(client);
  await assert.rejects(() => service.submitRatings('session-1', { 'food-pizza': 5 }), /All 20 valid ratings/);
  assert.equal(calls.length, 0);
  const submitted = await service.submitRatings('session-1', fullRatings);
  assert.deepEqual(submitted, { bothSubmitted: false, status: 'in_progress' });
  assert.deepEqual(Object.keys(calls[0].args).sort(), ['p_ratings', 'p_session_id']);
  assert.ok(!JSON.stringify(calls[0].args).includes('submitted'));
  assert.ok(!JSON.stringify(calls[0].args).includes('service_role'));
});

// Give the async test callbacks a chance to finish before exiting.
setTimeout(() => {
  assert.equal(passed, 12, `Expected 12 service checks, got ${passed}`);
  console.log(`\n${passed} service checks passed.\n`);
}, 100);
