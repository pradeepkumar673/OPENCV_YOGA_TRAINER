import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

const LEAF_PALETTES = [
  { fill: '#467D49', vein: 'rgba(220, 231, 210, 0.45)' },
  { fill: '#2C5C36', vein: 'rgba(138, 156, 121, 0.48)' },
  { fill: '#6E8C58', vein: 'rgba(250, 247, 239, 0.4)' },
  { fill: '#78A364', vein: 'rgba(220, 231, 210, 0.42)' },
  { fill: '#365F43', vein: 'rgba(185, 161, 106, 0.36)' },
];

const SURFACE_SELECTOR = [
  '[role="listbox"]',
  '[role="menu"]',
  '[role="alert"]',
  '[role="dialog"]',
  'article',
  'main section[class*="rounded-"]',
  'main form[class*="rounded-"]',
  'main div[class*="rounded-"][class*="border"]',
].join(', ');

interface FreeLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  phase: number;
  flipFreq: number;
  paletteIdx: number;
  alpha: number;
  ignoreUntil: number;
}

interface LandedLeaf {
  relX: number;
  relY: number;
  size: number;
  angle: number;
  paletteIdx: number;
  phase: number;
  lastX: number;
  lastY: number;
}

interface TrackedSurface {
  el: Element;
  isDropdown: boolean;
}

interface SurfaceRect {
  el: Element;
  isDropdown: boolean;
  rect: DOMRect;
}

function lerpVal(current: number, target: number, factor: number): number {
  return current + (target - current) * Math.min(1, factor);
}

function isInsideSurfaceInterior(x: number, y: number, rects: SurfaceRect[]): boolean {
  for (let i = 0; i < rects.length; i += 1) {
    const surface = rects[i];
    if (!surface) continue;
    const r = surface.rect;
    if (x >= r.left - 1 && x <= r.right + 1 && y >= r.top + 1.5 && y <= r.bottom + 1) {
      return true;
    }
  }
  return false;
}

function drawLeafShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angle: number,
  flip: number,
  paletteIdx: number
): void {
  const palette = LEAF_PALETTES[paletteIdx % LEAF_PALETTES.length] ?? LEAF_PALETTES[0]!;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (typeof ctx.scale === 'function') {
    ctx.scale(1, Math.max(0.32, flip));
  }

  ctx.fillStyle = palette.fill;
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.12);
  ctx.bezierCurveTo(size * 0.72, -size * 0.36, size * 0.62, size * 0.66, 0, size * 1.14);
  ctx.bezierCurveTo(-size * 0.62, size * 0.66, -size * 0.72, -size * 0.36, 0, -size * 1.12);
  ctx.fill();

  ctx.strokeStyle = 'rgba(16, 39, 29, 0.22)';
  ctx.lineWidth = 0.55;
  ctx.stroke();

  // Central botanical rib and side veins
  ctx.strokeStyle = palette.vein;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.75);
  ctx.lineTo(0, size * 0.85);
  ctx.moveTo(0, -size * 0.15);
  ctx.lineTo(size * 0.28, -size * 0.38);
  ctx.moveTo(0, size * 0.22);
  ctx.lineTo(-size * 0.28, -size * 0.02);
  ctx.stroke();

  ctx.restore();
}

/**
 * Site-wide living forest leaves drifting from the top canopy across the screen,
 * physically landing & accumulating along the upper edges of cards, alerts, forms,
 * and open dropdown menus, syncing with scroll, and scattering when clicked.
 */
export function FallingLeaves() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    if (!ctx || typeof ctx.bezierCurveTo !== 'function' || typeof ctx.scale !== 'function') {
      return undefined;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const syncCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncCanvas();

    const getNavBottom = (): number => {
      const headerEl = document.querySelector('header');
      return headerEl ? Math.max(0, headerEl.getBoundingClientRect().bottom) : 64;
    };

    const getSurfaceBoxes = (): TrackedSurface[] => {
      const nodes = Array.from(document.querySelectorAll(SURFACE_SELECTOR));
      const nextBoxes: TrackedSurface[] = [];
      for (const el of nodes) {
        if (el.matches('button, a, input, select, textarea')) continue;

        const rect = el.getBoundingClientRect();
        const isDropdown =
          el.getAttribute('role') === 'listbox' || el.getAttribute('role') === 'menu';
        if (!isDropdown && el.parentElement?.closest(SURFACE_SELECTOR)) continue;
        const minW = isDropdown ? 110 : 160;
        const minH = isDropdown ? 42 : 44;
        if (rect.width < minW || rect.height < minH) continue;
        if (rect.bottom < 0 || rect.top > height) continue;

        nextBoxes.push({ el, isDropdown });
      }
      return nextBoxes;
    };

    const makeFreeLeaf = (
      fromEdge = false,
      idx = 0,
      existingRects: SurfaceRect[] = []
    ): FreeLeaf => {
      const depth = 0.4 + Math.random() * 0.75;
      let startX = width * (0.04 + Math.random() * 0.94);
      let startY = -14 - Math.random() * 52;

      if (!fromEdge) {
        const navFloor = getNavBottom() + 6;
        let placedOutsideBox = false;
        for (let attempt = 0; attempt < 14; attempt += 1) {
          const cx = Math.random() * width;
          const cy = navFloor + Math.random() * Math.max(60, height - navFloor);
          if (!isInsideSurfaceInterior(cx, cy, existingRects)) {
            startX = cx;
            startY = cy;
            placedOutsideBox = true;
            break;
          }
        }
        if (!placedOutsideBox) {
          startX = Math.random() * width;
          startY = -12 - Math.random() * 48;
        }
      }

      return {
        x: startX,
        y: startY,
        vx: -16 - Math.random() * 20,
        vy: 34 + depth * 32,
        size: 2.8 + depth * 1.4,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 2.0,
        phase: Math.random() * Math.PI * 2,
        flipFreq: 1.6 + Math.random() * 1.3,
        paletteIdx: idx % LEAF_PALETTES.length,
        alpha: 0.78 + Math.random() * 0.18,
        ignoreUntil: 0,
      };
    };

    const landedMap = new Map<Element, LandedLeaf[]>();
    const pointer = { x: -9999, y: -9999 };
    let trackedBoxes = getSurfaceBoxes();
    let lastSurfaceScan = 0;
    let lastScrollY = window.scrollY || 0;

    const initialRects: SurfaceRect[] = trackedBoxes.map(({ el, isDropdown }) => ({
      el,
      isDropdown,
      rect: el.getBoundingClientRect(),
    }));
    const baseCount = reducedMotion ? 12 : 34;
    const freeLeaves: FreeLeaf[] = Array.from({ length: baseCount }, (_, i) =>
      makeFreeLeaf(false, i, initialRects)
    );

    const refreshBoxes = () => {
      trackedBoxes = getSurfaceBoxes();

      for (const [hostEl, cluster] of Array.from(landedMap.entries())) {
        if (!document.contains(hostEl)) {
          for (const lp of cluster) {
            freeLeaves.push({
              x: lp.lastX ?? width * 0.5,
              y: lp.lastY ?? height * 0.3,
              vx: (Math.random() - 0.5) * 45,
              vy: 28 + Math.random() * 35,
              size: lp.size,
              angle: lp.angle,
              spin: (Math.random() - 0.5) * 3.5,
              phase: lp.phase,
              flipFreq: 2.5,
              paletteIdx: lp.paletteIdx,
              alpha: 0.88,
              ignoreUntil: performance.now() + 700,
            });
          }
          landedMap.delete(hostEl);
        }
      }
    };

    const scatterFromTarget = (el: Element | null, clickX: number, clickY: number, now: number) => {
      for (const [hostEl, cluster] of Array.from(landedMap.entries())) {
        const rect = hostEl.getBoundingClientRect();
        const isDirectHost =
          el !== null && (hostEl === el || hostEl.contains(el) || el.contains(hostEl));
        const remaining: LandedLeaf[] = [];

        for (const lp of cluster) {
          const px = rect.left + lp.relX;
          const py = rect.top + lp.relY;
          const dist = Math.hypot(px - clickX, py - clickY);

          if (isDirectHost || dist < 170) {
            const awayX = px >= clickX ? 1 : -1;
            freeLeaves.push({
              x: px,
              y: py,
              vx: awayX * (40 + Math.random() * 64) + (Math.random() - 0.5) * 32,
              vy: -45 - Math.random() * 55,
              size: lp.size,
              angle: lp.angle,
              spin: (Math.random() - 0.5) * 6.0,
              phase: lp.phase,
              flipFreq: 3.0,
              paletteIdx: lp.paletteIdx,
              alpha: 0.92,
              ignoreUntil: now + 950,
            });
          } else {
            remaining.push(lp);
          }
        }

        if (remaining.length === 0) {
          landedMap.delete(hostEl);
        } else {
          landedMap.set(hostEl, remaining);
        }
      }

      while (freeLeaves.length > 90) {
        freeLeaves.shift();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const onPointerDown = (e: PointerEvent) => {
      const targetEl = e.target instanceof Element ? e.target.closest(SURFACE_SELECTOR) : null;
      scatterFromTarget(targetEl, e.clientX, e.clientY, performance.now());
    };

    let dirtyBoxes = true;
    const onScrollOrDom = () => {
      dirtyBoxes = true;
    };

    const observer =
      typeof window.MutationObserver === 'function'
        ? new window.MutationObserver(() => {
            dirtyBoxes = true;
          })
        : null;
    if (observer && document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('resize', syncCanvas);
    window.addEventListener('scroll', onScrollOrDom, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });

    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - prev) / 1000));
      prev = now;
      const sec = now * 0.001;

      const currentScrollY = window.scrollY || 0;
      const scrollDelta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      if (dirtyBoxes || now - lastSurfaceScan > 250) {
        dirtyBoxes = false;
        lastSurfaceScan = now;
        refreshBoxes();
      }

      ctx.clearRect(0, 0, width, height);

      const navBottom = getNavBottom();
      const minLandingTop = Math.max(24, navBottom + 2);

      const liveRects: SurfaceRect[] = trackedBoxes.map(({ el, isDropdown }) => ({
        el,
        isDropdown,
        rect: el.getBoundingClientRect(),
      }));

      // 1. Falling green leaves drifting through world space & accumulating on boxes
      for (let i = 0; i < freeLeaves.length; i += 1) {
        const p = freeLeaves[i];
        if (!p) continue;
        if (!reducedMotion) {
          const prevY = p.y;
          const windX = Math.sin(sec * 0.85 + p.phase) * 24;
          p.x += (p.vx + windX) * dt;
          p.y += p.vy * dt - scrollDelta * 0.78;
          p.vy = lerpVal(p.vy, 52 + (i % 4) * 12, dt * 1.4);
          p.vx = lerpVal(p.vx, -18, dt * 0.9);
          p.angle += p.spin * dt;

          // Gentle pointer breeze
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1 && dist < 80) {
            const push = (1 - dist / 80) * 170 * dt;
            p.vx += (dx / dist) * push;
            p.vy += (dy / dist) * push * 0.4;
          }

          // Land & accumulate along the top border of cards, boxes & open dropdown menus
          if (p.vy > 0 && now > p.ignoreUntil) {
            let caught = false;
            for (let b = 0; b < liveRects.length; b += 1) {
              const surface = liveRects[b];
              if (!surface) continue;
              const { el, isDropdown, rect } = surface;
              if (rect.top < minLandingTop || rect.top > height - 20) continue;
              if (p.x < rect.left + 8 || p.x > rect.right - 8) continue;

              const crossedLedge =
                prevY <= rect.top + 10 && p.y >= rect.top - 4 && p.y <= rect.top + 18;
              if (!crossedLedge) continue;

              const cluster = landedMap.get(el) || [];
              const cap = isDropdown ? 12 : rect.width > 420 ? 24 : 16;
              if (cluster.length < cap) {
                const stackLayer = Math.min(3, Math.floor(cluster.length / 6));
                cluster.push({
                  relX: p.x - rect.left,
                  relY: -1.8 - stackLayer * 1.5 - Math.random() * 1.6,
                  size: p.size,
                  angle: (Math.random() - 0.5) * 0.78,
                  paletteIdx: p.paletteIdx,
                  phase: p.phase,
                  lastX: p.x,
                  lastY: rect.top,
                });
                landedMap.set(el, cluster);

                if (i < baseCount) {
                  Object.assign(p, makeFreeLeaf(true, i));
                } else {
                  freeLeaves.splice(i, 1);
                  i -= 1;
                }
                caught = true;
                break;
              }

              // Box rim is full: glide the leaf smoothly along the top edge toward the nearest corner
              // so it cascades into the gap between cards instead of disappearing behind the card
              const centerX = (rect.left + rect.right) * 0.5;
              const dir = p.x < centerX ? -1 : 1;
              p.y = rect.top - 2.4;
              p.vx = dir * Math.max(78, Math.abs(p.vx) + 42);
              p.vy = 10;
              p.angle += dir * 2.4 * dt;
            }
            if (caught) continue;
          }

          // Smoothly deflect any leaf already descending into a card's side edge into the gutter
          for (let b = 0; b < liveRects.length; b += 1) {
            const surface = liveRects[b];
            if (!surface) continue;
            const r = surface.rect;
            if (p.x >= r.left - 3 && p.x <= r.right + 3 && p.y >= r.top + 1 && p.y <= r.bottom) {
              const distLeft = Math.abs(p.x - r.left);
              const distRight = Math.abs(r.right - p.x);
              const exitDir = distLeft < distRight ? -1 : 1;
              p.x += exitDir * Math.min(18, 120 * dt);
              p.vx = exitDir * 68;
              break;
            }
          }

          // Recycle off-screen leaves cleanly
          if (p.y > height + 36) {
            if (i >= baseCount) {
              freeLeaves.splice(i, 1);
              i -= 1;
              continue;
            }
            Object.assign(p, makeFreeLeaf(true, i));
          } else if (p.y < -60) {
            p.y = -12;
          }
          if (p.x < -40) p.x = width + 25;
          if (p.x > width + 45) p.x = -25;
        }

        // Never obstruct sticky header controls; softly attenuate if briefly brushing a card edge
        if (p.y < navBottom - 2) {
          continue;
        }
        const insideCard = isInsideSurfaceInterior(p.x, p.y, liveRects);

        ctx.save();
        ctx.globalAlpha = insideCard ? p.alpha * 0.18 : p.alpha;
        const flip = 0.55 + 0.45 * Math.abs(Math.cos(sec * p.flipFreq + p.phase));
        drawLeafShape(ctx, p.x, p.y, p.size, p.angle, flip, p.paletteIdx);
        ctx.restore();
      }

      // 2. Render landed accumulated leaves locked 1:1 with each card/dropdown's top edge
      for (const [hostEl, cluster] of landedMap.entries()) {
        const rect = hostEl.getBoundingClientRect();
        if (rect.width < 40 || rect.bottom < 0 || rect.top > height) continue;
        if (rect.top < navBottom - 2) continue;

        for (const lp of cluster) {
          const px = rect.left + lp.relX;
          const py = rect.top + lp.relY;
          lp.lastX = px;
          lp.lastY = py;
          const sway = reducedMotion ? 0 : Math.sin(sec * 1.4 + lp.phase) * 0.06;

          ctx.save();
          ctx.globalAlpha = 0.92;
          drawLeafShape(ctx, px, py, lp.size, lp.angle + sway, 0.84, lp.paletteIdx);
          ctx.restore();
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    refreshBoxes();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', syncCanvas);
      window.removeEventListener('scroll', onScrollOrDom);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerDown, { capture: true });
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="falling-leaves-canvas"
      className="no-print pointer-events-none fixed inset-0 z-30 block h-full w-full select-none"
    />
  );
}
