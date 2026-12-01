import { useEffect, useRef } from 'react';
import {
  Award,
  CircleCheck,
  FileText,
  GitCompareArrows,
  Printer,
  Sparkles,
  TrendingUp,
  TriangleAlert,
} from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { StarRating } from '../components/StarRating';
import { CATEGORY_META, CATEGORY_ORDER } from '../data/questions';
import type { ItemComparison, MatchResult, NavKey } from '../types';

interface ReportPageProps {
  results: MatchResult;
  personA: string;
  personB: string;
  activeNav: NavKey;
  onNavigate: (nav: NavKey) => void;
  onReset: () => void;
  modeLabel?: string;
}

function ComparisonRow({ item, personA, personB }: { item: ItemComparison; personA: string; personB: string }) {
  return (
    <tr>
      <td>
        <span className="report-table__name"><i style={{ background: CATEGORY_META[item.category].color }} />{item.name}</span>
        <small>{CATEGORY_META[item.category].label}</small>
      </td>
      <td><StarRating value={item.personA} size={13} /><strong>{item.personA}</strong></td>
      <td><StarRating value={item.personB} size={13} /><strong>{item.personB}</strong></td>
      <td>
        <div className={`diff-pill ${item.difference === 0 ? 'diff-pill--perfect' : item.difference >= 3 ? 'diff-pill--high' : ''}`}>
          {item.difference === 0 ? <CircleCheck size={13} /> : null}
          {item.difference === 0 ? 'Match' : `${item.difference} pt${item.difference > 1 ? 's' : ''}`}
        </div>
      </td>
      <td>
        <div className="mini-bars" aria-label={`${personA} ${item.personA} of 5, ${personB} ${item.personB} of 5`}>
          <span style={{ width: `${item.personA * 20}%`, background: '#24B8FF' }} />
          <span style={{ width: `${item.personB * 20}%`, background: '#8155FF' }} />
        </div>
      </td>
    </tr>
  );
}

export function ReportPage({ results, personA, personB, activeNav, onNavigate, onReset, modeLabel }: ReportPageProps) {
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeNav === 'history') {
      tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
        <header className="app-header report-header">
          <div>
            <span className="eyebrow"><FileText size={14} /> Detailed taste report</span>
            <h1>{personA} &amp; {personB}</h1>
            <p>Every rating, every match, every surprise — in one place.</p>
          </div>
          <button className="btn btn--ghost" onClick={() => window.print()}><Printer size={17} /> Print / Save PDF</button>
        </header>

        <div className="report-summary">
          <div className="panel report-score">
            <span>OVERALL COMPATIBILITY</span>
            <strong>{results.overall}<small>%</small></strong>
            <p>{results.exactMatchCount} exact matches · average difference {results.averageDifference} pts</p>
          </div>
          <div className="report-category-grid">
            {CATEGORY_ORDER.map((category) => {
              const score = results.categories.find((s) => s.category === category)!;
              return (
                <div className="panel report-category" key={category}>
                  <span className="report-category__label" style={{ color: CATEGORY_META[category].color }}>{CATEGORY_META[category].short}</span>
                  <strong>{score.score}%</strong>
                  <div className="report-category__bar"><i style={{ width: `${score.score}%`, background: CATEGORY_META[category].gradient }} /></div>
                  <small>{score.itemCount} items · {personA} {score.averageA} / {personB} {score.averageB} avg</small>
                </div>
              );
            })}
          </div>
        </div>

        <section className="panel report-section">
          <div className="chart-panel__head">
            <div><h3><Award size={18} /> Most in-sync preferences</h3><p>Smallest differences, exact matches first</p></div>
          </div>
          <div className="report-list">
            {results.mostInSync.map((item) => (
              <div className="report-list__item" key={item.itemId}>
                <span className="report-list__name">{item.name}</span>
                <span>{item.personA} vs {item.personB}</span>
                <span className="diff-pill diff-pill--perfect">{item.difference === 0 ? <CircleCheck size={13} /> : null}{item.difference === 0 ? 'Perfect' : `${item.difference} pt`}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel report-section">
          <div className="chart-panel__head">
            <div><h3><TriangleAlert size={18} /> Biggest surprises</h3><p>Where your opinions differ the most</p></div>
          </div>
          <div className="report-list">
            {results.biggestSurprises.map((item) => (
              <div className="report-list__item" key={item.itemId}>
                <span className="report-list__name">{item.name}</span>
                <span>{item.personA} vs {item.personB} · {item.personA > item.personB ? personA : personB} higher</span>
                <span className="diff-pill diff-pill--high">{item.difference} pts</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel report-section">
          <div className="chart-panel__head">
            <div><h3><Sparkles size={18} /> Personalized insights</h3><p>Deterministic conclusions from actual ratings</p></div>
          </div>
          <ul className="report-insights">
            {results.insights.map((insight) => <li key={insight}><TrendingUp size={15} /> {insight}</li>)}
          </ul>
        </section>

        <section className="panel report-section" ref={tableRef}>
          <div className="chart-panel__head">
            <div><h3><GitCompareArrows size={18} /> All 20 item comparisons</h3><p>{personA} vs {personB} · 1–5 scale</p></div>
          </div>
          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr><th>Item</th><th>{personA}</th><th>{personB}</th><th>Difference</th><th>Visual</th></tr>
              </thead>
              <tbody>
                {results.items.map((item) => <ComparisonRow key={item.itemId} item={item} personA={personA} personB={personB} />)}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
