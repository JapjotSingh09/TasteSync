import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Disc3, RotateCw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { DecisionOption } from '../types';
import { secureRandomFloat } from '../utils/decideMatch';
import { playCelebrationChime, playWheelTick } from '../utils/sound';
import { CelebrationBurst } from './CelebrationBurst';

interface DecisionWheelProps {
  options: DecisionOption[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  autoSpin?: boolean;
  onSpinComplete: (winner: DecisionOption) => void;
  onConfirmWinner: (winner: DecisionOption) => void;
}

const SLICE_COLORS = [
  '#24B8FF',
  '#8155FF',
  '#F04486',
  '#FF8547',
  '#38E0A4',
  '#5A67FF',
  '#E85D9E',
  '#2EC4D6',
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

/** Smooth C1 acceleration + long quartic deceleration curve in [0, 1]. */
function wheelEase(t: number): number {
  const clamped = Math.min(Math.max(t, 0), 1);
  const accelEnd = 0.14;
  const accelArea = (2 * accelEnd) / Math.PI;
  const decelArea = (1 - accelEnd) / 4;
  const totalArea = accelArea + decelArea;

  if (clamped <= accelEnd) {
    const f = (2 * accelEnd) / Math.PI * (1 - Math.cos((Math.PI * clamped) / (2 * accelEnd)));
    return f / totalArea;
  }
  const u = (clamped - accelEnd) / (1 - accelEnd);
  const f = accelArea + decelArea * (1 - Math.pow(1 - u, 4));
  return f / totalArea;
}

function truncateLabel(label: string, maxLen: number): string {
  return label.length > maxLen ? `${label.slice(0, maxLen - 1)}…` : label;
}

export function DecisionWheel({
  options,
  soundEnabled,
  onToggleSound,
  autoSpin = false,
  onSpinComplete,
  onConfirmWinner,
}: DecisionWheelProps) {
  // Defensively deduplicate eligible items so the wheel never shows duplicates.
  const uniqueOptions = useMemo(() => {
    const seen = new Set<string>();
    return options.filter((opt) => {
      if (seen.has(opt.id)) return false;
      seen.add(opt.id);
      return true;
    });
  }, [options]);

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<DecisionOption | null>(null);
  const [tickPulse, setTickPulse] = useState(false);
  const [celebrating, setCelebrating] = useState(false);

  const rotationRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const soundRef = useRef(soundEnabled);
  const onSpinCompleteRef = useRef(onSpinComplete);
  const autoSpunRef = useRef(false);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    onSpinCompleteRef.current = onSpinComplete;
  }, [onSpinComplete]);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  const spin = useCallback(() => {
    if (spinning || uniqueOptions.length === 0) return;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
    }

    const count = uniqueOptions.length;
    if (count === 1) {
      const only = uniqueOptions[0];
      setWinner(only);
      setCelebrating(true);
      if (soundRef.current) playCelebrationChime();
      onSpinCompleteRef.current(only);
      return;
    }

    const chosenIndex = Math.floor(secureRandomFloat() * count);
    const chosenOption = uniqueOptions[chosenIndex];
    const sliceAngle = 360 / count;

    // Land safely inside the chosen slice (18%–82% of slice width) under the top 12 o'clock pointer.
    const innerOffset = (chosenIndex + 0.18 + secureRandomFloat() * 0.64) * sliceAngle;
    const desiredMod = (360 - (innerOffset % 360) + 360) % 360;

    const startRot = rotationRef.current;
    const currentMod = ((startRot % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const fullTurns = (5 + Math.floor(secureRandomFloat() * 2)) * 360;
    const targetRot = startRot + fullTurns + deltaMod;

    const duration = 4200;
    const startTime = performance.now();
    let lastSliceIndex = Math.floor(((((-startRot % 360) + 360) % 360) / sliceAngle)) % count;

    setSpinning(true);
    setWinner(null);
    setCelebrating(false);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = wheelEase(t);
      const currentRot = startRot + (targetRot - startRot) * eased;

      rotationRef.current = currentRot;
      setRotation(currentRot);

      const pointerAngle = ((-currentRot % 360) + 360) % 360;
      const currentSlice = Math.floor(pointerAngle / sliceAngle) % count;
      if (currentSlice !== lastSliceIndex) {
        lastSliceIndex = currentSlice;
        setTickPulse((v) => !v);
        if (soundRef.current) playWheelTick();
      }

      if (t < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        frameRef.current = null;
        setSpinning(false);
        setWinner(chosenOption);
        setCelebrating(true);
        if (soundRef.current) playCelebrationChime();
        onSpinCompleteRef.current(chosenOption);
      }
    };

    frameRef.current = requestAnimationFrame(step);
  }, [spinning, uniqueOptions]);

  useEffect(() => {
    if (autoSpin && !autoSpunRef.current && uniqueOptions.length > 0) {
      const timer = window.setTimeout(() => {
        if (!autoSpunRef.current) {
          autoSpunRef.current = true;
          spin();
        }
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [autoSpin, uniqueOptions.length, spin]);

  const count = uniqueOptions.length;
  const sliceAngle = count > 0 ? 360 / count : 360;
  const maxLabelChars = count > 10 ? 10 : count > 6 ? 13 : 16;
  const fontSize = count > 10 ? 10.5 : count > 6 ? 12 : 13.5;

  return (
    <div className="wheel-stage panel">
      <div className="wheel-stage__toolbar">
        <span className="eyebrow"><Disc3 size={14} /> Smart Decision Wheel · {count} eligible options</span>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
        >
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          {soundEnabled ? 'Sound On' : 'Sound Off'}
        </button>
      </div>

      <div className="wheel-stage__canvas">
        <div className="wheel-wrap">
          <div className={`wheel-pointer ${tickPulse ? 'is-ticking' : ''}`} aria-hidden="true">
            <svg width="34" height="38" viewBox="0 0 34 38">
              <defs>
                <linearGradient id="pointerGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#24B8FF" />
                  <stop offset="100%" stopColor="#8155FF" />
                </linearGradient>
              </defs>
              <path
                d="M17 36 L4 10 C2 5 6 1 11 1 H23 C28 1 32 5 30 10 Z"
                fill="url(#pointerGrad)"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </svg>
          </div>

          <svg
            className="wheel-svg"
            viewBox="0 0 400 400"
            role="img"
            aria-label={`Decision wheel with ${count} options`}
          >
            <defs>
              <radialGradient id="wheelHub" cx="50%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#24B8FF" />
                <stop offset="100%" stopColor="#8155FF" />
              </radialGradient>
            </defs>

            <circle
              cx="200"
              cy="200"
              r="186"
              fill="rgba(9, 11, 26, 0.85)"
              stroke="rgba(129, 85, 255, 0.45)"
              strokeWidth="4"
            />

            <g transform={`rotate(${rotation} 200 200)`}>
              {count === 1 ? (
                <g>
                  <circle cx="200" cy="200" r="176" fill={SLICE_COLORS[0]} opacity="0.9" />
                  <text
                    x="200"
                    y="112"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="15"
                    fontWeight="700"
                    fontFamily="'Space Grotesk', sans-serif"
                  >
                    {truncateLabel(uniqueOptions[0].name, 18)}
                  </text>
                </g>
              ) : (
                uniqueOptions.map((option, index) => {
                  const startAngle = index * sliceAngle;
                  const endAngle = (index + 1) * sliceAngle;
                  const midAngle = startAngle + sliceAngle / 2;
                  const color = SLICE_COLORS[index % SLICE_COLORS.length];
                  const isWinner = winner?.id === option.id && !spinning;
                  const labelPos = polarToCartesian(200, 200, 114, midAngle);

                  return (
                    <g key={option.id}>
                      <path
                        d={describeSlice(200, 200, 176, startAngle, endAngle)}
                        fill={color}
                        fillOpacity={winner && !isWinner ? 0.42 : 0.88}
                        stroke="#090b1a"
                        strokeWidth="2.5"
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        fill="#ffffff"
                        fontSize={fontSize}
                        fontWeight="700"
                        fontFamily="'Space Grotesk', 'Inter', sans-serif"
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={`rotate(${midAngle - 90} ${labelPos.x} ${labelPos.y})`}
                        style={{ textShadow: '0 2px 6px rgba(9, 11, 26, 0.85)' }}
                      >
                        {truncateLabel(option.name, maxLabelChars)}
                      </text>
                    </g>
                  );
                })
              )}
            </g>

            {/* Decorative rim pegs */}
            {uniqueOptions.map((option, index) => {
              const peg = polarToCartesian(200, 200, 181, index * sliceAngle + rotation);
              return (
                <circle
                  key={`peg-${option.id}`}
                  cx={peg.x}
                  cy={peg.y}
                  r="3.2"
                  fill="#ffffff"
                  fillOpacity="0.85"
                />
              );
            })}

            <circle cx="200" cy="200" r="38" fill="#090b1a" stroke="rgba(255,255,255,0.22)" strokeWidth="3" />
            <circle cx="200" cy="200" r="30" fill="url(#wheelHub)" />
            <text
              x="200"
              y="201"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#ffffff"
              fontSize="11"
              fontWeight="700"
              fontFamily="'Space Grotesk', sans-serif"
              letterSpacing="0.06em"
            >
              SYNC
            </text>
          </svg>
        </div>

        <div className="wheel-stage__status">
          <CelebrationBurst active={celebrating} />
          {spinning ? (
            <div className="wheel-result-card">
              <span className="eyebrow"><Sparkles size={14} /> Spinning...</span>
              <h3>Choosing from {count} eligible picks</h3>
              <p>Smooth deceleration in progress — every option on the wheel has an equal chance.</p>
            </div>
          ) : winner ? (
            <div className="wheel-result-card wheel-result-card--winner">
              <span className="eyebrow"><Sparkles size={14} /> Wheel Landed!</span>
              <div className="wheel-result-card__preview">
                <img src={winner.image} alt={winner.name} />
                <div>
                  <h3>{winner.name}</h3>
                  <p>{winner.description}</p>
                </div>
              </div>
              <div className="wheel-result-card__actions">
                <button type="button" className="btn btn--primary" onClick={() => onConfirmWinner(winner)}>
                  View Final Decision <Sparkles size={16} />
                </button>
                <button type="button" className="btn btn--ghost" onClick={spin}>
                  <RotateCw size={16} /> Spin Again
                </button>
              </div>
            </div>
          ) : (
            <div className="wheel-result-card">
              <span className="eyebrow"><Sparkles size={14} /> Ready to spin</span>
              <h3>No common matches found</h3>
              <p>All {count} unique selections are loaded onto the wheel with zero duplicates.</p>
              <div className="wheel-result-card__actions">
                <button type="button" className="btn btn--primary btn--lg" onClick={spin}>
                  <RotateCw size={17} /> Spin the Wheel
                </button>
              </div>
            </div>
          )}

          <div className="wheel-eligible">
            <span>Eligible options on wheel</span>
            <div className="insight-tags">
              {uniqueOptions.map((option) => (
                <span
                  key={option.id}
                  className={winner?.id === option.id && !spinning ? 'is-winner-tag' : ''}
                >
                  {option.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
