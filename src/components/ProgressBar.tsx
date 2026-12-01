interface ProgressBarProps {
  value: number;
  max: number;
  color?: string;
  label?: string;
  compact?: boolean;
}

export function ProgressBar({ value, max, color = '#24B8FF', label, compact = false }: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={`progress ${compact ? 'progress--compact' : ''}`}>
      {label && (
        <div className="progress__label">
          <span>{label}</span>
          <span>{value}/{max}</span>
        </div>
      )}
      <div className="progress__track">
        <div
          className="progress__fill"
          style={{ width: `${percent}%`, background: color, boxShadow: `0 0 14px ${color}66` }}
        />
      </div>
    </div>
  );
}
