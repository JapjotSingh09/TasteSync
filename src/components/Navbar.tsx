import { ArrowRight } from 'lucide-react';
import { Logo } from './Logo';

interface NavbarProps {
  onStart: () => void;
}

export function Navbar({ onStart }: NavbarProps) {
  return (
    <header className="landing-nav">
      <Logo />
      <nav className="landing-nav__links" aria-label="Landing navigation">
        <a href="#how-it-works">How It Works</a>
        <a href="#features">Features</a>
        <a href="#decide-together">Decide Together</a>
        <button className="btn btn--primary btn--sm" onClick={onStart}>
          Start Comparison <ArrowRight size={16} />
        </button>
      </nav>
    </header>
  );
}
