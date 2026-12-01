import {
  CircleCheck,
  Database,
  FileText,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { CATEGORY_ORDER } from '../data/questions';
import type { MatchResult, NavKey, PersistenceMode } from '../types';

interface SettingsPageProps {
  personA: string;
  personB: string;
  results: MatchResult | null;
  activeNav: NavKey;
  onNavigate: (nav: NavKey) => void;
  onReset: () => void;
  onGoDashboard: () => void;
  mode?: PersistenceMode;
  invitationCode?: string;
  hasLocalData?: boolean;
  onUseLocal?: () => void;
  onUseCloud?: () => void;
  modeLabel?: string;
}

export function SettingsPage({
  personA,
  personB,
  results,
  activeNav,
  onNavigate,
  onReset,
  onGoDashboard,
  mode = 'local',
  invitationCode = '',
  hasLocalData = false,
  onUseLocal,
  onUseCloud,
  modeLabel,
}: SettingsPageProps) {
  return (
    <div className="app-shell">
      <Sidebar
        activeNav={activeNav}
        personA={personA}
        personB={personB}
        completed={results !== null}
        onNavigate={onNavigate}
        onReset={onReset}
        modeLabel={modeLabel}
      />
      <main className="app-main">
        <header className="app-header">
          <div>
            <span className="eyebrow"><Settings size={14} /> Preferences</span>
            <h1>Settings</h1>
            <p>Manage your saved comparison and session data.</p>
          </div>
        </header>

        <div className="settings-grid">
          <section className="panel settings-card">
            <span className="settings-card__icon"><Database size={20} /></span>
            <h3>Session data</h3>
            <p>{mode === 'cloud'
              ? 'Saved securely with Supabase. Only you can read your own ratings until both people submit.'
              : "Everything stays in this browser's local storage. No account, no server, no tracking."}</p>
            <div className="settings-card__rows">
              <div><span>First person</span><strong>{personA || '—'}</strong></div>
              <div><span>Second person</span><strong>{personB || '—'}</strong></div>
              <div><span>Ratings recorded</span><strong>{results ? '40 / 40' : 'In progress'}</strong></div>
              <div><span>Results calculated</span><strong>{results ? <><CircleCheck size={14} /> Yes</> : 'Not yet'}</strong></div>
              <div><span>Storage mode</span><strong>{mode === 'cloud' ? 'Cloud · Supabase' : 'Local demo'}</strong></div>
              {mode === 'cloud' && invitationCode && (
                <div><span>Invite code</span><strong className="settings-code">{invitationCode}</strong></div>
              )}
            </div>
          </section>

          <section className="panel settings-card">
            <span className="settings-card__icon"><ShieldCheck size={20} /></span>
            <h3>Privacy</h3>
            <p>Person B never sees Person A's answers. Scores are only calculated after both sessions finish.</p>
            <ul className="settings-card__list">
              <li><CircleCheck size={15} /> Private, independent rating sessions</li>
              <li><CircleCheck size={15} /> Deterministic compatibility math</li>
              <li><CircleCheck size={15} /> {CATEGORY_ORDER.length} categories · 20 fixed items</li>
            </ul>
            {results && <button className="btn btn--ghost btn--sm" onClick={onGoDashboard}><FileText size={15} /> Back to dashboard</button>}
          </section>

          {(onUseLocal || onUseCloud) && (
            <section className="panel settings-card">
              <span className="settings-card__icon"><Database size={20} /></span>
              <h3>Storage &amp; migration</h3>
              <p>
                {hasLocalData
                  ? 'An older local demo comparison exists in this browser. It has not been deleted and can be opened at any time.'
                  : 'No older local demo data was found in this browser.'}
              </p>
              <div className="settings-card__actions">
                {mode === 'cloud' && onUseLocal && (
                  <button className="btn btn--ghost btn--sm" onClick={onUseLocal}>Open local demo</button>
                )}
                {mode === 'local' && onUseCloud && (
                  <button className="btn btn--ghost btn--sm" onClick={onUseCloud}>Back to cloud session</button>
                )}
              </div>
            </section>
          )}

          <section className="panel settings-card settings-card--danger">
            <span className="settings-card__icon"><Trash2 size={20} /></span>
            <h3>Reset comparison</h3>
            <p>Clears both names, all 40 ratings and the calculated results. This cannot be undone.</p>
            <button className="btn btn--danger" onClick={onReset}><RotateCcw size={16} /> Reset Comparison</button>
          </section>
        </div>
      </main>
    </div>
  );
}
