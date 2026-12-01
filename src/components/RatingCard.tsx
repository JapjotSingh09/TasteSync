import { ArrowLeft, ArrowRight, Check, LockKeyhole } from 'lucide-react';
import type { RatingItem } from '../types';
import { CATEGORY_META } from '../data/questions';
import { RatingSlider } from './RatingSlider';

interface RatingCardProps {
  item: RatingItem;
  index: number;
  total: number;
  personName: string;
  value: number | null;
  onChange: (value: number) => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function RatingCard({
  item,
  index,
  total,
  personName,
  value,
  onChange,
  onPrevious,
  onNext,
}: RatingCardProps) {
  const Icon = item.icon;
  const meta = CATEGORY_META[item.category];
  const isLast = index === total - 1;

  return (
    <div className="panel rating-card">
      <div className="rating-card__top">
        <span className="category-pill" style={{ color: meta.color, borderColor: `${meta.color}55`, background: `${meta.color}18` }}>
          <Icon size={14} /> {meta.label}
        </span>
        <span className="rating-card__count">Question {index + 1} of {total}</span>
      </div>

      <div className="rating-card__body">
        <div className="rating-card__icon" style={{ background: meta.gradient }}>
          <Icon size={42} strokeWidth={1.6} />
        </div>
        <h2>{item.name}</h2>
        <p>{item.description}</p>
      </div>

      <RatingSlider value={value} onChange={onChange} personName={personName} />

      <div className="rating-card__actions">
        <button className="btn btn--ghost" onClick={onPrevious} disabled={index === 0}>
          <ArrowLeft size={17} /> Previous
        </button>
        <button className="btn btn--primary" onClick={onNext} disabled={value === null}>
          {isLast ? <><Check size={17} /> Finish Ratings</> : <>Next <ArrowRight size={17} /></>}
        </button>
      </div>
      {value === null && (
        <p className="rating-card__hint"><LockKeyhole size={13} /> Choose a rating to continue</p>
      )}
    </div>
  );
}
