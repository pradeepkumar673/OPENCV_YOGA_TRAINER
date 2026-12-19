import { useEffect, useRef, type RefObject } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

interface BladePalette {
  base: string;
  tip: string;
  width: number;
  layer: number;
}

const BLADE_PALETTES: BladePalette[] = [
  { base: '#10271D', tip: '#294C36', width: 3.1, layer: 0 },
  { base: '#153023', tip: '#365F43', width: 2.7, layer: 0 },
  { base: '#183629', tip: '#4E744B', width: 2.5, layer: 1 },
  { base: '#214532', tip: '#6E8C58', width: 2.2, layer: 1 },
  { base: '#294C36', tip: '#8A9C79', width: 1.9, layer: 2 },
  { base: '#30543B', tip: '#B9A16A', width: 1.7, layer: 2 },
];

interface GrassBlade {
  x: number;
  height: number;
  baseLean: number;
  angle: number;
  velocity: number;
  stiffness: number;
  damping: number;
  phase: number;
  freq: number;
  palette: BladePalette;
  hasWildflower: boolean;
  petalTone: string;
  tipPos?: { tipX: number; tipY: number };
}

interface Butterfly {
  anchorX: number;
  anchorY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  wingSpeed: number;
  color: string;
  trim: string;
}

export interface InteractiveFooterGrassProps {
  containerRef?: RefObject<HTMLElement | null>;
  className?: string;
}

/**
 * Interactive woodland meadow grass strip anchored along the footer floor.
 * Blades sway continuously in a gentle forest breeze, part smoothly away from the cursor,
 * and host tiny fluttering sage and antique-gold butterflies.
 */
export function InteractiveFooterGrass({
  containerRef,
  className = '',
}: InteractiveFooterGrassProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx || typeof ctx.fillRect !== 'function' || typeof ctx.beginPath !== 'function') {
      return undefined;
    }

    let animationId = 0;
    let width = 0;
    let height = 0;
    let blades: GrassBlade[] = [];
    let blossoms: GrassBlade[] = [];
    let butterflies: Butterfly[] = [];

    const pointer = {
      active: false,
      x: -999,
      y: -999,
      vx: 0,
    };

    function seedMeadow() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(320, rect.width || canvas.clientWidth || 1280);
      height = Math.max(96, rect.height || canvas.clientHeight || 116);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      let seed = 4729;
      const nextRand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const spacing = width < 640 ? 6 : 5;
      const bladeCount = Math.ceil(width / spacing) + 8;
      blades = [];

      for (let i = 0; i < bladeCount; i += 1) {
        const style =
          BLADE_PALETTES[Math.floor(nextRand() * BLADE_PALETTES.length)] ?? BLADE_PALETTES[0]!;
        const baseX = i * spacing + (nextRand() - 0.5) * 4;
        const heightMin = style.layer === 0 ? 44 : style.layer === 1 ? 36 : 26;
        const heightSpan = style.layer === 0 ? 44 : style.layer === 1 ? 42 : 34;
        blades.push({
          x: baseX,
          height: heightMin + nextRand() * heightSpan,
          baseLean: (nextRand() - 0.5) * 14,
          angle: 0,
          velocity: 0,
          stiffness: 0.08 + nextRand() * 0.05,
          damping: 0.82 + nextRand() * 0.06,
          phase: nextRand() * Math.PI * 2,
          freq: 0.9 + nextRand() * 0.7,
          palette: style,
          hasWildflower: nextRand() > 0.945 && style.layer >= 1,
          petalTone: nextRand() > 0.35 ? '#FAF7EF' : '#B9A16A',
        });
      }

      blossoms = blades.filter((b) => b.hasWildflower);

      const butterflyCount = width < 520 ? 2 : 3;
      butterflies = Array.from({ length: butterflyCount }, (_, idx) => ({
        anchorX: width * (0.2 + idx * 0.3),
        anchorY: height * (0.26 + (idx % 2) * 0.14),
        x: width * (0.2 + idx * 0.3),
        y: height * (0.26 + (idx % 2) * 0.14),
        vx: 0,
        vy: 0,
        phase: idx * 2.1,
        wingSpeed: 0.22 + idx * 0.04,
        color: idx === 1 ? '#B9A16A' : '#8A9C79',
        trim: '#FAF7EF',
      }));
    }

    function drawBlade(blade: GrassBlade): { tipX: number; tipY: number } {
      if (!ctx) return { tipX: blade.x, tipY: height };
      const baseY = height + 2;
      const swayOffset = blade.baseLean + blade.angle;
      const ctrlX = blade.x + swayOffset * 0.38;
      const ctrlY = baseY - blade.height * 0.54;
      const tipX = blade.x + swayOffset;
      const tipY = baseY - blade.height;
      const halfW = blade.palette.width;

      if (typeof ctx.createLinearGradient === 'function') {
        const grad = ctx.createLinearGradient(blade.x, baseY, tipX, tipY);
        grad.addColorStop(0, blade.palette.base);
        grad.addColorStop(1, blade.palette.tip);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = blade.palette.tip;
      }

      ctx.beginPath();
      ctx.moveTo(blade.x - halfW, baseY);
      if (typeof ctx.quadraticCurveTo === 'function') {
        ctx.quadraticCurveTo(ctrlX - halfW * 0.35, ctrlY, tipX, tipY);
        ctx.quadraticCurveTo(ctrlX + halfW * 0.45, ctrlY, blade.x + halfW, baseY);
      } else {
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(blade.x + halfW, baseY);
      }
      ctx.closePath();
      ctx.fill();

      return { tipX, tipY };
    }

    function drawWildflowerHead(tipX: number, tipY: number, tone: string) {
      if (!ctx || typeof ctx.ellipse !== 'function') return;
      ctx.save();
      ctx.translate(tipX, tipY);
      for (let p = 0; p < 5; p += 1) {
        const theta = (p * Math.PI * 2) / 5;
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.ellipse(Math.cos(theta) * 2.4, Math.sin(theta) * 2.4, 2.2, 1.4, theta, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#B9A16A';
      ctx.beginPath();
      ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawButterfly(b: Butterfly, timeSec: number) {
      if (!ctx || typeof ctx.ellipse !== 'function') return;
      const flap = 0.28 + Math.abs(Math.cos(timeSec * b.wingSpeed * 28 + b.phase)) * 0.72;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.sin(timeSec * 1.8 + b.phase) * 0.22);

      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir * flap, 1);
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#10271D';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(3.6, -1.6, 4.2, 2.7, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = b.trim;
        ctx.beginPath();
        ctx.ellipse(2.8, 2.1, 3.1, 2.0, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = '#10271D';
      ctx.fillRect(-0.6, -3.2, 1.2, 6.4);
      ctx.restore();
    }

    function stepAndRender(timeMs: number, animate: boolean) {
      if (!ctx) return;
      const timeSec = timeMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      if (typeof ctx.createLinearGradient === 'function') {
        const floorGrad = ctx.createLinearGradient(0, height - 20, 0, height);
        floorGrad.addColorStop(0, 'rgba(16, 39, 29, 0)');
        floorGrad.addColorStop(1, '#0A1A13');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, height - 20, width, 20);
      }

      for (let layer = 0; layer <= 2; layer += 1) {
        for (let idx = 0; idx < blades.length; idx += 1) {
          const blade = blades[idx];
          if (!blade || blade.palette.layer !== layer) continue;

          if (animate) {
            const wind =
              Math.sin(timeSec * 1.45 * blade.freq + blade.x * 0.018 + blade.phase) * 7.5;
            let cursorPush = 0;

            if (pointer.active) {
              const dx = blade.x - pointer.x;
              const tipBaseY = height - blade.height * 0.55;
              const dy = tipBaseY - pointer.y;
              const dist = Math.hypot(dx, dy);
              const influenceRadius = 115;

              if (dist < influenceRadius) {
                const strength = (1 - dist / influenceRadius) ** 1.45;
                const sign = dx === 0 ? (pointer.vx >= 0 ? 1 : -1) : Math.sign(dx);
                cursorPush =
                  sign * strength * 42 + Math.max(-16, Math.min(16, pointer.vx * 0.55)) * strength;
              }
            }

            const targetAngle = wind + cursorPush;
            const springForce = (targetAngle - blade.angle) * blade.stiffness;
            blade.velocity = (blade.velocity + springForce) * blade.damping;
            blade.angle += blade.velocity;
          }

          const tip = drawBlade(blade);
          if (blade.hasWildflower) {
            blade.tipPos = tip;
          }
        }
      }

      for (let i = 0; i < blossoms.length; i += 1) {
        const b = blossoms[i];
        if (b?.tipPos) {
          drawWildflowerHead(b.tipPos.tipX, b.tipPos.tipY, b.petalTone);
        }
      }

      for (let i = 0; i < butterflies.length; i += 1) {
        const b = butterflies[i];
        if (!b) continue;
        if (animate) {
          const orbitX = b.anchorX + Math.sin(timeSec * 0.7 + b.phase) * 38;
          const orbitY = b.anchorY + Math.cos(timeSec * 1.15 + b.phase) * 14;

          if (pointer.active) {
            const dx = b.x - pointer.x;
            const dy = b.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 110 && dist > 1) {
              const flee = ((110 - dist) / 110) * 2.4;
              b.vx += (dx / dist) * flee;
              b.vy += ((dy - 14) / dist) * flee;
            }
          }

          b.vx = (b.vx + (orbitX - b.x) * 0.025) * 0.9;
          b.vy = (b.vy + (orbitY - b.y) * 0.03) * 0.9;
          b.x += b.vx;
          b.y += b.vy;
        }
        drawButterfly(b, timeSec);
      }

      pointer.vx *= 0.78;
    }

    seedMeadow();
    stepAndRender(0, false);

    const hostEl = containerRef?.current || canvas.parentElement;

    const updatePointerFromClient = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const localX = clientX - rect.left;
      const localY = clientY - rect.top;
      if (localY >= -160 && localY <= rect.height + 24 && localX >= 0 && localX <= rect.width) {
        pointer.vx = localX - (pointer.active ? pointer.x : localX);
        pointer.x = localX;
        pointer.y = Math.max(0, localY);
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => updatePointerFromClient(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches && e.touches[0]) {
        updatePointerFromClient(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onResize = () => {
      seedMeadow();
      if (reducedMotion) stepAndRender(0, false);
    };

    window.addEventListener('resize', onResize);
    if (hostEl && !reducedMotion) {
      hostEl.addEventListener('pointermove', onPointerMove as EventListener, { passive: true });
      hostEl.addEventListener('touchmove', onTouchMove as EventListener, { passive: true });
      hostEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    if (!reducedMotion) {
      let paused = document.hidden;
      const tick = (now: number) => {
        if (!paused) {
          stepAndRender(now, true);
          animationId = window.requestAnimationFrame(tick);
        }
      };
      const onVisibilityChange = () => {
        paused = document.hidden;
        if (!paused) {
          animationId = window.requestAnimationFrame(tick);
        } else if (animationId) {
          window.cancelAnimationFrame(animationId);
          animationId = 0;
        }
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      if (!paused) {
        animationId = window.requestAnimationFrame(tick);
      }

      return () => {
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('resize', onResize);
        if (hostEl) {
          hostEl.removeEventListener('pointermove', onPointerMove as EventListener);
          hostEl.removeEventListener('touchmove', onTouchMove as EventListener);
          hostEl.removeEventListener('pointerleave', onPointerLeave);
        }
        if (animationId) window.cancelAnimationFrame(animationId);
      };
    }

    return () => {
      window.removeEventListener('resize', onResize);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, [containerRef, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      data-testid="footer-interactive-grass"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 overflow-hidden select-none sm:h-32 ${className}`}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
