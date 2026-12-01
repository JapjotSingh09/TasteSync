import type { CSSProperties } from 'react';
import { RATING_LABELS } from '../data/questions';

interface RatingSliderProps {
  value: number | null;
  onChange: (value: number) => void;
  personName: string;
}

export function RatingSlider({ value, onChange, personName }: RatingSliderProps) {
  const displayValue = value ?? 3;
  const percent = ((displayValue - 1) / 4) * 100;

  return (
    <div className="rating-slider">
      <div className="rating-slider__head">
        <div>
          <span className="rating-slider__caption">Your rating</span>
          <strong className="rating-slider__value">
            {value === null ? '—' : displayValue}
            {value !== null && <small>/5</small>}
          </strong>
        </div>
        <span className={`rating-slider__label ${value === null ? 'rating-slider__label--empty' : ''}`}>
          {value === null ? 'Move the slider to rate' : RATING_LABELS[displayValue]}
        </span>
      </div>

      <div className="rating-slider__control">
        <input
          aria-label={`Rate this item from 1 to 5 as ${personName}`}
          className="rating-slider__input"
          type="range"
          min={1}
          max={5}
          step={1}
          value={displayValue}
          onChange={(event) => onChange(Number(event.target.value))}
          style={{ '--slider-fill': `${percent}%` } as CSSProperties}
        />
        <div className="rating-slider__ticks">
          {[1, 2, 3, 4, 5].map((tick) => (
            <button
              key={tick}
              type="button"
              className={`rating-slider__tick ${value === tick ? 'is-active' : ''}`}
              onClick={() => onChange(tick)}
              aria-label={`Rate ${tick}: ${RATING_LABELS[tick]}`}
            >
              {tick}
            </button>
          ))}
        </div>
      </div>
      <div className="rating-slider__scale">
        <span>Strongly Dislike</span>
        <span>Love It</span>
      </div>
    </div>
  );
}
