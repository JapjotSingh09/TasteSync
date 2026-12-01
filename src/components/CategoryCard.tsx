import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';

interface CategoryCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  accent: 'blue' | 'purple' | 'pink' | 'orange';
  meta?: string;
  onClick?: () => void;
}

export function CategoryCard({ icon: Icon, title, description, accent, meta, onClick }: CategoryCardProps) {
  const content = (
    <>
      <div className={`feature-card__icon feature-card__icon--${accent}`}><Icon size={24} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {meta && <span className="feature-card__meta">{meta}</span>}
      <ArrowUpRight className="feature-card__arrow" size={18} />
    </>
  );

  if (onClick) {
    return <button className="panel feature-card feature-card--interactive" onClick={onClick}>{content}</button>;
  }
  return <div className="panel feature-card">{content}</div>;
}
