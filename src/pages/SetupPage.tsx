import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, UserRound, Users } from 'lucide-react';
import { BackgroundGlow } from '../components/BackgroundGlow';
import { Logo } from '../components/Logo';
import type { PersistenceMode } from '../types';

interface SetupPageProps {
  onBack: () => void;
  onSubmit: (personA: string, personB: string) => void;
  mode?: PersistenceMode;
  onJoin?: () => void;
}

export function SetupPage({ onBack, onSubmit, mode = 'local', onJoin }: SetupPageProps) {
  const [nameA, setNameA] = useState('');
  const [nameB, setNameB] = useState('');
  const [error, setError] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const a = nameA.trim();
    const b = nameB.trim();
    if (!a || !b) {
      setError('Please enter both names to continue.');
      return;
    }
    if (a.length < 2 || b.length < 2) {
      setError('Names should be at least 2 characters long.');
      return;
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      setError('The two people need different names.');
      return;
    }
    setError('');
    onSubmit(a, b);
  };

  return (
    <div className="auth-page">
      <BackgroundGlow />
      <header className="auth-page__nav">
        <Logo />
        <button className="btn btn--ghost btn--sm" onClick={onBack}><ArrowLeft size={16} /> Back</button>
      </header>

      <main className="setup-wrap">
        <div className="setup-intro">
          <span className="eyebrow"><Users size={14} /> Step 1 of 3</span>
          <h1>Who's taking the <span>taste test?</span></h1>
          <p>Enter two names. Each person gets a private, independent rating session — nothing is revealed until both are finished.</p>
        </div>

        <form className="panel setup-card" onSubmit={submit} noValidate>
          <div className="setup-card__fields">
            <label className="name-field">
              <span className="name-field__title"><i className="name-field__badge badge-a">A</i> First Person Name</span>
              <div className="name-field__input">
                <UserRound size={18} />
                <input
                  value={nameA}
                  onChange={(event) => { setNameA(event.target.value); setError(''); }}
                  placeholder="e.g. Alex"
                  maxLength={24}
                  autoComplete="off"
                />
                <span className="name-field__initial">{nameA.trim().slice(0, 1).toUpperCase() || '?'}</span>
              </div>
            </label>

            <div className="setup-card__divider"><span>VS</span></div>

            <label className="name-field">
              <span className="name-field__title"><i className="name-field__badge badge-b">B</i> Second Person Name</span>
              <div className="name-field__input">
                <UserRound size={18} />
                <input
                  value={nameB}
                  onChange={(event) => { setNameB(event.target.value); setError(''); }}
                  placeholder="e.g. Sam"
                  maxLength={24}
                  autoComplete="off"
                />
                <span className="name-field__initial">{nameB.trim().slice(0, 1).toUpperCase() || '?'}</span>
              </div>
            </label>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="setup-card__footer">
            <p><ShieldCheck size={15} /> {mode === 'cloud'
              ? 'Each person rates on their own device. Answers stay sealed until both submit.'
              : 'Ratings are stored only in this browser.'}</p>
            <button className="btn btn--primary btn--lg" type="submit">
              Let's Compare <ArrowRight size={18} />
            </button>
          </div>
          {mode === 'cloud' && onJoin && (
            <button className="setup-link" type="button" onClick={onJoin}>
              Already have an invitation code? Join instead
            </button>
          )}
        </form>
      </main>
    </div>
  );
}
