import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartColumnIncreasing } from 'lucide-react';
import { categoryRatingData } from '../utils/calculateMatch';
import type { ItemComparison } from '../types';

interface ComparisonChartProps {
  comparisons: ItemComparison[];
  personAName: string;
  personBName: string;
}

const tooltipStyle = {
  background: '#10152B',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 12,
  color: '#F5F6FF',
  fontSize: 13,
  boxShadow: '0 12px 35px rgba(0,0,0,0.5)',
};

export function ComparisonChart({ comparisons, personAName, personBName }: ComparisonChartProps) {
  const [mode, setMode] = useState<'categories' | 'items'>('categories');
  const categoryData = categoryRatingData(comparisons);
  const itemData = comparisons.map((item) => ({
    name: item.name,
    personA: item.personA,
    personB: item.personB,
  }));
  const data: { name: string; personA: number; personB: number; count?: number }[] =
    mode === 'categories' ? categoryData : itemData;

  return (
    <section className="panel chart-panel">
      <div className="chart-panel__head">
        <div>
          <h3>Preference Comparison</h3>
          <p>Average ratings by category — {personAName} vs {personBName}</p>
        </div>
        <div className="segmented" role="group" aria-label="Chart detail">
          <button className={mode === 'categories' ? 'is-active' : ''} onClick={() => setMode('categories')}>
            Categories
          </button>
          <button className={mode === 'items' ? 'is-active' : ''} onClick={() => setMode('items')}>
            All 20 items
          </button>
        </div>
      </div>

      <div className="chart-panel__chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout={mode === 'items' ? 'vertical' : 'horizontal'}
            margin={mode === 'items'
              ? { top: 8, right: 16, bottom: 8, left: 4 }
              : { top: 12, right: 12, bottom: 4, left: -18 }}
            barGap={4}
            barSize={mode === 'items' ? 7 : 26}
          >
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={mode === 'items'} horizontal={mode !== 'items'} />
            {mode === 'items' ? (
              <>
                <XAxis type="number" domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: '#9CA6C5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={142} tick={{ fill: '#C7CEE8', fontSize: 11 }} axisLine={false} tickLine={false} />
              </>
            ) : (
              <>
                <XAxis dataKey="name" tick={{ fill: '#9CA6C5', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fill: '#9CA6C5', fontSize: 12 }} axisLine={false} tickLine={false} />
              </>
            )}
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#F5F6FF', fontWeight: 600 }} itemStyle={{ color: '#C7CEE8' }} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
            <Legend wrapperStyle={{ fontSize: 12, color: '#9CA6C5', paddingTop: 12 }} />
            <Bar dataKey="personA" name={personAName} fill="#24B8FF" radius={[5, 5, 0, 0]} animationDuration={900} />
            <Bar dataKey="personB" name={personBName} fill="#8155FF" radius={[5, 5, 0, 0]} animationDuration={900} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="chart-panel__foot"><ChartColumnIncreasing size={14} /> Ratings are on a 1–5 scale, taken directly from both sessions.</p>
    </section>
  );
}
