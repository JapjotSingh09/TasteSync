import { Sparkles } from 'lucide-react';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="logo">
      <span className="logo__mark"><Sparkles size={20} strokeWidth={2.2} /></span>
      {!compact && (
        <span className="logo__word">
          Taste<span>Sync</span>
        </span>
      )}
    </div>
  );
}
