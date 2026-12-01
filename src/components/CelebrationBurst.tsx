const PARTICLES = [
  { x: '-110px', y: '-85px', color: '#24B8FF', delay: '0ms', size: 10 },
  { x: '115px', y: '-80px', color: '#8155FF', delay: '40ms', size: 12 },
  { x: '-140px', y: '-10px', color: '#F04486', delay: '70ms', size: 9 },
  { x: '142px', y: '-18px', color: '#38E0A4', delay: '30ms', size: 11 },
  { x: '-85px', y: '-125px', color: '#FF8547', delay: '60ms', size: 8 },
  { x: '84px', y: '-128px', color: '#24B8FF', delay: '90ms', size: 10 },
  { x: '-98px', y: '56px', color: '#38E0A4', delay: '50ms', size: 9 },
  { x: '104px', y: '60px', color: '#F04486', delay: '80ms', size: 10 },
  { x: '0px', y: '-136px', color: '#8155FF', delay: '20ms', size: 11 },
  { x: '-52px', y: '88px', color: '#FF8547', delay: '100ms', size: 8 },
  { x: '56px', y: '86px', color: '#24B8FF', delay: '65ms', size: 9 },
];

export function CelebrationBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="celebration-burst" aria-hidden="true">
      {PARTICLES.map((p, index) => (
        <span
          key={index}
          className="celebration-burst__particle"
          style={{
            background: p.color,
            width: p.size,
            height: p.size,
            animationDelay: p.delay,
            ['--tx' as string]: p.x,
            ['--ty' as string]: p.y,
          }}
        />
      ))}
    </div>
  );
}
