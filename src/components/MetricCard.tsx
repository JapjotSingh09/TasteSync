import type { LucideIcon } from 'lucide-react';
import { useCountUp } from '../utils/animations';

interface MetricCardProps {
  label: string;
  value: number;
  description: string;
  icon: LucideIcon;
  accent: 'blue' | 'purple' | 'pink' | 'orange';
}

export function MetricCard({ label, value, description, icon: Icon, accent }: MetricCardProps) {
  const animated = useCountUp(value);

  return (
    <div className={`panel metric-card metric-card--${accent}`}>
      <div className="metric-card__head">
        <span className="metric-card__label">{label}</span>
        <span className="metric-card__icon"><Icon size={19} /></span>
      </div>
      <div className="metric-card__value">{animated}<small>%</small></div>
      <div className="metric-card__bar"><span style={{ width: `${value}%` }} /></div>
      <p>{description}</p>
    </div>
  );
}
