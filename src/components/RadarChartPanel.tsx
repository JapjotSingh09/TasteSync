import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { CATEGORY_META } from '../data/questions';
import type { CategoryScore } from '../types';

const tooltipStyle = {
  background: '#10152B',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 12,
  color: '#F5F6FF',
  fontSize: 13,
};

export function RadarChartPanel({ scores }: { scores: CategoryScore[] }) {
  const data = scores.map((score) => ({
    subject: score.label,
    compatibility: score.score,
    fullMark: 100,
  }));

  return (
    <section className="panel chart-panel radar-panel">
      <div className="chart-panel__head">
        <div>
          <h3>Compatibility Analysis</h3>
          <p>Category-level match, calculated from real ratings</p>
        </div>
      </div>
      <div className="radar-panel__chart">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius="72%">
            <PolarGrid stroke="rgba(255,255,255,0.14)" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#C7CEE8', fontSize: 12 }} />
            <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
            <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#F5F6FF' }} />
            <Radar
              name="Match"
              dataKey="compatibility"
              stroke="#24B8FF"
              strokeWidth={2}
              fill="#8155FF"
              fillOpacity={0.35}
              animationDuration={1000}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      <div className="radar-panel__legend">
        {scores.map((score) => (
          <div className="radar-panel__row" key={score.category}>
            <span><i style={{ background: CATEGORY_META[score.category].color }} /> {score.label}</span>
            <strong>{score.score}%</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
