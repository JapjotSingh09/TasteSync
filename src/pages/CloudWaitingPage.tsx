import { ArrowLeft, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react';
import { BackgroundGlow } from '../components/BackgroundGlow';
import { Logo } from '../components/Logo';
import { Notice } from '../components/Notice';

interface CloudWaitingPageProps {
  title: string;
  message: string;
  otherPerson: string;
  error?: string;
  onBack: () => void;
}

export function CloudWaitingPage({ title, message, otherPerson, error, onBack }: CloudWaitingPageProps) {
  return (
    <div className="transition-page">
      <BackgroundGlow />
      <header className="auth-page__nav"><Logo /></header>
      <main className="transition-wrap">
        <div className="panel transition-card">
          <div className="transition-card__orb"><LockKeyhole size={38} strokeWidth={1.5} /></div>
          <span className="eyebrow"><ShieldCheck size={14} /> Secure session</span>
          <h1>{title}</h1>
          <p>{message}</p>

          <div className="transition-card__locked">
            <span><LoaderCircle size={16} className="calculating__spinner" /> Waiting for {otherPerson}</span>
            <small>This screen updates automatically. Keep it open.</small>
          </div>

          {error && <Notice kind="error">{error}</Notice>}

          <button className="btn btn--ghost btn--sm" onClick={onBack}><ArrowLeft size={15} /> Leave session</button>
        </div>
      </main>
    </div>
  );
}
