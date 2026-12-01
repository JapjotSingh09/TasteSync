import { useEffect, useRef } from 'react';

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  shape: 'circle' | 'square' | 'star';
  rotation: number;
  vRot: number;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  color: string;
}

const PALETTE = [
  '#24b8ff',
  '#8155ff',
  '#f04486',
  '#ff8547',
  '#38e0a4',
  '#ffffff',
  '#c7d3f5',
];

export function ClickEffects() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const handlePointerDown = (e: MouseEvent) => {
      // Create vibrant 3D particle burst
      const count = 18 + Math.floor(Math.random() * 12);
      const newParticles: Particle[] = [];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = Math.random() * 6.5 + 2.5;
        const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        const shapeType: 'circle' | 'square' | 'star' =
          i % 3 === 0 ? 'star' : i % 3 === 1 ? 'square' : 'circle';

        newParticles.push({
          id: nextId.current++,
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2, // slight lift
          size: Math.random() * 4.5 + 2.5,
          color,
          alpha: 1,
          decay: Math.random() * 0.024 + 0.016,
          shape: shapeType,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
        });
      }

      particlesRef.current.push(...newParticles);

      // Create expanding 3D Shockwave ring
      const rippleColor = PALETTE[Math.floor(Math.random() * 4)];
      ripplesRef.current.push({
        id: nextId.current++,
        x: e.clientX,
        y: e.clientY,
        radius: 6,
        maxRadius: 85 + Math.random() * 40,
        opacity: 0.9,
        color: rippleColor,
      });

      // Secondary shockwave
      ripplesRef.current.push({
        id: nextId.current++,
        x: e.clientX,
        y: e.clientY,
        radius: 2,
        maxRadius: 130 + Math.random() * 40,
        opacity: 0.5,
        color: '#ffffff',
      });
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    const drawStar = (
      context: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      spikes: number,
      outerRadius: number,
      innerRadius: number
    ) => {
      let rot = (Math.PI / 2) * 3;
      let x = cx;
      let y = cy;
      const step = Math.PI / spikes;

      context.beginPath();
      context.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        context.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        context.lineTo(x, y);
        rot += step;
      }
      context.lineTo(cx, cy - outerRadius);
      context.closePath();
    };

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Draw shockwave ripples
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.14 + 1.2;
        r.opacity *= 0.91;

        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1, 3.5 * r.opacity);
        ctx.globalAlpha = Math.max(0, r.opacity);
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 18;
        ctx.stroke();
        ctx.restore();

        if (r.opacity < 0.015 || r.radius >= r.maxRadius - 2) {
          ripples.splice(i, 1);
        }
      }

      // 2. Draw flying 3D burst particles
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12; // gravity
        p.vx *= 0.98; // air resistance
        p.rotation += p.vRot;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'square') {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else {
          drawStar(ctx, 0, 0, 4, p.size * 1.4, p.size * 0.6);
          ctx.fill();
        }

        ctx.restore();
      }

      animId = requestAnimationFrame(loop);
    };

    loop();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="click-effects-canvas"
      aria-hidden="true"
    />
  );
}
