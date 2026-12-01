import { useEffect, useRef } from 'react';
import {
  Award,
  CircleCheck,
  Film,
  Flame,
  GitCompareArrows,
  HeartHandshake,
  MapPin,
  Sparkles,
  TrendingUp,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { ComparisonChart } from '../components/ComparisonChart';
import { InsightCard } from '../components/InsightCard';
import { MetricCard } from '../components/MetricCard';
import { RadarChartPanel } from '../components/RadarChartPanel';
import { ResultsSummary } from '../components/ResultsSummary';
import { Sidebar } from '../components/Sidebar';
import { StarRating } from '../components/StarRating';
import { CATEGORY_META } from '../data/questions';
import type { ItemComparison, MatchResult, NavKey } from '../types';

interface DashboardPageProps {
  results: MatchResult;
  personA: string;
  personB: string;
  activeNav: NavKey;
  onNavigate: (nav: NavKey) => void;
  onReset: () => void;
  onViewReport: () => void;
  modeLabel?: string;
}

function RatingPair({ item, personA, personB }: { item: ItemComparison; personA: string; personB: string }) {
  return (
    <div className="insight-pair">
      <div><span>{personA}</span><StarRating value={item.personA} /><strong>{item.personA}/5</strong></div>
      <div><span>{personB}</span><StarRating value={item.personB} /><strong>{item.personB}/5</strong></div>
    </div>
  );
}

export function DashboardPage({
  results,
  personA,
  personB,
  activeNav,
  onNavigate,
  onReset,
  onViewReport,
  modeLabel,
}: DashboardPageProps) {
  const chartsRef = useRef<HTMLDivElement>(null);
  const [food, movies, places] = results.categories;
  const sync = results.mostInSync[0];
  const surprise = results.biggestSurprises[0];

  useEffect(() => {
    if (activeNav === 'comparison') {
      chartsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeNav]);

  return (
    <div className="app-shell">
      <Sidebar
        activeNav={activeNav}
        personA={personA}
        personB={personB}
        completed
        onNavigate={onNavigate}
        onReset={onReset}
        modeLabel={modeLabel}
      />
      <main className="app-main">
        <header className="app-header">
          <div>
            <span className="eyebrow"><GitCompareArrows size={14} /> Live analysis</span>
            <h1>Comparison &amp; Analysis</h1>
            <p>Discover how your tastes connect.</p>
          </div>
          <div className="app-header__meta">
            <div className="app-header__people">
              <span className="avatar avatar--a">{personA.slice(0, 1).toUpperCase()}</span>
              <span className="avatar avatar--b">{personB.slice(0, 1).toUpperCase()}</span>
              <div><strong>{personA} &amp; {personB}</strong><small>20 ratings each</small></div>
            </div>
            <span className="status-pill"><CircleCheck size={15} /> Comparison complete</span>
          </div>
        </header>

        <div className="metrics-grid">
          <MetricCard label="OVERALL COMPATIBILITY" value={results.overall} description="Your combined taste connection" icon={HeartHandshake} accent="blue" />
          <MetricCard label="FOOD MATCH" value={food.score} description="7 food choices compared" icon={Flame} accent="purple" />
          <MetricCard label="MOVIES MATCH" value={movies.score} description="7 movie genres compared" icon={Film} accent="pink" />
          <MetricCard label="PLACES MATCH" value={places.score} description="6 destinations compared" icon={MapPin} accent="orange" />
        </div>

        <ResultsSummary results={results} personA={personA} personB={personB} onViewReport={onViewReport} />

        <div className="charts-grid" ref={chartsRef}>
          <ComparisonChart comparisons={results.items} personAName={personA} personBName={personB} />
          <RadarChartPanel scores={results.categories} />
        </div>

        <div className="insights-grid">
          <InsightCard icon={Award} title="Most In Sync" accent="green">
            {sync ? (
              <>
                <strong className="insight-highlight">{sync.name}</strong>
                <span className="match-indicator"><CircleCheck size={14} /> {sync.difference === 0 ? 'Perfect match' : `Only ${sync.difference} point${sync.difference > 1 ? 's' : ''} apart`}</span>
                <RatingPair item={sync} personA={personA} personB={personB} />
                <small className="insight-note">{CATEGORY_META[sync.category].label} · Difference {sync.difference}</small>
              </>
            ) : <p>No data</p>}
          </InsightCard>

          <InsightCard icon={TriangleAlert} title="Biggest Surprise" accent="orange">
            {surprise ? (
              <>
                <strong className="insight-highlight">{surprise.name}</strong>
                <span className="surprise-indicator">Difference of {surprise.difference} points · {surprise.personA > surprise.personB ? personA : personB} rated it higher</span>
                <RatingPair item={surprise} personA={personA} personB={personB} />
                <small className="insight-note">Your {CATEGORY_META[surprise.category].label.toLowerCase()} preferences have a surprising difference!</small>
              </>
            ) : <p>No data</p>}
          </InsightCard>

          <InsightCard icon={Sparkles} title="Shared Favorites" accent="purple">
            <strong className="insight-highlight">{results.sharedFavorites.length} items you both love</strong>
            <div className="insight-tags">
              {results.sharedFavorites.length > 0
                ? results.sharedFavorites.slice(0, 5).map((item) => <span key={item.itemId}>{item.name}</span>)
                : <span>No mutual 4+ ratings yet</span>}
            </div>
            <small className="insight-note">Rated 4 or 5 by both of you.</small>
          </InsightCard>

          <InsightCard icon={GitCompareArrows} title="Different Perspectives" accent="pink">
            <strong className="insight-highlight">{results.differentPerspectives.length} strong disagreements</strong>
            <div className="insight-tags insight-tags--pink">
              {results.differentPerspectives.length > 0
                ? results.differentPerspectives.slice(0, 5).map((item) => <span key={item.itemId}>{item.name}</span>)
                : <span>No differences of 3+ points</span>}
            </div>
            <small className="insight-note">Ratings that differ by 3 or more points.</small>
          </InsightCard>
        </div>

        <section className="panel insights-list">
          <div className="chart-panel__head">
            <div>
              <h3><TrendingUp size={18} /> Personalized insights</h3>
              <p>Generated from the ratings you both submitted</p>
            </div>
            <span className="insights-list__count"><Users size={14} /> {results.exactMatchCount} exact matches</span>
          </div>
          <ul>
            {results.insights.map((insight) => <li key={insight}><span><Sparkles size={14} /></span>{insight}</li>)}
          </ul>
        </section>
      </main>
    </div>
  );
}
