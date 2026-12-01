import { ArrowRight, CircleCheck, Sparkles, Users } from 'lucide-react';
import type { MatchResult } from '../types';

interface ResultsSummaryProps {
  results: MatchResult;
  personA: string;
  personB: string;
  onViewReport: () => void;
}

export function ResultsSummary({ results, personA, personB, onViewReport }: ResultsSummaryProps) {
  const verdict =
    results.overall >= 75
      ? 'An exceptional taste connection'
      : results.overall >= 50
        ? 'A solid middle ground with room to explore'
        : 'A beautifully different pair of perspectives';

  return (
    <section className="panel summary-banner">
      <div className="summary-banner__main">
        <span className="eyebrow"><Users size={14} /> Comparison complete</span>
        <h2>{personA} <span>&amp;</span> {personB}</h2>
        <p>{verdict}. You agreed exactly on <strong>{results.exactMatchCount} of 20</strong> choices.</p>
        <div className="summary-banner__insights">
          {results.insights.slice(0, 3).map((insight) => (
            <div key={insight} className="summary-banner__chip"><CircleCheck size={14} /> {insight}</div>
          ))}
        </div>
      </div>
      <div className="summary-banner__score">
        <span className="summary-banner__score-label"><Sparkles size={14} /> Your connection</span>
        <strong>{results.overall}%</strong>
        <button className="btn btn--primary btn--sm" onClick={onViewReport}>
          View Full Taste Report <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}
