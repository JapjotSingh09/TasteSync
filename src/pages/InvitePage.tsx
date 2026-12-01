import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Copy, KeyRound, LoaderCircle, ShieldCheck, Users } from 'lucide-react';
import { BackgroundGlow } from '../components/BackgroundGlow';
import { Logo } from '../components/Logo';
import { Notice } from '../components/Notice';

interface InvitePageProps {
  mode: 'host' | 'join';
  personA: string;
  personB: string;
  invitationCode: string;
  suggestedName: string;
  loading: boolean;
  error: string;
  onJoin: (code: string, name: string) => void;
  onBack: () => void;
}

export function InvitePage({
  mode,
  personA,
  personB,
  invitationCode,
  suggestedName,
  loading,
  error,
  onJoin,
  onBack,
}: InvitePageProps) {
  const [code, setCode] = useState('');
  const [name, setName] = useState(suggestedName);
  const [copied, setCopied] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    if (!cleanCode || !cleanName) return;
    onJoin(cleanCode, cleanName);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invitationCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="auth-page">
      <BackgroundGlow />
      <header className="auth-page__nav">
        <Logo />
        <button className="btn btn--ghost btn--sm" onClick={onBack}><ArrowLeft size={16} /> Back</button>
      </header>

      <main className="invite-wrap">
        {mode === 'host' ? (
          <div className="panel invite-card">
            <span className="eyebrow"><KeyRound size={14} /> Step 2 of 3 · Invite your partner</span>
            <h1>Share your <span>invite code</span></h1>
            <p>
              {personA}, send this 8-character code to {personB}. They can join from any browser or device
              and will rate independently on their own screen.
            </p>

            <div className="invite-code">
              <span>INVITATION CODE</span>
              <strong>{invitationCode}</strong>
              <button className="btn btn--ghost btn--sm" onClick={copy}>
                <Copy size={14} /> {copied ? 'Copied!' : 'Copy code'}
              </button>
            </div>

            <div className="invite-card__waiting">
              <LoaderCircle size={18} className="calculating__spinner" />
              <span>Waiting for {personB} to join…</span>
            </div>

            <div className="invite-card__people">
              <span><i className="dot dot--blue" /> {personA} · Host</span>
              <span><i className="dot dot--orange" /> {personB} · Invited</span>
            </div>
            <p className="invite-card__hint"><ShieldCheck size={14} /> Your ratings stay private until both of you submit.</p>
          </div>
        ) : (
          <form className="panel invite-card" onSubmit={submit}>
            <span className="eyebrow"><Users size={14} /> Join a comparison</span>
            <h1>Enter your <span>invite code</span></h1>
            <p>Paste the code you received from the other person. You'll rate the same 20 choices on your own device.</p>

            <label className="invite-field">
              <span>Invitation code</span>
              <div className="name-field__input">
                <KeyRound size={18} />
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  placeholder="E.G. A1B2C3D4"
                  maxLength={8}
                  autoComplete="off"
                />
              </div>
            </label>

            <label className="invite-field">
              <span>Your name</span>
              <div className="name-field__input">
                <Users size={18} />
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  maxLength={24}
                  autoComplete="off"
                />
              </div>
            </label>

            {error && <Notice kind="error">{error}</Notice>}

            <button className="btn btn--primary btn--lg invite-card__submit" type="submit" disabled={loading || !code.trim() || !name.trim()}>
              {loading ? <><LoaderCircle size={17} className="calculating__spinner" /> Joining…</> : <>Join Comparison <ArrowRight size={18} /></>}
            </button>
            <p className="invite-card__hint"><ShieldCheck size={14} /> {personA} cannot see your answers until you both finish.</p>
          </form>
        )}
      </main>
    </div>
  );
}
