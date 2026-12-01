import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface InsightCardProps {
  icon: LucideIcon;
  title: string;
  accent: 'blue' | 'purple' | 'pink' | 'orange' | 'green';
  children: ReactNode;
}

export function InsightCard({ icon: Icon, title, accent, children }: InsightCardProps) {
  return (
    <div className={`panel insight-card insight-card--${accent}`}>
      <div className="insight-card__head">
        <span className="insight-card__icon"><Icon size={17} /></span>
        <h4>{title}</h4>
      </div>
      <div className="insight-card__body">{children}</div>
    </div>
  );
}
