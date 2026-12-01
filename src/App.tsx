import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import { BackgroundGlow } from './components/BackgroundGlow';
import { ClickEffects } from './components/ClickEffects';
import { Logo } from './components/Logo';
import { Notice } from './components/Notice';
import { QUESTIONS } from './data/questions';
import { isCloudMode } from './lib/supabase';
import { authService } from './services/authService';
import {
  comparisonService,
  type CloudResultsPayload,
} from './services/comparisonService';
import { ratingService } from './services/ratingService';
import { DashboardPage } from './pages/DashboardPage';
import { DecidePage } from './pages/DecidePage';
import { LandingPage } from './pages/LandingPage';
import { RatingPage } from './pages/RatingPage';
import { ReportPage } from './pages/ReportPage';
import { SettingsPage } from './pages/SettingsPage';
import { SetupPage } from './pages/SetupPage';
import { TransitionPage } from './pages/TransitionPage';
import { InvitePage } from './pages/InvitePage';
import { CloudWaitingPage } from './pages/CloudWaitingPage';
import { calculateMatch, validateRatings } from './utils/calculateMatch';
import { clearCloudDraft, loadCloudDraft, saveCloudDraft } from './utils/cloudStorage';
import { clearSession, initialSession, loadSession, saveSession } from './utils/storage';
import { useInteractive3D } from './utils/useInteractive3D';
import type {
  CloudSessionState,
  DecisionCategoryId,
  MatchResult,
  NavKey,
  PersistenceMode,
  PersonKey,
  SessionState,
} from './types';

interface CloudUiState {
  sessionId: string | null;
  invitationCode: string;
  slot: PersonKey | null;
  state: CloudSessionState | null;
  loading: boolean;
  error: string;
}

const emptyCloud: CloudUiState = {
  sessionId: null,
  invitationCode: '',
  slot: null,
  state: null,
  loading: false,
  error: '',
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

/** Rebuilds the full dashboard model with the unchanged PS06 algorithm, then
 *  verifies it against the authoritative scores calculated in the database. */
function reconstructResults(payload: CloudResultsPayload): MatchResult {
  const result = calculateMatch(payload.ratings.A, payload.ratings.B);
  if (result.overall !== payload.overall) {
    throw new Error('The server score and the local algorithm disagree. Please refresh.');
  }
  const serverCategories = payload.categories as { category: string; score: number }[] | null;
  if (Array.isArray(serverCategories)) {
    for (const server of serverCategories) {
      const local = result.categories.find((category) => category.category === server.category);
      if (!local || local.score !== server.score) {
        throw new Error('A category score did not match the server. Please refresh.');
      }
    }
  }
  return result;
}

function cloudScreenFor(state: CloudSessionState): SessionState['screen'] {
  if (state.status === 'completed') return 'dashboard';
  if (state.mySlot === 'A') {
    if (state.status === 'waiting') return 'invite';
    return state.mySubmitted ? 'waiting' : 'rating';
  }
  if (state.otherSubmitted) return state.mySubmitted ? 'waiting' : 'rating';
  return 'waiting';
}

export default function App() {
  useInteractive3D();
  const [useLocalView, setUseLocalView] = useState(false);
  const mode: PersistenceMode = isCloudMode && !useLocalView ? 'cloud' : 'local';
  const modeLabel = mode === 'cloud' ? 'Cloud mode · Supabase' : 'Local demo';

  const [session, setSession] = useState<SessionState>(() => {
    if (isCloudMode) return { ...initialSession };
    const restored = loadSession();
    if (restored.screen === 'calculating' && restored.completedB) {
      try {
        return { ...restored, results: calculateMatch(restored.ratingsA, restored.ratingsB), screen: 'dashboard' };
      } catch {
        return { ...restored, screen: 'landing' };
      }
    }
    return restored;
  });

  const [cloud, setCloud] = useState<CloudUiState>(() => {
    const draft = loadCloudDraft();
    return draft
      ? {
          sessionId: draft.sessionId,
          invitationCode: draft.invitationCode,
          slot: draft.participantSlot,
          state: null,
          loading: true,
          error: '',
        }
      : { ...emptyCloud };
  });
  const [booting, setBooting] = useState(isCloudMode && Boolean(loadCloudDraft()));
  const [inviteMode, setInviteMode] = useState<'host' | 'join'>('host');
  const [decideCategory, setDecideCategory] = useState<DecisionCategoryId | null>(null);

  // Local mode keeps the original LocalStorage behaviour. Cloud mode never
  // touches the local demo key, so existing demo data is never discarded.
  useEffect(() => {
    if (mode === 'local') saveSession(session);
  }, [session, mode]);

  const patch = (changes: Partial<SessionState>) => setSession((current) => ({ ...current, ...changes }));

  const withCloud = async (action: () => Promise<void>) => {
    setCloud((current) => ({ ...current, loading: true, error: '' }));
    try {
      await action();
    } catch (error) {
      setCloud((current) => ({ ...current, error: errorMessage(error) }));
    } finally {
      setCloud((current) => ({ ...current, loading: false }));
    }
  };

  const persistDraft = (nextSession: SessionState) => {
    if (mode !== 'cloud' || !cloud.sessionId || !cloud.slot) return;
    saveCloudDraft({
      sessionId: cloud.sessionId,
      invitationCode: cloud.invitationCode,
      participantSlot: cloud.slot,
      personA: nextSession.personA,
      personB: nextSession.personB,
      currentIndex: nextSession.currentIndex,
      ownRatings: cloud.slot === 'A' ? nextSession.ratingsA : nextSession.ratingsB,
    });
  };

  const applyCloudState = async (state: CloudSessionState) => {
    if (!ratingService) return;
    const mine = await ratingService.getMyRatings(state.id);
    setSession((current) => ({
      ...current,
      personA: state.personAName,
      personB: state.personBName,
      currentUser: state.mySlot,
      ratingsA: state.mySlot === 'A' ? mine : {},
      ratingsB: state.mySlot === 'B' ? mine : {},
      currentIndex: state.myCurrentIndex,
      completedA: state.mySlot === 'A' ? state.mySubmitted : state.otherSubmitted,
      completedB: state.mySlot === 'B' ? state.mySubmitted : state.otherSubmitted,
      screen: cloudScreenFor(state),
    }));
    saveCloudDraft({
      sessionId: state.id,
      invitationCode: state.invitationCode,
      participantSlot: state.mySlot,
      personA: state.personAName,
      personB: state.personBName,
      currentIndex: state.myCurrentIndex,
      ownRatings: mine,
    });
    setCloud((current) => ({
      ...current,
      sessionId: state.id,
      invitationCode: state.invitationCode,
      slot: state.mySlot,
      state,
    }));
  };

  // Restore an in-progress cloud session on refresh.
  useEffect(() => {
    if (mode !== 'cloud') return;
    const draft = loadCloudDraft();
    if (!draft) {
      setBooting(false);
      return;
    }
    let cancelled = false;
    const boot = async () => {
      try {
        if (!authService || !comparisonService || !ratingService) {
          throw new Error('Supabase services are unavailable.');
        }
        await authService.ensureAnonymousUser();
        const state = await comparisonService.getSessionState(draft.sessionId);
        if (cancelled) return;
        const results = await comparisonService.getResults(draft.sessionId);
        if (cancelled) return;
        if (results) {
          setSession((current) => ({
            ...current,
            personA: state.personAName,
            personB: state.personBName,
            results: reconstructResults(results),
            completedA: true,
            completedB: true,
            screen: 'dashboard',
          }));
        } else {
          await applyCloudState(state);
        }
        setCloud((current) => ({ ...current, error: '' }));
      } catch (error) {
        if (!cancelled) setCloud((current) => ({ ...current, error: errorMessage(error) }));
      } finally {
        if (!cancelled) setBooting(false);
      }
    };
    void boot();
    return () => {
      cancelled = true;
    };
    // mode changes only when the user deliberately switches storage modes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Light polling keeps both devices in sync and unlocks results once both submit.
  useEffect(() => {
    if (mode !== 'cloud' || !cloud.sessionId || !comparisonService) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const state = await comparisonService!.getSessionState(cloud.sessionId!);
        if (cancelled) return;
        setCloud((current) => ({ ...current, state, error: '' }));

        const results = await comparisonService!.getResults(cloud.sessionId!);
        if (cancelled) return;
        if (results) {
          const match = reconstructResults(results);
          setSession((current) => current.results
            ? current
            : {
                ...current,
                results: match,
                completedA: true,
                completedB: true,
                screen: ['dashboard', 'report', 'settings'].includes(current.screen)
                  ? current.screen
                  : 'dashboard',
              });
          return;
        }

        setSession((current) => {
          if (current.results) return current;
          if (current.screen === 'invite' && state.status !== 'waiting' && state.mySlot === 'A') {
            return { ...current, screen: 'rating' };
          }
          if (current.screen === 'waiting' && state.mySlot === 'B' && state.otherSubmitted && !state.mySubmitted) {
            return { ...current, screen: 'rating' };
          }
          if (current.screen === 'waiting' && state.mySlot === 'A' && state.mySubmitted && state.otherSubmitted) {
            return { ...current, screen: 'calculating' };
          }
          return current;
        });
      } catch (error) {
        if (!cancelled) setCloud((current) => ({ ...current, error: errorMessage(error) }));
      }
    };
    const timer = window.setInterval(poll, 2500);
    void poll();
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [mode, cloud.sessionId, session.screen]);

  const handleStart = () => {
    setInviteMode('host');
    patch({ screen: 'setup' });
  };
  const handleStartDecision = (category?: DecisionCategoryId) => {
    setDecideCategory(category ?? null);
    patch({ screen: 'decide' });
  };
  const handleJoinEntry = () => {
    setInviteMode('join');
    patch({ screen: 'invite' });
  };
  const handleBackToLanding = () => patch({ screen: 'landing' });

  const handleSetup = (personA: string, personB: string) => {
    if (mode === 'local') {
      setSession({ ...initialSession, personA, personB, currentUser: 'A', screen: 'rating' });
      return;
    }
    void withCloud(async () => {
      if (!authService || !comparisonService) throw new Error('Supabase services are unavailable.');
      await authService.ensureAnonymousUser();
      const created = await comparisonService.createSession(personA, personB);
      setCloud({
        sessionId: created.sessionId,
        invitationCode: created.invitationCode,
        slot: 'A',
        state: null,
        loading: false,
        error: '',
      });
      setSession({
        ...initialSession,
        personA: created.personAName,
        personB: created.personBName,
        currentUser: 'A',
        screen: 'invite',
      });
      saveCloudDraft({
        sessionId: created.sessionId,
        invitationCode: created.invitationCode,
        participantSlot: 'A',
        personA: created.personAName,
        personB: created.personBName,
        currentIndex: 0,
        ownRatings: {},
      });
    });
  };

  const handleJoin = (code: string, name: string) => {
    void withCloud(async () => {
      if (!authService || !comparisonService || !ratingService) {
        throw new Error('Supabase services are unavailable.');
      }
      await authService.ensureAnonymousUser();
      const state = await comparisonService.joinSession(code, name);
      await applyCloudState(state);
    });
  };

  const currentName = session.currentUser === 'A' ? session.personA : session.personB;
  const currentRatings = session.currentUser === 'A' ? session.ratingsA : session.ratingsB;

  const handleRatingChange = (value: number) => {
    const itemId = QUESTIONS[session.currentIndex].id;
    setSession((current) => {
      const key = current.currentUser === 'A' ? 'ratingsA' : 'ratingsB';
      return { ...current, [key]: { ...current[key], [itemId]: value } };
    });

    if (mode === 'cloud' && cloud.sessionId && ratingService) {
      const nextRatings = session.currentUser === 'A'
        ? { ...session.ratingsA, [itemId]: value }
        : { ...session.ratingsB, [itemId]: value };
      persistDraft({ ...session, ratingsA: session.currentUser === 'A' ? nextRatings : session.ratingsA, ratingsB: session.currentUser === 'B' ? nextRatings : session.ratingsB });
      void ratingService.saveRating(cloud.sessionId, itemId, value)
        .catch((error) => setCloud((current) => ({ ...current, error: errorMessage(error) })));
    }
  };

  const advanceIndex = (index: number) => {
    patch({ currentIndex: index });
    if (mode === 'cloud' && cloud.sessionId && ratingService) {
      void ratingService.saveProgress(cloud.sessionId, index)
        .catch((error) => setCloud((current) => ({ ...current, error: errorMessage(error) })));
    }
  };

  const handleNext = () => {
    const itemId = QUESTIONS[session.currentIndex].id;
    if (currentRatings[itemId] === undefined) return;

    if (session.currentIndex < QUESTIONS.length - 1) {
      advanceIndex(session.currentIndex + 1);
      return;
    }

    if (mode === 'cloud') {
      void withCloud(async () => {
        if (!cloud.sessionId || !ratingService) throw new Error('Supabase services are unavailable.');
        const submitted = await ratingService.submitRatings(cloud.sessionId, currentRatings);
        setSession((current) => submitted.bothSubmitted
          ? { ...current, completedB: true, screen: 'calculating' }
          : {
              ...current,
              completedA: current.currentUser === 'A' ? true : current.completedA,
              completedB: current.currentUser === 'B' ? true : current.completedB,
              screen: 'waiting',
            });
      });
      return;
    }

    if (session.currentUser === 'A') {
      if (!validateRatings(session.ratingsA)) return;
      patch({ completedA: true, currentUser: 'B', currentIndex: 0, screen: 'transition' });
      return;
    }

    if (!validateRatings(session.ratingsB)) return;
    patch({ completedB: true, screen: 'calculating' });
    window.setTimeout(() => {
      setSession((current) => {
        try {
          return {
            ...current,
            results: calculateMatch(current.ratingsA, current.ratingsB),
            screen: 'dashboard',
          };
        } catch {
          return { ...current, screen: 'landing' };
        }
      });
    }, 850);
  };

  const handlePrevious = () => {
    if (session.currentIndex > 0) advanceIndex(session.currentIndex - 1);
  };

  const handleCategoryJump = (index: number) => {
    if (index >= 0 && index < QUESTIONS.length) advanceIndex(index);
  };

  const handleReady = () => patch({ screen: 'rating' });

  const handleReset = () => {
    const confirmed = window.confirm(
      'Reset this comparison? Names, ratings and results for the active session will be permanently deleted.',
    );
    if (!confirmed) return;

    if (mode === 'cloud') {
      void withCloud(async () => {
        if (cloud.sessionId && comparisonService) await comparisonService.deleteSession(cloud.sessionId);
        clearCloudDraft();
        setCloud({ ...emptyCloud });
        setSession({ ...initialSession });
      });
      return;
    }
    clearSession();
    setSession(initialSession);
  };

  const handleUseLocal = () => {
    const restored = loadSession();
    setUseLocalView(true);
    setBooting(false);
    setSession(restored.results ? { ...restored, screen: 'dashboard' } : { ...restored, screen: 'landing' });
  };

  const handleUseCloud = () => {
    setUseLocalView(false);
    const draft = loadCloudDraft();
    if (draft) setBooting(true);
    setSession({ ...initialSession });
  };

  const handleNavigate = (nav: NavKey) => {
    patch({
      activeNav: nav,
      screen: nav === 'settings' ? 'settings' : nav === 'history' || nav === 'report' ? 'report' : 'dashboard',
    });
  };

  if (mode === 'cloud' && booting) {
    return (
      <div className="calculating">
        <BackgroundGlow />
        <Logo />
        <LoaderCircle className="calculating__spinner" size={44} />
        <h1>Restoring your secure session…</h1>
        <p>Loading your private rating session from Supabase.</p>
      </div>
    );
  }

  let page: ReactNode;
  switch (session.screen) {
    case 'landing':
      page = (
        <LandingPage
          onStart={handleStart}
          onStartDecision={handleStartDecision}
          onJoin={mode === 'cloud' ? handleJoinEntry : undefined}
        />
      );
      break;
    case 'decide':
      page = (
        <DecidePage
          key={decideCategory ?? 'all'}
          initialCategory={decideCategory}
          onBackHome={handleBackToLanding}
        />
      );
      break;
    case 'setup':
      page = (
        <SetupPage
          onBack={handleBackToLanding}
          onSubmit={handleSetup}
          mode={mode}
          onJoin={mode === 'cloud' ? handleJoinEntry : undefined}
        />
      );
      break;
    case 'invite':
      page = (
        <InvitePage
          mode={inviteMode}
          personA={session.personA}
          personB={session.personB}
          invitationCode={cloud.invitationCode}
          suggestedName={session.personB}
          loading={cloud.loading}
          error={cloud.error}
          onJoin={handleJoin}
          onBack={handleBackToLanding}
        />
      );
      break;
    case 'waiting':
      page = (
        <CloudWaitingPage
          title={session.currentUser === 'A' ? `You're all set, ${session.personA}!` : `Almost there, ${session.personB}!`}
          message={session.currentUser === 'A'
            ? `${session.personB} is rating on their own device. Your answers stay sealed until both of you submit.`
            : `${session.personA} is finishing their ratings. Your session will unlock automatically.`}
          otherPerson={session.currentUser === 'A' ? session.personB : session.personA}
          error={cloud.error}
          onBack={handleReset}
        />
      );
      break;
    case 'rating':
      page = session.personA ? (
        <RatingPage
          personName={currentName}
          currentUser={session.currentUser}
          currentIndex={session.currentIndex}
          ratings={currentRatings}
          onChange={handleRatingChange}
          onPrevious={handlePrevious}
          onNext={handleNext}
          onCategoryJump={handleCategoryJump}
        />
      ) : (
        <LandingPage
          onStart={handleStart}
          onStartDecision={handleStartDecision}
          onJoin={mode === 'cloud' ? handleJoinEntry : undefined}
        />
      );
      break;
    case 'transition':
      page = (
        <TransitionPage
          nextPerson={session.personB}
          previousPerson={session.personA}
          onReady={handleReady}
        />
      );
      break;
    case 'calculating':
      page = (
        <div className="calculating">
          <BackgroundGlow />
          <Logo />
          <LoaderCircle className="calculating__spinner" size={44} />
          <h1>Calculating your compatibility...</h1>
          <p>Comparing {QUESTIONS.length} choices across Food, Movies and Places.</p>
        </div>
      );
      break;
    case 'dashboard':
      page = session.results ? (
        <DashboardPage
          results={session.results}
          personA={session.personA}
          personB={session.personB}
          activeNav={session.activeNav}
          onNavigate={handleNavigate}
          onReset={handleReset}
          onViewReport={() => handleNavigate('report')}
          modeLabel={modeLabel}
        />
      ) : (
        <LandingPage
          onStart={handleStart}
          onStartDecision={handleStartDecision}
          onJoin={mode === 'cloud' ? handleJoinEntry : undefined}
        />
      );
      break;
    case 'report':
      page = session.results ? (
        <ReportPage
          results={session.results}
          personA={session.personA}
          personB={session.personB}
          activeNav={session.activeNav}
          onNavigate={handleNavigate}
          onReset={handleReset}
          modeLabel={modeLabel}
        />
      ) : (
        <LandingPage
          onStart={handleStart}
          onStartDecision={handleStartDecision}
          onJoin={mode === 'cloud' ? handleJoinEntry : undefined}
        />
      );
      break;
    case 'settings':
      page = (
        <SettingsPage
          personA={session.personA}
          personB={session.personB}
          results={session.results}
          activeNav={session.activeNav}
          onNavigate={handleNavigate}
          onReset={handleReset}
          onGoDashboard={() => handleNavigate('dashboard')}
          mode={mode}
          invitationCode={mode === 'cloud' ? cloud.invitationCode : ''}
          hasLocalData={Boolean(loadSession().personA)}
          onUseLocal={isCloudMode ? handleUseLocal : undefined}
          onUseCloud={isCloudMode ? handleUseCloud : undefined}
          modeLabel={modeLabel}
        />
      );
      break;
    default:
      page = (
        <LandingPage
          onStart={handleStart}
          onStartDecision={handleStartDecision}
          onJoin={mode === 'cloud' ? handleJoinEntry : undefined}
        />
      );
  }

  return (
    <div className="page-fade" key={session.screen}>
      <ClickEffects />
      {mode === 'cloud' && cloud.error && (
        <div className="app-notice"><Notice kind="error">{cloud.error}</Notice></div>
      )}
      {page}
    </div>
  );
}
