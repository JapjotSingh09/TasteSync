import { ArrowRight, Compass, Disc3, Play, Sparkles } from 'lucide-react';

interface HeroProps {
  onStart: () => void;
  onExplore: () => void;
  onStartDecision?: () => void;
  onJoin?: () => void;
  cloud?: boolean;
}

export function Hero({ onStart, onExplore, onStartDecision, onJoin, cloud = false }: HeroProps) {
  return (
    <section className="hero">
      <div className="hero__copy">
        <div className="eyebrow"><Sparkles size={14} /> The taste compatibility lab</div>
        <h1>
          Two People.<br /><span>20 Choices.</span><br />One Connection.
        </h1>
        <p>
          Discover how similar your tastes really are. Compare your favorites, uncover surprising
          differences and find your common ground.
        </p>
        <div className="hero__actions">
          <button className="btn btn--primary btn--lg" onClick={onStart}>
            Start Your Comparison <ArrowRight size={19} />
          </button>
          {onStartDecision && (
            <button className="btn btn--ghost btn--lg" onClick={onStartDecision}>
              <Disc3 size={18} /> Decide Together
            </button>
          )}
          <button className="btn btn--ghost btn--lg" onClick={onExplore}>
            <Play size={17} /> Explore Features
          </button>
          {cloud && onJoin && (
            <button className="setup-link hero__join" onClick={onJoin}>
              Have an invite code? Join here
            </button>
          )}
        </div>
        <div className="hero__stats">
          <span><strong>20</strong> curated choices</span>
          <span className="hero__stats-divider" />
          <span><strong>3</strong> categories</span>
          <span className="hero__stats-divider" />
          <span><strong>100%</strong> {cloud ? 'private & synced' : 'private & local'}</span>
        </div>
      </div>

      <div className="hero__visual" aria-hidden="true">
        <div className="hero__ring hero__ring--outer" />
        <div className="hero__ring hero__ring--inner" />
        <div className="hero__center">
          <Compass size={44} strokeWidth={1.4} />
          <span>TasteSync</span>
        </div>
        <div className="hero__chip hero__chip--a"><i className="dot dot--blue" /> Person A</div>
        <div className="hero__chip hero__chip--b"><i className="dot dot--purple" /> Person B</div>
        <div className="hero__chip hero__chip--c">20 choices</div>
      </div>
    </section>
  );
}
