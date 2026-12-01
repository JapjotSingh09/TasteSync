import { ArrowRight, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { BackgroundGlow } from '../components/BackgroundGlow';
import { Logo } from '../components/Logo';

interface TransitionPageProps {
  nextPerson: string;
  previousPerson: string;
  onReady: () => void;
}

export function TransitionPage({ nextPerson, previousPerson, onReady }: TransitionPageProps) {
  return (
    <div className="transition-page">
      <BackgroundGlow />
      <header className="auth-page__nav"><Logo /></header>
      <main className="transition-wrap">
        <div className="transition-card panel">
          <div className="transition-card__orb"><LockKeyhole size={38} strokeWidth={1.5} /></div>
          <span className="eyebrow"><EyeOff size={14} /> Handoff in progress</span>
          <h1>Your turn, <span>{nextPerson}!</span></h1>
          <p>
            Now it's time to share your taste. Your answers will stay private until both of you finish.
            {previousPerson} has completed their 20 ratings.
          </p>

          <div className="transition-card__locked">
            <span><LockKeyhole size={16} /> {previousPerson}'s answers are locked</span>
            <small>Results unlock only after your session is complete.</small>
          </div>

          <div className="transition-card__checks">
            <span><ShieldCheck size={15} /> Independent session</span>
            <span><ShieldCheck size={15} /> Same 20 choices</span>
          </div>

          <button className="btn btn--primary btn--lg" onClick={onReady}>
            I'm Ready <ArrowRight size={19} />
          </button>
          <p className="transition-card__hint">Pass the device to {nextPerson} before continuing.</p>
        </div>
      </main>
    </div>
  );
}
