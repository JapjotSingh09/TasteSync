import { ThreeDCanvas } from './ThreeDCanvas';

interface BackgroundGlowProps {
  variant?: 'landing' | 'app';
}

export function BackgroundGlow({ variant = 'app' }: BackgroundGlowProps) {
  return (
    <div className={`bg-glow bg-glow--${variant}`} aria-hidden="true">
      <ThreeDCanvas variant={variant} />
      <span className="bg-glow__orb bg-glow__orb--one" />
      <span className="bg-glow__orb bg-glow__orb--two" />
      <span className="bg-glow__orb bg-glow__orb--three" />
      <span className="bg-glow__grid" />
    </div>
  );
}
