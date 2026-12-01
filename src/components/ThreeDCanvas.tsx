import { useEffect, useRef } from 'react';

interface ThreeDCanvasProps {
  variant?: 'landing' | 'app';
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface StarParticle {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  size: number;
  color: string;
  twinkleSpeed: number;
  twinklePhase: number;
}

interface FloatingShape3D {
  type: 'icosahedron' | 'cube' | 'octahedron' | 'ring' | 'torus';
  center: Point3D;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  color: string;
  wireframe: boolean;
  vertices: Point3D[];
  edges: [number, number][];
  faces: number[][];
}

interface EnergyWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  color: string;
}

export function ThreeDCanvas({ variant = 'app' }: ThreeDCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Mouse and scroll parallax physics
    const targetMouse = { x: width / 2, y: height / 2 };
    const smoothedMouse = { x: width / 2, y: height / 2 };
    let scrollY = window.scrollY || 0;
    let smoothedScrollY = scrollY;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      targetMouse.x = e.clientX;
      targetMouse.y = e.clientY;
    };

    const handleScroll = () => {
      scrollY = window.scrollY || 0;
    };

    // Waves triggered on click anywhere
    const energyWaves: EnergyWave[] = [];
    const handleClick = (e: MouseEvent) => {
      const colors = ['#24b8ff', '#8155ff', '#f04486', '#38e0a4'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      energyWaves.push({
        x: e.clientX,
        y: e.clientY,
        radius: 5,
        maxRadius: Math.max(width, height) * 0.45,
        opacity: 0.8,
        color,
      });
      if (energyWaves.length > 8) energyWaves.shift();
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('click', handleClick, { passive: true });

    // Generate 3D Polyhedra
    function createIcosahedron(size: number): { vertices: Point3D[]; edges: [number, number][]; faces: number[][] } {
      const phi = (1 + Math.sqrt(5)) / 2;
      const v: Point3D[] = [
        { x: -1, y: phi, z: 0 },
        { x: 1, y: phi, z: 0 },
        { x: -1, y: -phi, z: 0 },
        { x: 1, y: -phi, z: 0 },
        { x: 0, y: -1, z: phi },
        { x: 0, y: 1, z: phi },
        { x: 0, y: -1, z: -phi },
        { x: 0, y: 1, z: -phi },
        { x: phi, y: 0, z: -1 },
        { x: phi, y: 0, z: 1 },
        { x: -phi, y: 0, z: -1 },
        { x: -phi, y: 0, z: 1 },
      ];

      // Normalize and scale
      const vertices = v.map((p) => {
        const len = Math.hypot(p.x, p.y, p.z);
        return { x: (p.x / len) * size, y: (p.y / len) * size, z: (p.z / len) * size };
      });

      const faces: number[][] = [
        [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
        [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
        [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
        [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
      ];

      const edgeSet = new Set<string>();
      const edges: [number, number][] = [];
      faces.forEach((face) => {
        for (let i = 0; i < face.length; i++) {
          const a = face[i];
          const b = face[(i + 1) % face.length];
          const key = a < b ? `${a}_${b}` : `${b}_${a}`;
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            edges.push([a, b]);
          }
        }
      });

      return { vertices, edges, faces };
    }

    function createCube(size: number): { vertices: Point3D[]; edges: [number, number][]; faces: number[][] } {
      const s = size / 2;
      const vertices: Point3D[] = [
        { x: -s, y: -s, z: -s },
        { x: s, y: -s, z: -s },
        { x: s, y: s, z: -s },
        { x: -s, y: s, z: -s },
        { x: -s, y: -s, z: s },
        { x: s, y: -s, z: s },
        { x: s, y: s, z: s },
        { x: -s, y: s, z: s },
      ];
      const edges: [number, number][] = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      const faces: number[][] = [
        [0, 1, 2, 3],
        [5, 4, 7, 6],
        [4, 0, 3, 7],
        [1, 5, 6, 2],
        [4, 5, 1, 0],
        [3, 2, 6, 7],
      ];
      return { vertices, edges, faces };
    }

    function createOctahedron(size: number): { vertices: Point3D[]; edges: [number, number][]; faces: number[][] } {
      const s = size;
      const vertices: Point3D[] = [
        { x: s, y: 0, z: 0 },
        { x: -s, y: 0, z: 0 },
        { x: 0, y: s, z: 0 },
        { x: 0, y: -s, z: 0 },
        { x: 0, y: 0, z: s },
        { x: 0, y: 0, z: -s },
      ];
      const edges: [number, number][] = [
        [0, 2], [2, 1], [1, 3], [3, 0],
        [0, 4], [2, 4], [1, 4], [3, 4],
        [0, 5], [2, 5], [1, 5], [3, 5],
      ];
      const faces: number[][] = [
        [0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4],
        [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5],
      ];
      return { vertices, edges, faces };
    }

    function createRing(radius: number, segments = 24): { vertices: Point3D[]; edges: [number, number][]; faces: number[][] } {
      const vertices: Point3D[] = [];
      const edges: [number, number][] = [];
      for (let i = 0; i < segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        vertices.push({
          x: Math.cos(theta) * radius,
          y: Math.sin(theta) * radius,
          z: 0,
        });
        edges.push([i, (i + 1) % segments]);
      }
      return { vertices, edges, faces: [] };
    }

    // Build Shape Entities
    const shapeConfigs = [
      { type: 'icosahedron' as const, center: { x: -380, y: -220, z: 120 }, size: 105, color: '#8155ff' },
      { type: 'cube' as const, center: { x: 420, y: -160, z: -80 }, size: 90, color: '#24b8ff' },
      { type: 'octahedron' as const, center: { x: -440, y: 260, z: 40 }, size: 85, color: '#f04486' },
      { type: 'icosahedron' as const, center: { x: 380, y: 280, z: 180 }, size: 110, color: '#38e0a4' },
      { type: 'ring' as const, center: { x: -260, y: 40, z: -160 }, size: 130, color: '#8155ff' },
      { type: 'ring' as const, center: { x: 300, y: -60, z: -140 }, size: 140, color: '#24b8ff' },
      { type: 'octahedron' as const, center: { x: 0, y: -320, z: -60 }, size: 70, color: '#ff8547' },
      { type: 'cube' as const, center: { x: -60, y: 380, z: -100 }, size: 75, color: '#8155ff' },
    ];

    const shapes: FloatingShape3D[] = shapeConfigs.map((cfg) => {
      let geo: { vertices: Point3D[]; edges: [number, number][]; faces: number[][] };
      if (cfg.type === 'icosahedron') geo = createIcosahedron(cfg.size);
      else if (cfg.type === 'cube') geo = createCube(cfg.size);
      else if (cfg.type === 'octahedron') geo = createOctahedron(cfg.size);
      else geo = createRing(cfg.size);

      return {
        type: cfg.type,
        center: { ...cfg.center },
        size: cfg.size,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 0.008,
        vry: (Math.random() - 0.5) * 0.012,
        vrz: (Math.random() - 0.5) * 0.006,
        color: cfg.color,
        wireframe: true,
        vertices: geo.vertices,
        edges: geo.edges,
        faces: geo.faces,
      };
    });

    // Particle field
    const particleCount = variant === 'landing' ? 120 : 80;
    const particles: StarParticle[] = [];
    const colorPalette = ['#24b8ff', '#8155ff', '#f04486', '#38e0a4', '#ffffff', '#9bb4ff'];

    for (let i = 0; i < particleCount; i++) {
      const bx = (Math.random() - 0.5) * 1800;
      const by = (Math.random() - 0.5) * 1600;
      const bz = (Math.random() - 0.5) * 1000;
      particles.push({
        x: bx,
        y: by,
        z: bz,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        size: Math.random() * 2.2 + 0.8,
        color: colorPalette[Math.floor(Math.random() * colorPalette.length)],
        twinkleSpeed: Math.random() * 0.03 + 0.01,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }

    // 3D rotation math helper
    function rotatePoint(p: Point3D, rx: number, ry: number, rz: number): Point3D {
      // Rotate X
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y1 = p.y * cosX - p.z * sinX;
      const z1 = p.y * sinX + p.z * cosX;

      // Rotate Y
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x2 = p.x * cosY + z1 * sinY;
      const z2 = -p.x * sinY + z1 * cosY;

      // Rotate Z
      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      const x3 = x2 * cosZ - y1 * sinZ;
      const y3 = x2 * sinZ + y1 * cosZ;

      return { x: x3, y: y3, z: z2 };
    }

    const cameraFov = 680;
    let time = 0;

    const render = () => {
      time += 0.016;

      // Smooth mouse easing
      smoothedMouse.x += (targetMouse.x - smoothedMouse.x) * 0.06;
      smoothedMouse.y += (targetMouse.y - smoothedMouse.y) * 0.06;

      // Smooth scroll parallax
      smoothedScrollY += (scrollY - smoothedScrollY) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const centerX = width / 2;
      const centerY = height / 2;

      // Parallax rotation of entire world relative to center and scroll
      const worldTiltX = ((smoothedMouse.y - centerY) / height) * 0.22 - (smoothedScrollY * 0.0003);
      const worldTiltY = ((smoothedMouse.x - centerX) / width) * 0.26;
      const scrollOffset = (smoothedScrollY * 0.35) % 800;

      // 1. Draw 3D interactive click energy shockwaves
      for (let i = energyWaves.length - 1; i >= 0; i--) {
        const wave = energyWaves[i];
        wave.radius += 8;
        wave.opacity *= 0.96;

        ctx.save();
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = Math.max(0, wave.opacity);
        ctx.shadowColor = wave.color;
        ctx.shadowBlur = 24;
        ctx.stroke();
        ctx.restore();

        if (wave.radius > wave.maxRadius || wave.opacity < 0.02) {
          energyWaves.splice(i, 1);
        }
      }

      // 2. Render 3D Constellation / Particle Field
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Float motion
        const floatY = Math.sin(time + p.twinklePhase) * 12;
        const floatX = Math.cos(time * 0.8 + p.twinklePhase) * 8;

        // Apply world tilt to particle
        const rawPt: Point3D = {
          x: p.baseX + floatX,
          y: p.baseY + floatY - scrollOffset,
          z: p.baseZ,
        };

        const rotatedPt = rotatePoint(rawPt, worldTiltX * 0.5, worldTiltY * 0.5, 0);

        // Perspective projection
        const depth = cameraFov + rotatedPt.z;
        if (depth <= 40) continue;

        const scale = cameraFov / depth;
        const screenX = centerX + rotatedPt.x * scale;
        const screenY = centerY + rotatedPt.y * scale;

        // Opacity with twinkling
        const twinkle = 0.45 + 0.55 * Math.sin(time * 3 * p.twinkleSpeed + p.twinklePhase);
        const alpha = Math.min(1, Math.max(0.1, (scale * 0.8) * twinkle));

        ctx.save();
        ctx.beginPath();
        ctx.arc(screenX, screenY, Math.max(0.6, p.size * scale), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.85;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.size > 2 ? 10 : 4;
        ctx.fill();
        ctx.restore();
      }

      // 3. Render 3D Floating Wireframe & Glass Polyhedra
      shapes.forEach((shape) => {
        // Continuous rotation
        shape.rx += shape.vrx;
        shape.ry += shape.vry;
        shape.rz += shape.vrz;

        // Additional sway with scroll
        const floatOffset = Math.sin(time * 1.2 + shape.center.x) * 18;
        const shapeScroll = -smoothedScrollY * 0.22;

        const transformedCenter: Point3D = {
          x: shape.center.x,
          y: shape.center.y + floatOffset + shapeScroll,
          z: shape.center.z,
        };

        // Rotate center with world tilt
        const worldCenter = rotatePoint(transformedCenter, worldTiltX, worldTiltY, 0);

        // Project vertices
        const projectedVertices: { x: number; y: number; z: number; scale: number }[] = [];

        for (let i = 0; i < shape.vertices.length; i++) {
          const localRotated = rotatePoint(shape.vertices[i], shape.rx, shape.ry, shape.rz);
          const worldPoint: Point3D = {
            x: worldCenter.x + localRotated.x,
            y: worldCenter.y + localRotated.y,
            z: worldCenter.z + localRotated.z,
          };

          const depth = cameraFov + worldPoint.z;
          if (depth <= 30) {
            projectedVertices.push({ x: -9999, y: -9999, z: -9999, scale: 0 });
            continue;
          }

          const scale = cameraFov / depth;
          projectedVertices.push({
            x: centerX + worldPoint.x * scale,
            y: centerY + worldPoint.y * scale,
            z: worldPoint.z,
            scale,
          });
        }

        // Draw translucent faces if any (gives glowing 3D crystal depth)
        if (shape.faces.length > 0) {
          ctx.save();
          shape.faces.forEach((face) => {
            const pts = face.map((idx) => projectedVertices[idx]);
            if (pts.some((p) => p.scale <= 0)) return;

            // Simple backface normal test
            const v0 = pts[0];
            const v1 = pts[1];
            const v2 = pts[2];
            const crossZ = (v1.x - v0.x) * (v2.y - v0.y) - (v1.y - v0.y) * (v2.x - v0.x);

            ctx.beginPath();
            ctx.moveTo(v0.x, v0.y);
            for (let i = 1; i < pts.length; i++) {
              ctx.lineTo(pts[i].x, pts[i].y);
            }
            ctx.closePath();

            // Front faces brighter than back faces
            const faceAlpha = crossZ > 0 ? 0.055 : 0.02;
            ctx.fillStyle = shape.color;
            ctx.globalAlpha = faceAlpha;
            ctx.fill();
          });
          ctx.restore();
        }

        // Draw glowing wireframe edges
        ctx.save();
        shape.edges.forEach(([i1, i2]) => {
          const p1 = projectedVertices[i1];
          const p2 = projectedVertices[i2];
          if (!p1 || !p2 || p1.scale <= 0 || p2.scale <= 0) return;

          const avgScale = (p1.scale + p2.scale) / 2;
          const alpha = Math.min(0.85, Math.max(0.12, avgScale * 0.45));

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = shape.color;
          ctx.lineWidth = Math.max(1, 1.6 * avgScale);
          ctx.globalAlpha = alpha;
          ctx.shadowColor = shape.color;
          ctx.shadowBlur = 12 * avgScale;
          ctx.stroke();
        });
        ctx.restore();

        // Draw node vertices
        ctx.save();
        projectedVertices.forEach((p) => {
          if (p.scale <= 0) return;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1.5, 3 * p.scale), 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = Math.min(0.95, p.scale * 0.8);
          ctx.shadowColor = shape.color;
          ctx.shadowBlur = 10;
          ctx.fill();
        });
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('click', handleClick);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className="three-d-canvas"
      aria-hidden="true"
    />
  );
}
