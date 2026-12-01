import { Star } from 'lucide-react';

export function StarRating({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <span className="stars" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={star <= value ? 'stars__on' : 'stars__off'}
          fill={star <= value ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  );
}
