import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { fetchApiHealth } from '../../api/health';
import commanderCrestLogo from '../../assets/commander-crest-logo.png';
import { SHRINE_INTRO_CONFIG, ToriiIntroContext } from './toriiIntroContext.js';
import {
  MirroredHorizonCurves,
  MonumentalToriiTemple,
  ShrineMaidenHero,
} from './ToriiShrineArtwork.jsx';

const INTRO_SESSION_KEY = 'gip_torii_intro_done';
const SANCTUARY_INTRO_SESSION_KEY = 'yoga_sanctuary_intro_done';

function shouldShowInitialIntro() {
  if (typeof window === 'undefined') return false;
  if (import.meta.env.MODE === 'test') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('intro') === '1') return true;
    if (typeof navigator !== 'undefined' && navigator.webdriver === true) return false;
    if (window.location.pathname !== '/') return false;
    return (
      window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1' &&
      window.sessionStorage.getItem(SANCTUARY_INTRO_SESSION_KEY) !== '1'
    );
  } catch {
    return false;
  }
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixRgb(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

/**
 * Generates an organic weathered sumi-e paper distress texture echoing the crimson/cobalt
 * textured left and right panels of e:\Downloads\intro.mp4.
 */
function buildOrganicGrungeTexture() {
  if (typeof document === 'undefined') return null;
  const w = 480;
  const h = 270;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx || typeof octx.createImageData !== 'function') return null;

  const img = octx.createImageData(w, h);
  const data = img.data;

  let s = 9187;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = (y * w + x) * 4;
      const speck = rand();
      data[idx] = 4;
      data[idx + 1] = 2;
      data[idx + 2] = 4;
      data[idx + 3] = speck > 0.65 ? Math.round((speck - 0.65) * 290) : 0;
    }
  }
  octx.putImageData(img, 0, 0);

  // Horizontal weathered ink scrapes & dense charcoal borders
  for (let i = 0; i < 780; i += 1) {
    const isLeft = rand() < 0.5;
    const x = isLeft ? rand() * (w * 0.42) : w * (0.58 + rand() * 0.42);
    const y = rand() * h;
    const bw = 8 + rand() * 54;
    const bh = 0.9 + rand() * 2.8;
    octx.fillStyle = `rgba(2, 1, 3, ${(0.18 + rand() * 0.48).toFixed(2)})`;
    octx.fillRect(x - bw / 2, y, bw, bh);
  }

  for (let i = 0; i < 68; i += 1) {
    const cx = rand() < 0.5 ? rand() * w * 0.36 : w * (0.64 + rand() * 0.36);
    const cy = rand() * h;
    const r = 20 + rand() * 68;
    const g = octx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0, `rgba(2, 1, 3, ${(0.34 + rand() * 0.44).toFixed(2)})`);
    g.addColorStop(1, 'rgba(2, 1, 3, 0)');
    octx.fillStyle = g;
    octx.beginPath();
    octx.arc(cx, cy, r, 0, Math.PI * 2);
    octx.fill();
  }

  return off;
}

function buildInkStreakTexture() {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 256;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');
  if (!octx || typeof octx.createRadialGradient !== 'function') return null;

  let s = 31337;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // High-contrast woodblock ink fibers & glowing wind highlight streaks for visible flowing motion
  for (let i = 0; i < 480; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const bw = 24 + rand() * 110;
    const bh = 1.0 + rand() * 2.6;
    const isLight = i % 5 === 0;
    octx.fillStyle = isLight
      ? `rgba(250, 246, 236, ${(0.08 + rand() * 0.14).toFixed(2)})`
      : `rgba(2, 1, 3, ${(0.22 + rand() * 0.42).toFixed(2)})`;
    octx.fillRect(x, y, bw, bh);
    if (x + bw > w) {
      octx.fillRect(x - w, y, bw, bh);
    }
  }

  for (let i = 0; i < 42; i += 1) {
    const cx = rand() * w;
    const cy = rand() * h;
    const r = 28 + rand() * 68;
    const alphaCenter = (0.28 + rand() * 0.34).toFixed(2);
    for (const offsetX of [-w, 0, w]) {
      const rx = cx + offsetX;
      if (rx + r < 0 || rx - r > w) continue;
      const g = octx.createRadialGradient(rx, cy, 2, rx, cy, r);
      g.addColorStop(0, `rgba(2, 1, 4, ${alphaCenter})`);
      g.addColorStop(1, 'rgba(2, 1, 4, 0)');
      octx.fillStyle = g;
      octx.beginPath();
      octx.arc(rx, cy, r, 0, Math.PI * 2);
      octx.fill();
    }
  }

  return off;
}

/**
 * Draws the elevated Blossom Sun framing behind the temple: starts as a warm horizon halo,
 * flickers into view via sliced horizontal glitch bands and chromatic tear bars (~p=0.36..0.43),
 * and locks crisply into its full cream-to-blossom gradient disc.
 */
function drawGlitchingBlossomSun(
  ctx,
  cx,
  width,
  height,
  horizonY,
  sec,
  p,
  cameraZoomOut,
  toBlue,
  isMobile
) {
  const moonRadius = Math.max(
    38,
    Math.min(width, height) * lerp(isMobile ? 0.42 : 0.32, isMobile ? 0.22 : 0.16, cameraZoomOut)
  );
  const moonCenterY = horizonY - moonRadius * 0.28;
  const moonVisible = 1 - smoothstep(0.83, 0.91, p);
  if (moonVisible <= 0.01) return;

  const glitchStart = 0.36;
  const glitchEnd = 0.43;
  const inSunGlitch = p >= glitchStart && p < glitchEnd;
  const sunLocked = p >= glitchEnd;
  const glitchProgress = clamp01((p - glitchStart) / (glitchEnd - glitchStart));

  const glitchFrame = Math.floor(sec * 24);
  const hash = (n) => {
    const s = Math.sin(n * 191.3 + glitchFrame * 57.7) * 43758.5453;
    return s - Math.floor(s);
  };

  const makeDiscGradient = () => {
    const discGrad = ctx.createRadialGradient(
      cx,
      moonCenterY - moonRadius * 0.15,
      moonRadius * 0.1,
      cx,
      moonCenterY,
      moonRadius
    );
    discGrad.addColorStop(0, '#FAF6EC');
    discGrad.addColorStop(0.68, '#F4C8D2');
    discGrad.addColorStop(1, '#E9A6B7');
    return discGrad;
  };

  ctx.save();

  // Ambient horizon eclipse halo before and during the glitch lock
  const eclipseFade = sunLocked ? 0 : inSunGlitch ? 1 - glitchProgress * 0.8 : 1;
  if (eclipseFade > 0.02) {
    const eclipsePulse = 1 + 0.14 * Math.sin(sec * 2.2);
    ctx.globalAlpha = moonVisible * eclipseFade * 0.9;
    const eclipseRgb = mixRgb([169, 76, 54], [113, 138, 93], toBlue);
    const eclipseCore = mixRgb([214, 110, 74], [170, 137, 80], toBlue);
    const eclipseGrad = ctx.createRadialGradient(
      cx,
      horizonY,
      moonRadius * 0.18 * eclipsePulse,
      cx,
      horizonY,
      moonRadius * 1.25 * eclipsePulse
    );
    eclipseGrad.addColorStop(0, `rgba(${eclipseCore.join(',')}, 0.72)`);
    eclipseGrad.addColorStop(0.55, `rgba(${eclipseRgb.join(',')}, 0.38)`);
    eclipseGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = eclipseGrad;
    ctx.beginPath();
    ctx.arc(cx, horizonY, moonRadius * 1.25 * eclipsePulse, 0, Math.PI * 2);
    ctx.fill();
  }

  if (inSunGlitch) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, horizonY + 1);
    ctx.clip();

    const sunFlickerOn = hash(glitchFrame) > 0.18;
    if (sunFlickerOn) {
      const discGrad = makeDiscGradient();
      const topY = Math.max(0, moonCenterY - moonRadius);
      const bottomY = Math.min(horizonY + 1, moonCenterY + moonRadius);
      const totalH = Math.max(1, bottomY - topY);

      // Horizontal sliced bands warping into alignment as glitchProgress -> 1
      const sliceCount = 11;
      for (let b = 0; b < sliceCount; b += 1) {
        const sliceTop = topY + (b / sliceCount) * totalH;
        const sliceH = Math.ceil(totalH / sliceCount) + 1;
        const jitterAmp = lerp(moonRadius * 0.45, 6, glitchProgress);
        const shiftX = (hash(20 + b) - 0.5) * jitterAmp;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, sliceTop, width, sliceH);
        ctx.clip();

        // Chromatic cyan-sage & ivory tear ghosts on odd slices early in glitch
        if (b % 3 === 0 && glitchProgress < 0.85) {
          ctx.globalAlpha = moonVisible * (0.45 * (1 - glitchProgress * 0.4));
          ctx.fillStyle = b % 2 === 0 ? '#718A5D' : '#FAF6EC';
          ctx.beginPath();
          ctx.arc(cx - shiftX * 0.65, moonCenterY, moonRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = moonVisible * lerp(0.55, 0.98, glitchProgress);
        ctx.fillStyle = discGrad;
        ctx.beginPath();
        ctx.arc(cx + shiftX, moonCenterY, moonRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Crisp horizontal tear & scanline bars across the sun silhouette
      for (let sIdx = 0; sIdx < 7; sIdx += 1) {
        const barW = moonRadius * (0.45 + hash(210 + sIdx) * 1.15);
        const barH = 2 + hash(230 + sIdx) * 4;
        const barX = cx - barW * 0.5 + (hash(250 + sIdx) - 0.5) * moonRadius * 0.9;
        const barY = topY + hash(270 + sIdx) * (totalH - barH);
        ctx.globalAlpha = moonVisible * (0.75 * (1 - glitchProgress * 0.45));
        ctx.fillStyle = sIdx % 2 === 0 ? '#FAF6EC' : '#E9A6B7';
        ctx.fillRect(barX, barY, barW, barH);
      }
    }
    ctx.restore();
  } else if (sunLocked) {
    // Brief micro-settle jitter in the first ~30ms after locking, then crystal steady
    const postLockFlicker = p < glitchEnd + 0.025 && hash(glitchFrame + 9) < 0.25 ? 0.78 : 1;
    const settleShift = p < glitchEnd + 0.025 ? (hash(glitchFrame + 17) - 0.5) * 6 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, horizonY + 1);
    ctx.clip();
    ctx.globalAlpha = moonVisible * postLockFlicker;
    ctx.fillStyle = makeDiscGradient();
    ctx.beginPath();
    ctx.arc(cx + settleShift, moonCenterY, moonRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Keeps the sky-to-land horizon clear at first, triggers a brief sudden glitch flash (~p=0.13..0.19),
 * and snaps distant temple-colored Dravidian hills (#1E3026 -> #14231B) cleanly upward starting
 * right at the land border (y <= horizonY) with zero intrusion inside the land and zero pink outlines.
 */
function drawAnimatedHorizonHills(ctx, width, horizonY, sec, p, zoomOut, toMonoClimax) {
  // Before p = 0.13 no hills exist yet; at 0.13..0.185 a sudden glitch flashes & snaps them into place
  if (p < 0.13) return;

  const ampScale = lerp(1.0, 0.56, zoomOut);
  const steps = 90;
  const inSuddenGlitch = p >= 0.13 && p < 0.185;
  const glitchProgress = clamp01((p - 0.13) / 0.055);
  const fadeWithClimax = 1 - smoothstep(0.84, 0.94, p);
  if (fadeWithClimax <= 0.01) return;

  // Snappy deterministic pseudo-random for sudden glitch horizontal slices
  const glitchFrame = Math.floor(sec * 22);
  const hash = (n) => {
    const s = Math.sin(n * 127.1 + glitchFrame * 43.3) * 43758.5453;
    return s - Math.floor(s);
  };

  // Exact temple silhouette palette (#1E3026 -> #14231B blending toward slate stone in Act 4 monochrome)
  const templeTopRgb = mixRgb([30, 48, 38], [52, 58, 54], toMonoClimax * 0.65);
  const templeBaseRgb = mixRgb([20, 35, 27], [38, 43, 40], toMonoClimax * 0.65);

  const ridgeOffset = (nx, layerScale = 1, phaseShift = 0) => {
    const distCenter = Math.abs(nx - 0.5) * 2;
    const ghatProfile =
      32 +
      Math.sin(distCenter * Math.PI * 1.45 + phaseShift) * 76 +
      Math.cos(nx * Math.PI * 5 + phaseShift * 0.7) * 30 +
      Math.sin(nx * Math.PI * 11 - phaseShift) * 12;
    const waveMotion = Math.sin(nx * 8 - sec * 0.45 + phaseShift) * 3.5;
    return (
      Math.max(12, ghatProfile + waveMotion) *
      ampScale *
      layerScale *
      (0.32 + 0.68 * Math.min(1, distCenter * 1.45))
    );
  };

  ctx.save();
  // Clip strictly at/above the land border so hills never bleed down into the land
  ctx.beginPath();
  ctx.rect(0, 0, width, horizonY);
  ctx.clip();
  ctx.globalAlpha = fadeWithClimax;

  if (inSuddenGlitch) {
    // Brief sudden glitch flicker: snapped horizontal temple-colored slices & border tear bars
    const flickerOn = hash(glitchFrame) > 0.22;
    if (flickerOn) {
      const bandCount = 8;
      for (let b = 0; b < bandCount; b += 1) {
        const ySlice = horizonY - (10 + hash(10 + b) * 130 * ampScale);
        const hSlice = 3 + hash(30 + b) * 10;
        const shiftX = (hash(50 + b) - 0.5) * 90;

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, ySlice, width, hSlice);
        ctx.clip();

        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        for (let i = 0; i <= steps; i += 1) {
          const nx = i / steps;
          const sx = Math.max(0, Math.min(1, nx - shiftX / Math.max(1, width)));
          ctx.lineTo(nx * width, horizonY - ridgeOffset(sx, 1, 0));
        }
        ctx.lineTo(width, horizonY);
        ctx.closePath();
        ctx.fillStyle = `rgb(${templeBaseRgb.join(',')})`;
        ctx.fill();
        ctx.restore();
      }

      // Crisp horizontal glitch scanline bars right above the land border
      for (let sIdx = 0; sIdx < 6; sIdx += 1) {
        const sx = hash(90 + sIdx) * width * 0.85;
        const sw = width * (0.08 + hash(110 + sIdx) * 0.24);
        const barH = 2 + hash(150 + sIdx) * 3.5;
        const sy = horizonY - (barH + hash(130 + sIdx) * 24);
        ctx.fillStyle =
          sIdx % 2 === 0
            ? `rgba(${templeTopRgb.join(',')}, ${(0.72 * (1 - glitchProgress * 0.4)).toFixed(2)})`
            : `rgba(229, 215, 185, ${(0.35 * (1 - glitchProgress * 0.5)).toFixed(2)})`;
        ctx.fillRect(sx, sy, sw, barH);
      }
    }
    ctx.restore();
    return;
  }

  // Appeared solid temple-colored hills rising cleanly upward from the land border (no pink outline)
  const farHillRgb = mixRgb(templeTopRgb, [42, 62, 50], 0.28);
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let i = 0; i <= steps; i += 1) {
    const nx = i / steps;
    ctx.lineTo(nx * width, horizonY - ridgeOffset(nx, 1.24, 0.85));
  }
  ctx.lineTo(width, horizonY);
  ctx.closePath();
  ctx.fillStyle = `rgba(${farHillRgb.join(',')}, 0.62)`;
  ctx.fill();

  const hillGrad = ctx.createLinearGradient(0, horizonY - 150 * ampScale, 0, horizonY);
  hillGrad.addColorStop(0, `rgb(${templeTopRgb.join(',')})`);
  hillGrad.addColorStop(0.55, `rgb(${templeBaseRgb.join(',')})`);
  hillGrad.addColorStop(1, 'rgb(13, 23, 18)');

  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let i = 0; i <= steps; i += 1) {
    const nx = i / steps;
    ctx.lineTo(nx * width, horizonY - ridgeOffset(nx, 1, 0));
  }
  ctx.lineTo(width, horizonY);
  ctx.closePath();
  ctx.fillStyle = hillGrad;
  ctx.fill();

  ctx.restore();
}

function buildAtmosphericMotes(count = 72) {
  let seed = 7919;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: count }, (_, idx) => ({
    x: rand(),
    y: rand(),
    side: idx % 2 === 0 ? -1 : 1,
    size: 1.6 + rand() * 3.2,
    speedY: 0.065 + rand() * 0.13,
    swayAmp: 0.018 + rand() * 0.034,
    swayFreq: 0.9 + rand() * 1.5,
    phase: rand() * Math.PI * 2,
    alpha: 0.38 + rand() * 0.56,
  }));
}

function buildDriftSmokePuffs(count = 14) {
  let seed = 104729;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: count }, (_, idx) => ({
    xBias: idx % 2 === 0 ? 0.05 + rand() * 0.34 : 0.61 + rand() * 0.34,
    yBias: 0.08 + rand() * 0.84,
    radiusFactor: 0.16 + rand() * 0.16,
    speedX: (rand() - 0.5) * 0.045,
    speedY: -0.02 - rand() * 0.035,
    phase: rand() * Math.PI * 2,
    intensity: 0.16 + rand() * 0.22,
  }));
}

function drawRainAndMotesParticles(count = 175) {
  let seed = 4209;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => ({
    x: rand(),
    y: rand(),
    len: 34 + rand() * 82,
    speed: 0.8 + rand() * 0.96,
    alpha: 0.16 + rand() * 0.36,
    width: 0.7 + rand() * 1.15,
  }));
}

function buildStarfieldAndShootingStars() {
  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const twinkleStars = Array.from({ length: 42 }, (_, i) => ({
    x: rand(),
    y: 0.04 + rand() * 0.78,
    radius: 0.8 + rand() * 1.5,
    phase: rand() * Math.PI * 2,
    freq: 1.5 + rand() * 2.4,
    isCross: i % 5 === 0,
  }));

  const shootingStars = Array.from({ length: 7 }, (_, idx) => {
    const goesLeft = idx % 2 === 0;
    return {
      startX: goesLeft ? 0.24 + rand() * 0.72 : 0.04 + rand() * 0.64,
      startY: 0.05 + rand() * 0.36,
      dx: (goesLeft ? -1 : 1) * (0.14 + rand() * 0.14),
      dy: 0.22 + rand() * 0.2,
      period: 2.3 + rand() * 1.6,
      offset: idx * 0.48,
      duration: 0.75 + rand() * 0.35,
      tint: idx % 2 === 0 ? [244, 200, 210] : [229, 200, 138],
    };
  });

  return { twinkleStars, shootingStars };
}

function buildLightningBolts() {
  let seed = 6421;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Pre-build 4 dramatic forked lightning bolt polylines on left & right storm flanks
  return [0.14, 0.84, 0.24, 0.75].map((baseX, idx) => {
    const segments = 11;
    const pts = [{ x: baseX, y: 0 }];
    let curX = baseX;
    for (let s = 1; s <= segments; s += 1) {
      curX += (rand() - 0.5) * 0.055;
      pts.push({ x: curX, y: s / segments });
    }

    // Two jagged side branches splitting off mid-trunk
    const forks = [3, 6].map((branchStep, fIdx) => {
      const origin = pts[branchStep];
      const dir = fIdx === 0 ? -1 : 1;
      const forkPts = [{ x: origin.x, y: origin.y }];
      let fx = origin.x;
      let fy = origin.y;
      for (let k = 0; k < 4; k += 1) {
        fx += dir * (0.014 + rand() * 0.028);
        fy += 0.055 + rand() * 0.05;
        forkPts.push({ x: fx, y: Math.min(0.96, fy) });
      }
      return forkPts;
    });

    return {
      pts,
      forks,
      period: 1.35 + idx * 0.28,
      offset: idx * 0.35,
    };
  });
}

function drawSkyStarsAndFallingStars(ctx, width, horizonY, sec, starsData, visibility) {
  if (visibility <= 0.02) return 0;
  const { twinkleStars, shootingStars } = starsData;
  let meteorFlare = 0;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, horizonY + 1);
  ctx.clip();

  // Twinkling high-altitude night stars
  for (let i = 0; i < twinkleStars.length; i += 1) {
    const st = twinkleStars[i];
    const tw = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(sec * st.freq + st.phase));
    const sx = st.x * width;
    const sy = st.y * horizonY;
    ctx.fillStyle = `rgba(250, 246, 236, ${(tw * visibility * 0.78).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, st.radius, 0, Math.PI * 2);
    ctx.fill();

    if (st.isCross && tw > 0.72) {
      const arm = st.radius * 3.2;
      ctx.strokeStyle = `rgba(244, 200, 210, ${(tw * visibility * 0.45).toFixed(3)})`;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(sx - arm, sy);
      ctx.lineTo(sx + arm, sy);
      ctx.moveTo(sx, sy - arm);
      ctx.lineTo(sx, sy + arm);
      ctx.stroke();
    }
  }

  // Poetic falling / shooting stars arcing gracefully across upper sky
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < shootingStars.length; i += 1) {
    const meteor = shootingStars[i];
    const localTime = (sec + meteor.offset) % meteor.period;
    if (localTime > meteor.duration) continue;

    const u = localTime / meteor.duration;
    const headFrac = smoothstep(0, 1, u);
    const tailFrac = Math.max(0, headFrac - 0.34);

    const hx = (meteor.startX + meteor.dx * headFrac) * width;
    const hy = (meteor.startY + meteor.dy * headFrac) * horizonY;
    const tx = (meteor.startX + meteor.dx * tailFrac) * width;
    const ty = (meteor.startY + meteor.dy * tailFrac) * horizonY;

    const fadeAlpha = Math.sin(u * Math.PI) * visibility;
    meteorFlare = Math.max(meteorFlare, fadeAlpha);
    const grad = ctx.createLinearGradient(tx, ty, hx, hy);
    grad.addColorStop(0, `rgba(${meteor.tint.join(',')}, 0)`);
    grad.addColorStop(0.55, `rgba(${meteor.tint.join(',')}, ${(fadeAlpha * 0.72).toFixed(3)})`);
    grad.addColorStop(1, `rgba(250, 246, 236, ${(fadeAlpha * 0.96).toFixed(3)})`);

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Luminous star head glint
    const headGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 11);
    headGlow.addColorStop(0, `rgba(250, 246, 236, ${fadeAlpha.toFixed(3)})`);
    headGlow.addColorStop(0.4, `rgba(${meteor.tint.join(',')}, ${(fadeAlpha * 0.55).toFixed(3)})`);
    headGlow.addColorStop(1, `rgba(${meteor.tint.join(',')}, 0)`);
    ctx.fillStyle = headGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return meteorFlare;
}

function drawSkyLightningStrikes(
  ctx,
  width,
  horizonY,
  sec,
  lightningBolts,
  stormStrength,
  isClimax
) {
  if (stormStrength <= 0.02) return 0;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, horizonY + 1);
  ctx.clip();

  let maxFlash = 0;
  for (let i = 0; i < lightningBolts.length; i += 1) {
    const bolt = lightningBolts[i];
    const phase = (sec + bolt.offset) % bolt.period;
    if (phase > 0.48) continue;

    // Sharp realistic double-pulse lightning flicker
    const pulseA = Math.exp(-Math.pow((phase - 0.06) / 0.055, 2));
    const pulseB = Math.exp(-Math.pow((phase - 0.22) / 0.065, 2)) * 0.85;
    const flash = Math.min(1, (pulseA + pulseB) * stormStrength);
    if (flash <= 0.04) continue;
    maxFlash = Math.max(maxFlash, flash);

    const glowColor = isClimax
      ? `rgba(218, 128, 92, ${(flash * 0.85).toFixed(3)})`
      : `rgba(233, 166, 183, ${(flash * 0.9).toFixed(3)})`;
    const coreColor = `rgba(250, 246, 236, ${Math.min(1, flash * 1.05).toFixed(3)})`;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Outer plasma glow pass
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 6.5;
    ctx.shadowColor = isClimax ? '#AA8950' : '#E9A6B7';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let j = 0; j < bolt.pts.length; j += 1) {
      const px = bolt.pts[j].x * width;
      const py = bolt.pts[j].y * (horizonY * 0.96);
      if (j === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Inner bright electric core + jagged forks
    ctx.shadowBlur = 6;
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.lineWidth = 1.15;
    for (let f = 0; f < bolt.forks.length; f += 1) {
      const fork = bolt.forks[f];
      ctx.beginPath();
      for (let k = 0; k < fork.length; k += 1) {
        const fx = fork[k].x * width;
        const fy = fork[k].y * (horizonY * 0.96);
        if (k === 0) ctx.moveTo(fx, fy);
        else ctx.lineTo(fx, fy);
      }
      ctx.stroke();
    }
  }

  // Subtle ambient sheet-lightning flash illuminating storm clouds
  if (maxFlash > 0.12) {
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(250, 246, 236, ${(maxFlash * 0.12).toFixed(3)})`;
    ctx.fillRect(0, 0, width, horizonY);
  }

  ctx.restore();
  return maxFlash;
}

function drawMistyWaterClouds(ctx, width, horizonY, height, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizonY, width, height - horizonY);
  ctx.clip();

  // Soft swirling dark silver mist puffs etched along outer lake flanks (matching 00:12)
  for (let i = 0; i < 16; i += 1) {
    const isLeft = i % 2 === 0;
    const band = Math.floor(i / 2);
    const rx = isLeft ? width * (0.04 + band * 0.045) : width * (0.96 - band * 0.045);
    const ry = horizonY + 26 + ((band * 39) % Math.max(80, height - horizonY - 40));
    const r = 36 + (band % 4) * 18;

    const swell = ctx.createRadialGradient(rx, ry, r * 0.15, rx, ry, r);
    swell.addColorStop(0, `rgba(113, 138, 93, ${(alpha * 0.2).toFixed(3)})`);
    swell.addColorStop(0.55, `rgba(170, 137, 80, ${(alpha * 0.12).toFixed(3)})`);
    swell.addColorStop(1, 'rgba(241, 232, 210, 0)');
    ctx.fillStyle = swell;
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous radiant parchment mist along horizon midline
  const haze = ctx.createLinearGradient(0, horizonY, 0, height);
  haze.addColorStop(0, `rgba(250, 246, 236, ${(alpha * 0.56).toFixed(2)})`);
  haze.addColorStop(0.65, `rgba(241, 232, 210, ${(alpha * 0.2).toFixed(2)})`);
  haze.addColorStop(1, `rgba(250, 246, 236, ${(alpha * 0.44).toFixed(2)})`);
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizonY, width, height - horizonY);

  ctx.restore();
}

/**
 * Calligraphic 5-score silk wind ribbon streaming smoothly down out of the sky to the maiden's
 * crown, wings & shoulders in front of the temple facade, curling gently upward into the storm sky.
 */
function drawTrebleSilkRibbon(ctx, cx, horizonY, shrineScale, yAdjustPx, p, sec, alpha) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const startX = cx - 6 * shrineScale;
  const startY = horizonY + yAdjustPx + 22 * shrineScale;
  const topY = -28;
  const spanY = Math.max(180, startY - topY);
  const sweepLeftBias = smoothstep(0.45, 0.78, p) * 120 * shrineScale;

  const samplePoint = (u) => {
    const sCurve = Math.sin(u * Math.PI * 1.15 - sec * 0.8) * 72 * shrineScale;
    const loopCenter = lerp(0.32, 0.46, clamp01(p * 1.4));
    const upperLoop =
      Math.exp(-Math.pow((u - loopCenter) / 0.21, 2)) *
      Math.cos((u - loopCenter) * Math.PI * 4.0) *
      108 *
      shrineScale;
    const x = startX + sCurve - upperLoop - sweepLeftBias * Math.pow(u, 1.3);
    const yLoop =
      Math.exp(-Math.pow((u - loopCenter) / 0.18, 2)) *
      Math.sin((u - loopCenter) * Math.PI * 3.5) *
      44 *
      shrineScale;
    const y = startY - u * spanY + yLoop + Math.sin(sec * 1.2 + u * 2) * 5 * shrineScale;
    return [x, y];
  };

  const steps = 92;
  const pts = [];
  for (let s = 0; s <= steps; s += 1) {
    const u = s / steps;
    const [px, py] = samplePoint(u);
    pts.push([px, py, u]);
  }

  const offsets = [-6.5, -3.2, 0, 3.2, 6.5];
  for (let l = 0; l < offsets.length; l += 1) {
    const baseOffset = offsets[l];
    ctx.beginPath();
    for (let s = 0; s < pts.length; s += 1) {
      const [px, py, u] = pts[s];
      const next = pts[Math.min(s + 1, pts.length - 1)];
      const prev = pts[Math.max(s - 1, 0)];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const mag = Math.hypot(dx, dy) || 1;
      const nx = -dy / mag;
      const ny = dx / mag;

      const widthEnv = lerp(0.22, 1.15, smoothstep(0.0, 0.25, u));
      const rx = px + nx * baseOffset * widthEnv * shrineScale;
      const ry = py + ny * baseOffset * widthEnv * shrineScale;
      if (s === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }

    const isCenter = l === 2;
    ctx.strokeStyle = isCenter
      ? `rgba(250, 246, 236, ${(alpha * 0.96).toFixed(2)})`
      : `rgba(218, 186, 128, ${(alpha * (Math.abs(baseOffset) > 4 ? 0.44 : 0.72)).toFixed(2)})`;
    ctx.lineWidth = isCenter ? 2.1 : 1.1;
    ctx.shadowColor = '#AA8950';
    ctx.shadowBlur = isCenter ? 14 : 7;
    ctx.stroke();
  }

  ctx.restore();
}

function drawClickRipples(ctx, stateRef, now) {
  if (stateRef.current.ripples.length === 0) return 0;
  const nextRipples = [];
  let maxRippleEnergy = 0;
  for (const r of stateRef.current.ripples) {
    const age = Math.max(0, (now - r.t0) / 760);
    if (age >= 1) continue;
    nextRipples.push(r);
    maxRippleEnergy = Math.max(maxRippleEnergy, 1 - age);
    const radius = Math.max(1, 14 + age * 165);
    const alpha = (1 - age) * 0.78;

    ctx.save();
    ctx.strokeStyle = `rgba(170, 137, 80, ${alpha.toFixed(2)})`;
    ctx.lineWidth = Math.max(0.5, 2.5 * (1 - age));
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(233, 166, 183, ${(alpha * 0.85).toFixed(2)})`;
    ctx.lineWidth = Math.max(0.5, 1.6 * (1 - age));
    ctx.beginPath();
    ctx.arc(r.x, r.y, Math.max(1, radius * 0.68), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  stateRef.current.ripples = nextRipples;
  return maxRippleEnergy;
}

function splitVerticalGraphemes(str, locale) {
  if (!str) return [];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(locale, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(str), (seg) => seg.segment);
  }
  return Array.from(str);
}

function updateVerticalTrainPair(
  leadRef,
  descendRef,
  p,
  height,
  fadeOut,
  heights,
  unifiedTriggerP
) {
  const leadH = heights.lead;
  const dH = heights.descend;
  const leadSpanPx = Math.max(height * 1.6, height * 0.96 + heights.maxLead + 36);
  const leadStartPx = height * 0.96;
  const leadDuration = 0.54;
  const lt = clamp01((p - 0.01) / leadDuration);

  if (leadRef.current) {
    const yPx = leadStartPx - leadSpanPx * lt;
    const isGone = yPx < -(leadH + 36) || lt >= 1;
    const op = isGone ? 0 : fadeOut;
    leadRef.current.style.transform = `translate3d(0, ${yPx.toFixed(2)}px, 0)`;
    leadRef.current.style.opacity = String(op);
  }

  const triggerP = unifiedTriggerP;
  const secSpanPx = Math.max(height * 1.6, height * 1.04 + heights.maxDescend + 36);
  const secDuration = Math.max(0.22, 0.78 - triggerP);

  if (descendRef.current) {
    if (p < triggerP) {
      descendRef.current.style.transform = `translate3d(0, ${(-dH - 12).toFixed(2)}px, 0)`;
      descendRef.current.style.opacity = '0';
    } else {
      const dt = clamp01((p - triggerP) / secDuration);
      const dYPx = -dH + secSpanPx * dt;
      const dOp =
        dt >= 1 || dYPx > height + 36
          ? 0
          : Math.min(1, smoothstep(0, 0.04, dt)) * (1 - smoothstep(0.86, 0.97, dt)) * fadeOut;
      descendRef.current.style.transform = `translate3d(0, ${dYPx.toFixed(2)}px, 0)`;
      descendRef.current.style.opacity = String(dOp);
    }
  }
}

const DEFAULT_TRAIN_GLYPH_CLASS =
  'py-[1px] text-[11px] leading-[1.2] font-bold text-white sm:text-sm sm:leading-[1.22] md:text-base lg:text-[17px]';
const MALAYALAM_TRAIN_GLYPH_CLASS =
  'py-[0.5px] text-[12.5px] leading-[1.12] font-bold text-white sm:text-[16px] sm:leading-[1.15] md:text-[18px] lg:text-[19.5px]';
const TELUGU_TRAIN_GLYPH_CLASS =
  'py-[0.5px] text-[12px] leading-[1.16] font-bold text-white sm:text-[15px] sm:leading-[1.18] md:text-[17px] lg:text-[18.5px]';

function VerticalTrainColumn({
  trainRef,
  testId,
  text,
  graphemes,
  fontFamily,
  initialTransform,
  initialOpacity = 0,
  bright = false,
  glyphClassName = DEFAULT_TRAIN_GLYPH_CLASS,
}) {
  return (
    <div
      ref={trainRef}
      data-testid={testId}
      aria-label={text}
      className="flex flex-col items-center will-change-transform"
      style={{
        fontFamily,
        transform: initialTransform,
        opacity: initialOpacity,
        color: '#FFFFFF',
        textShadow: bright
          ? '0 0 8px rgba(255, 255, 255, 0.84), 0 0 18px rgba(255, 255, 255, 0.48), 0 2px 5px rgba(0, 0, 0, 0.72)'
          : '0 0 6px rgba(255, 255, 255, 0.55), 0 1px 4px rgba(0, 0, 0, 0.85), 0 2px 12px rgba(20, 35, 27, 0.75)',
      }}
    >
      <span className="sr-only">{text}</span>
      {graphemes.map((glyph, idx) =>
        glyph.trim() === '' ? (
          <span key={`${testId}-sp-${idx}`} aria-hidden="true" className="h-1 sm:h-2" />
        ) : (
          <span key={`${testId}-${idx}`} aria-hidden="true" className={glyphClassName}>
            {glyph}
          </span>
        )
      )}
    </div>
  );
}

const LEFT_TRAIN_OFFSETS = [
  'left-1.5 sm:left-[6%]',
  'left-2.5 sm:left-[8.5%]',
  'left-3.5 sm:left-[11.5%]',
];
const RIGHT_TRAIN_OFFSETS = [
  'right-1.5 sm:right-[6%]',
  'right-2.5 sm:right-[8.5%]',
  'right-3.5 sm:right-[11.5%]',
];
const PAIR_TRAIN_GAPS = [
  'gap-1.5 sm:gap-6 md:gap-8',
  'gap-2 sm:gap-8 md:gap-11',
  'gap-1 sm:gap-5 md:gap-7',
];

function createRandomTrainLocations() {
  return {
    swapLeftOrder: Math.random() < 0.5,
    swapRightOrder: Math.random() < 0.5,
    leftPosClass: LEFT_TRAIN_OFFSETS[Math.floor(Math.random() * LEFT_TRAIN_OFFSETS.length)],
    rightPosClass: RIGHT_TRAIN_OFFSETS[Math.floor(Math.random() * RIGHT_TRAIN_OFFSETS.length)],
    leftGapClass: PAIR_TRAIN_GAPS[Math.floor(Math.random() * PAIR_TRAIN_GAPS.length)],
    rightGapClass: PAIR_TRAIN_GAPS[Math.floor(Math.random() * PAIR_TRAIN_GAPS.length)],
  };
}

/**
 * 60/120fps GPU-driven silent replica of e:\Downloads\intro.mp4.
 * Exact story word cadence, weathered crimson/cobalt walls, luminous sakura lake,
 * twin crimson beams shooting upward, and clean white-out reveal into the main app.
 */
export function ToriiShrineIntroProvider({ children, initialOpen }) {
  const reducedMotion = usePrefersReducedMotion();
  const [isOpen, setIsOpen] = useState(() =>
    initialOpen !== undefined ? initialOpen : shouldShowInitialIntro()
  );
  const [runId, setRunId] = useState(0);
  const [appLoaded, setAppLoaded] = useState(false);
  const [actNumber, setActNumber] = useState(1);
  const [closingFlash, setClosingFlash] = useState(false);
  const [trainLocations, setTrainLocations] = useState(() => createRandomTrainLocations());

  const canvasRef = useRef(null);
  const windCanvasRef = useRef(null);
  const horizonSvgRef = useRef(null);
  const shrineStageRef = useRef(null);
  const maidenStageRef = useRef(null);
  const gridOverlayRef = useRef(null);
  const leftTextRef = useRef(null);
  const leftTeluguTextRef = useRef(null);
  const rightJapaneseTextRef = useRef(null);
  const rightMalayalamTextRef = useRef(null);
  const climaxTextRef = useRef(null);
  const bottomLoadingRef = useRef(null);
  const loadingProgressBarRef = useRef(null);
  const subtitleWordRef = useRef(null);
  const subtitleGlitchARef = useRef(null);
  const subtitleGlitchBRef = useRef(null);
  const finaleWrapRef = useRef(null);
  const finaleWordRef = useRef(null);
  const finaleGlitchARef = useRef(null);
  const finaleGlitchBRef = useRef(null);
  const backendNoticeRef = useRef(null);

  const [showReducedBackendNotice, setShowReducedBackendNotice] = useState(false);

  const appLoadedRef = useRef(appLoaded);
  const hasHostRef = useRef(false);
  const componentsReadyRef = useRef(false);
  const backendReadyRef = useRef(true);

  const checkWebsiteReady = useCallback(() => {
    if (!appLoadedRef.current) return false;
    if (!hasHostRef.current) return true;
    return componentsReadyRef.current && backendReadyRef.current;
  }, []);

  useEffect(() => {
    appLoadedRef.current = appLoaded;
  }, [appLoaded]);

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    const probeHealth = () => {
      fetchApiHealth()
        .then(() => {
          if (active) backendReadyRef.current = true;
        })
        .catch(() => {});
    };
    probeHealth();
    const pollId = window.setInterval(() => {
      if (backendReadyRef.current) {
        window.clearInterval(pollId);
        return;
      }
      probeHealth();
    }, 1500);
    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, [isOpen, runId]);

  const stateRef = useRef({
    startTime: 0,
    boostOffsetMs: 0,
    ripples: [],
    lastAct: 1,
    dismissed: false,
  });

  const markSessionDone = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
      window.sessionStorage.setItem(SANCTUARY_INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage failures
    }
  }, []);

  const dismissIntro = useCallback(() => {
    if (stateRef.current.dismissed) return;
    stateRef.current.dismissed = true;
    markSessionDone();
    setClosingFlash(true);

    window.setTimeout(() => {
      setIsOpen(false);
      setClosingFlash(false);
      setShowReducedBackendNotice(false);
    }, 480);
  }, [markSessionDone]);

  const replayIntro = useCallback(() => {
    stateRef.current = {
      startTime: performance.now(),
      boostOffsetMs: 0,
      ripples: [],
      lastAct: 1,
      dismissed: false,
    };
    setActNumber(1);
    setClosingFlash(false);
    setShowReducedBackendNotice(false);
    setTrainLocations(createRandomTrainLocations());
    setRunId((n) => n + 1);
    setIsOpen(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;

    const markReady = () => {
      if (active) setAppLoaded(true);
    };

    const waitFonts = document.fonts?.ready
      ? Promise.race([
          document.fonts.ready.catch(() => {}),
          new Promise((resolve) => window.setTimeout(resolve, 900)),
        ])
      : Promise.resolve();

    const waitWindowLoad =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => {
            const handler = () => {
              window.removeEventListener('load', handler);
              resolve();
            };
            window.addEventListener('load', handler, { once: true });
            window.setTimeout(resolve, 900);
          });

    Promise.all([waitFonts, waitWindowLoad]).then(markReady);
    const safetyTimer = window.setTimeout(markReady, 1000);

    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
    };
  }, [isOpen, runId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, dismissIntro]);

  useEffect(() => {
    if (!isOpen || !reducedMotion) return undefined;

    if (checkWebsiteReady()) {
      const timer = window.setTimeout(() => dismissIntro(), 900);
      return () => window.clearTimeout(timer);
    }

    const waitNoticeTimer = window.setTimeout(() => {
      if (!checkWebsiteReady()) setShowReducedBackendNotice(true);
    }, 3000);

    const readyCheckInterval = window.setInterval(() => {
      if (checkWebsiteReady()) {
        window.clearInterval(readyCheckInterval);
        dismissIntro();
      }
    }, 200);

    return () => {
      window.clearTimeout(waitNoticeTimer);
      window.clearInterval(readyCheckInterval);
    };
  }, [isOpen, reducedMotion, appLoaded, checkWebsiteReady, dismissIntro]);

  // GPU-driven 60/120fps Loop
  useEffect(() => {
    if (!isOpen || reducedMotion) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const windCanvas = windCanvasRef.current;
    const windCtx = windCanvas?.getContext('2d') || null;
    if (
      !ctx ||
      typeof ctx.createLinearGradient !== 'function' ||
      typeof ctx.createRadialGradient !== 'function'
    ) {
      return undefined;
    }

    const { palette, durationMs } = SHRINE_INTRO_CONFIG;
    const grungeTex = buildOrganicGrungeTexture();
    const inkStreakTex = buildInkStreakTexture();
    const emberMotes = buildAtmosphericMotes(72);
    const smokePuffs = buildDriftSmokePuffs(14);
    const starsData = buildStarfieldAndShootingStars();
    const lightningBolts = buildLightningBolts();
    const rainDrops = drawRainAndMotesParticles(175);

    stateRef.current.startTime = performance.now();
    stateRef.current.lastAct = 1;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    // Cache train DOM heights once on mount/resize/font load — zero forced reflows during 60/120fps playback
    const cachedHeights = {
      leftLead: 780,
      leftDescend: 780,
      rightLead: 540,
      rightDescend: 780,
    };

    const measureTrainHeights = () => {
      cachedHeights.leftLead = leftTextRef.current?.offsetHeight || height * 1.1;
      cachedHeights.leftDescend = leftTeluguTextRef.current?.offsetHeight || height * 1.1;
      cachedHeights.rightLead = rightJapaneseTextRef.current?.offsetHeight || height * 0.75;
      cachedHeights.rightDescend = rightMalayalamTextRef.current?.offsetHeight || height * 1.1;
    };

    const syncSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (windCanvas && windCtx) {
        windCanvas.width = Math.floor(width * dpr);
        windCanvas.height = Math.floor(height * dpr);
        windCanvas.style.width = `${width}px`;
        windCanvas.style.height = `${height}px`;
        windCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      measureTrainHeights();
    };

    syncSize();
    if (document.fonts?.ready) {
      document.fonts.ready.then(measureTrainHeights).catch(() => {});
    }
    window.addEventListener('resize', syncSize);

    const FINALE_CYCLE_MS = 2000;
    const FINALE_START_MS = Math.max(2000, durationMs - FINALE_CYCLE_MS);
    const FINALE_START = FINALE_START_MS / durationMs; // Exact 2.0s white-screen crest & glitch finale after trains finish
    const BACKEND_NOTICE_DELAY_MS = 3000;
    const GLITCH_1_SAMPLES = ['WΞL#O░E', '▓E░COよ', 'よ▓ｺE░'];
    const GLITCH_2_SAMPLES = ['よ#ｺ░そ', '▓うணக்#', 'வ░க்#ம்'];
    const GLITCH_3_SAMPLES = ['வ░க்#ம்', '░E#C░M', 'WΞL#O░E'];
    const SUB_GLITCH_JA_RU = ['プ▓デ#п_司令', 'К▒мман#░が歓', 'Ком▓ндер_Пра#'];
    const SUB_GLITCH_RU_HE = ['Ко▒ма#דר_פ░', 'קומ▓ר_Прад#', 'ק▓מנד░_פרא#'];
    const SUB_GLITCH_HE_EN = ['קו#נדר_Pr░d', 'cm#▓. קומ#ar', 'cmdr. Pr#deep▓'];

    const drawFrame = (now) => {
      const elapsed = now - stateRef.current.startTime + stateRef.current.boostOffsetMs;
      const globalP = clamp01(elapsed / durationMs);
      const p = clamp01(globalP / FINALE_START);

      const nextAct = p < 0.28 ? 1 : p < 0.56 ? 2 : p < 0.8 ? 3 : 4;
      if (nextAct !== stateRef.current.lastAct) {
        stateRef.current.lastAct = nextAct;
        setActNumber(nextAct);
      }

      const cx = width * 0.5;
      const horizonY = height * 0.5;
      const sec = now * 0.001;
      const isMobile = width < 640;
      const isPortrait = width < height * 0.85;
      const particleStep = isMobile ? 2 : 1;

      const toBlue = smoothstep(0.24, 0.34, p);
      const toPinkStorm = smoothstep(0.5, 0.6, p);
      const toMonoClimax = smoothstep(0.79, 0.86, p);
      const cameraZoomOut = smoothstep(0.8, 0.94, p);
      const shrineScale = lerp(isPortrait ? 0.88 : 0.95, 0.34, cameraZoomOut);
      const act12Weight = 1 - toPinkStorm;

      // 1. Contrasting Sky vs Land/Water Palette Progression Across All 4 Acts
      //    Act 1: Dark Forest Sky over Glowing Vermilion-Gold Lake
      //    Act 2: Deep Forest Moss Sky over Aged-Parchment & Antique-Gold Lake
      //    Act 3: Dark Forest Night Rain Sky over Blossom Pink Lotus Tank
      //    Act 4: Storm Slate Sky over Aged Paper / Warm Ivory Mist Clouds
      const skyPulse = 0.5 + 0.5 * Math.sin(sec * 2.2);
      const act1Sky = [20 + Math.round(skyPulse * 6), 35 + Math.round(skyPulse * 8), 27];
      const act2Sky = [30 + Math.round(skyPulse * 8), 64 + Math.round(skyPulse * 14), 46];

      let skyColor = mixRgb(act1Sky, act2Sky, toBlue);
      skyColor = mixRgb(skyColor, palette.act3IndigoSky, toPinkStorm);
      skyColor = mixRgb(skyColor, palette.act4MonoSky, toMonoClimax);

      ctx.fillStyle = `rgb(${skyColor.join(',')})`;
      ctx.fillRect(0, 0, width, horizonY + 1);

      // Contrasting Land / Temple Tank Lake Color (Vermilion -> Gold/Parchment -> Blossom Pink -> Ivory)
      const act1LakeTop = [169, 76, 54]; // Vermilion (#A94C36)
      const act1LakeMid = [196, 114, 70];
      const act1LakeBot = [170, 137, 80]; // Antique Gold (#AA8950)

      const act2LakeTop = [170, 137, 80]; // Antique Gold (#AA8950)
      const act2LakeMid = [229, 215, 185]; // Aged Paper (#E5D7B9)
      const act2LakeBot = [241, 232, 210]; // Parchment (#F1E8D2)

      const lakeBaseTop = mixRgb(act1LakeTop, act2LakeTop, toBlue);
      const lakeBaseMid = mixRgb(act1LakeMid, act2LakeMid, toBlue);
      const lakeBaseBot = mixRgb(act1LakeBot, act2LakeBot, toBlue);

      // Luminous Blossom Pink -> Soft Petal lake in Act 3 -> Aged Paper / Warm Ivory in Act 4
      const lakeStart = mixRgb(lakeBaseTop, [233, 166, 183], toPinkStorm);
      const lakeMid = mixRgb(lakeBaseMid, [244, 200, 210], toPinkStorm);
      const lakeCore = mixRgb(lakeBaseBot, [250, 246, 236], toPinkStorm);

      // Dynamic luminous aura billows drifting noticeably across Sky & Lake (Acts 1 & 2)
      if (act12Weight > 0.02) {
        const auroraColor = mixRgb([214, 108, 68], [113, 178, 128], toBlue);
        const emberColor = mixRgb([250, 214, 148], [244, 200, 210], toBlue);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < smokePuffs.length; i += 1) {
          const puff = smokePuffs[i];
          const px =
            ((puff.xBias + Math.sin(sec * 0.75 + puff.phase) * 0.14 + sec * puff.speedX * 1.9 + 4) %
              1) *
            width;
          const py = ((puff.yBias + sec * puff.speedY * 2.2 + 4) % 1) * height;
          const pr = Math.max(width, height) * puff.radiusFactor * 1.15;
          const pulseScale = 0.85 + 0.28 * Math.sin(sec * 1.9 + puff.phase);
          const puffGrad = ctx.createRadialGradient(px, py, 4, px, py, pr * pulseScale);
          puffGrad.addColorStop(
            0,
            `rgba(${auroraColor.join(',')}, ${(Math.min(0.42, puff.intensity * 1.5) * act12Weight).toFixed(3)})`
          );
          puffGrad.addColorStop(1, `rgba(${auroraColor.join(',')}, 0)`);
          ctx.fillStyle = puffGrad;
          ctx.beginPath();
          ctx.arc(px, py, pr * pulseScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sweep of moss-gold forest energy traveling across Act 1 -> Act 2 transition
        if (toBlue > 0.05 && toBlue < 0.96) {
          const waveX = lerp(-width * 0.2, width * 1.2, (p - 0.22) / 0.16);
          const sweepGrad = ctx.createRadialGradient(
            waveX,
            horizonY,
            20,
            waveX,
            horizonY,
            width * 0.55
          );
          sweepGrad.addColorStop(0, 'rgba(170, 137, 80, 0.48)');
          sweepGrad.addColorStop(0.5, 'rgba(113, 138, 93, 0.24)');
          sweepGrad.addColorStop(1, 'rgba(32, 59, 43, 0)');
          ctx.fillStyle = sweepGrad;
          ctx.fillRect(0, 0, width, height);
        }

        // Rotating / breathing volumetric sanctuary light rays behind Gopuram (Acts 1 & 2)
        for (let ray = 0; ray < 6; ray += 1) {
          const rayAngle = -0.55 + ray * 0.22 + Math.sin(sec * 0.65 + ray * 1.3) * 0.07;
          const rayLen = Math.max(width, height) * 0.92;
          const rayWidth = 0.065 + 0.025 * Math.sin(sec * 1.4 + ray);
          const rayAlpha = (0.08 + 0.05 * Math.sin(sec * 1.9 + ray * 1.1)) * act12Weight;
          const tipX = cx + Math.sin(rayAngle) * rayLen;
          const tipY = horizonY - Math.cos(rayAngle) * rayLen;
          const rayGrad = ctx.createLinearGradient(cx, horizonY, tipX, tipY);
          rayGrad.addColorStop(0, `rgba(${auroraColor.join(',')}, ${rayAlpha.toFixed(3)})`);
          rayGrad.addColorStop(1, `rgba(${auroraColor.join(',')}, 0)`);
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(cx, horizonY);
          ctx.lineTo(
            cx + Math.sin(rayAngle - rayWidth) * rayLen,
            horizonY - Math.cos(rayAngle - rayWidth) * rayLen
          );
          ctx.lineTo(
            cx + Math.sin(rayAngle + rayWidth) * rayLen,
            horizonY - Math.cos(rayAngle + rayWidth) * rayLen
          );
          ctx.closePath();
          ctx.fill();
        }

        // Drifting glowing embers & stardust motes across Sky & Lake
        for (let i = 0; i < emberMotes.length; i += particleStep) {
          const mote = emberMotes[i];
          const my = ((mote.y - sec * mote.speedY + 4) % 1) * height;
          const mx =
            ((mote.x + Math.sin(sec * mote.swayFreq + mote.phase) * mote.swayAmp + 2) % 1) * width;
          const glowR = mote.size * 2.8;
          const emberGlow = ctx.createRadialGradient(mx, my, 0, mx, my, glowR);
          emberGlow.addColorStop(
            0,
            `rgba(250, 246, 236, ${(mote.alpha * act12Weight).toFixed(3)})`
          );
          emberGlow.addColorStop(
            0.35,
            `rgba(${emberColor.join(',')}, ${(mote.alpha * 0.85 * act12Weight).toFixed(3)})`
          );
          emberGlow.addColorStop(1, `rgba(${emberColor.join(',')}, 0)`);
          ctx.fillStyle = emberGlow;
          ctx.beginPath();
          ctx.arc(mx, my, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      const finalStart = mixRgb(lakeStart, palette.act4SilverLake, toMonoClimax);
      const finalMid = mixRgb(lakeMid, [241, 232, 210], toMonoClimax);
      const finalCore = mixRgb(lakeCore, [250, 246, 236], toMonoClimax);

      const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      lakeGrad.addColorStop(0, `rgb(${finalStart.join(',')})`);
      lakeGrad.addColorStop(0.55, `rgb(${finalMid.join(',')})`);
      lakeGrad.addColorStop(1, `rgb(${finalCore.join(',')})`);
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, horizonY, width, height - horizonY);

      // Calm plain lake surface (gentle center glow in Acts 1 & 2, zero noisy shimmer bars)
      if (act12Weight > 0.04) {
        const calmHalo = ctx.createRadialGradient(
          cx,
          horizonY + (height - horizonY) * 0.28,
          14,
          cx,
          horizonY + (height - horizonY) * 0.28,
          width * 0.45
        );
        calmHalo.addColorStop(0, `rgba(250, 246, 236, ${(0.18 * act12Weight).toFixed(3)})`);
        calmHalo.addColorStop(1, 'rgba(250, 246, 236, 0)');
        ctx.fillStyle = calmHalo;
        ctx.fillRect(0, horizonY, width, height - horizonY);
      }

      // Subtle glowing center reflection bloom on Blossom lake
      if (toPinkStorm > 0.2 && toMonoClimax < 0.95) {
        const lakeBloom = ctx.createRadialGradient(
          cx,
          horizonY + (height - horizonY) * 0.45,
          12,
          cx,
          horizonY + (height - horizonY) * 0.45,
          width * 0.48
        );
        lakeBloom.addColorStop(
          0,
          `rgba(250, 246, 236, ${(0.88 * toPinkStorm * (1 - toMonoClimax)).toFixed(2)})`
        );
        lakeBloom.addColorStop(1, 'rgba(233, 166, 183, 0)');
        ctx.fillStyle = lakeBloom;
        ctx.fillRect(0, horizonY, width, height - horizonY);
      }

      // 2. Animated Weathered Sky Texture Above Horizon ONLY (Lower Land/Lake Remains Serene & Plain)
      const skyGrungeAlpha = 1 - smoothstep(0.55, 0.76, p);
      if (grungeTex && skyGrungeAlpha > 0.01) {
        const driftX = Math.sin(sec * 1.15) * 38;
        const driftY = Math.cos(sec * 0.85) * 14;
        const breathScale = 1.16 + Math.sin(sec * 1.1) * 0.04;
        const gxW = width * breathScale;
        const gxH = height * breathScale;
        const gxX = (width - gxW) * 0.5 + driftX;
        const gxY = (height - gxH) * 0.5 + driftY;

        const streakPanSkyX = -((sec * 135) % width);

        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, horizonY + 1);
        ctx.clip();
        ctx.globalAlpha = skyGrungeAlpha * (0.76 + 0.1 * Math.sin(sec * 4.5));
        ctx.drawImage(grungeTex, gxX, gxY, gxW, gxH);
        if (inkStreakTex) {
          ctx.globalAlpha = skyGrungeAlpha * 0.92;
          ctx.drawImage(inkStreakTex, streakPanSkyX, 0, width, horizonY + 8);
          ctx.drawImage(inkStreakTex, streakPanSkyX + width, 0, width, horizonY + 8);
        }
        ctx.restore();
      }

      // 2.5 Sudden Glitch -> Temple-Colored Hills Starting Strictly From Land Border Upward
      drawAnimatedHorizonHills(ctx, width, horizonY, sec, p, cameraZoomOut, toMonoClimax);

      // Dark Forest top corner arches framing Act 3 sky
      if (toPinkStorm > 0.15 && toMonoClimax < 0.95) {
        const archAlpha = toPinkStorm * (1 - toMonoClimax);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, horizonY);
        ctx.clip();
        const skyArch = ctx.createRadialGradient(
          cx,
          horizonY * 0.85,
          width * 0.24,
          cx,
          horizonY * 0.85,
          width * 0.62
        );
        skyArch.addColorStop(0, 'rgba(20, 35, 27, 0)');
        skyArch.addColorStop(1, `rgba(14, 24, 18, ${(0.76 * archAlpha).toFixed(2)})`);
        ctx.fillStyle = skyArch;
        ctx.fillRect(0, 0, width, horizonY);
        ctx.restore();
      }

      // 3. Elevated Blossom Sun / Moon Halo Glitch-In Framing Behind the Temple Pyramid
      drawGlitchingBlossomSun(
        ctx,
        cx,
        width,
        height,
        horizonY,
        sec,
        p,
        cameraZoomOut,
        toBlue,
        isMobile
      );

      // 3.5 Sky Falling Stars / Shooting Stars (Acts 1–3) & Storm Lightning Strikes (late Act 2 -> Act 4)
      const starVisibility = (1 - smoothstep(0.79, 0.88, p)) * 0.95;
      drawSkyStarsAndFallingStars(ctx, width, horizonY, sec, starsData, starVisibility);

      const lightningStrength =
        Math.max(smoothstep(0.28, 0.46, p), smoothstep(0.55, 0.78, p)) *
        (1 - smoothstep(0.92, 0.98, p));
      drawSkyLightningStrikes(
        ctx,
        width,
        horizonY,
        sec,
        lightningBolts,
        lightningStrength,
        toMonoClimax > 0.45
      );

      // 4. Misty Silver Swirl Water Clouds (Act 4 — matches 00:12)
      drawMistyWaterClouds(ctx, width, horizonY, height, toMonoClimax);

      // 5. Diagonal Rain Streaks (subtle blue mist rain late in Act 2 -> full rain in Acts 3 & 4)
      const earlyBlueMist = smoothstep(0.32, 0.52, p) * 0.24 * (1 - toPinkStorm);
      const stormRain = smoothstep(0.52, 0.62, p) * (1 - smoothstep(0.92, 0.99, p));
      const rainStrength = Math.max(earlyBlueMist, stormRain);
      if (rainStrength > 0.01) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 0; i < rainDrops.length; i += particleStep) {
          const drop = rainDrops[i];
          const progressY = (drop.y + sec * drop.speed * 0.95) % 1;
          const progressX = (drop.x + sec * drop.speed * 0.26) % 1;
          const x1 = progressX * width;
          const y1 = progressY * horizonY;
          ctx.strokeStyle =
            toMonoClimax > 0.5
              ? `rgba(250, 246, 236, ${(drop.alpha * rainStrength * 0.92).toFixed(2)})`
              : `rgba(244, 200, 210, ${(drop.alpha * rainStrength * 0.84).toFixed(2)})`;
          ctx.lineWidth = drop.width;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x1 - drop.len * 0.32, y1 + drop.len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 6. Calligraphic 5-Score Silk Wind Flowing Down Across Temple Face to the Maiden (Acts 1–3)
      const ribbonAlpha = 1 - smoothstep(0.76, 0.85, p);
      const yAdjustVhWind = lerp(2.5, 0, cameraZoomOut);
      if (windCtx) {
        windCtx.clearRect(0, 0, width, height);
        drawTrebleSilkRibbon(
          windCtx,
          cx,
          horizonY,
          shrineScale,
          (yAdjustVhWind / 100) * height,
          p,
          now * 0.0014,
          ribbonAlpha
        );
      } else {
        drawTrebleSilkRibbon(
          ctx,
          cx,
          horizonY,
          shrineScale,
          (yAdjustVhWind / 100) * height,
          p,
          now * 0.0014,
          ribbonAlpha
        );
      }

      // 7. Act 4 Twin Crimson Beams Shooting Cleanly Upward + Soft Reflected Water Glow
      const beamIntensity = smoothstep(0.79, 0.87, p);
      if (beamIntensity > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        const flareR = Math.max(28, Math.min(width, height) * 0.38 * lerp(0.5, 1.5, beamIntensity));
        const flare = ctx.createRadialGradient(cx, horizonY, 8, cx, horizonY, flareR);
        flare.addColorStop(0, `rgba(250, 246, 236, ${(beamIntensity * 0.92).toFixed(2)})`);
        flare.addColorStop(0.32, `rgba(196, 92, 62, ${(beamIntensity * 0.82).toFixed(2)})`);
        flare.addColorStop(1, 'rgba(169, 76, 54, 0)');
        ctx.fillStyle = flare;
        ctx.beginPath();
        ctx.arc(cx, horizonY, flareR, 0, Math.PI * 2);
        ctx.fill();

        const pillarHalfSpread = isMobile
          ? lerp(82, 30, cameraZoomOut)
          : lerp(136, 46, cameraZoomOut);
        const beamW = isMobile
          ? lerp(12, 54, smoothstep(0.84, 0.94, p))
          : lerp(18, 92, smoothstep(0.84, 0.94, p));

        for (const sign of [-1, 1]) {
          const bx = cx + sign * pillarHalfSpread;
          const beamGrad = ctx.createLinearGradient(bx - beamW, 0, bx + beamW, 0);
          beamGrad.addColorStop(0, 'rgba(169, 76, 54, 0)');
          beamGrad.addColorStop(0.28, `rgba(196, 92, 62, ${(beamIntensity * 0.68).toFixed(2)})`);
          beamGrad.addColorStop(0.5, `rgba(250, 246, 236, ${(beamIntensity * 0.98).toFixed(2)})`);
          beamGrad.addColorStop(0.72, `rgba(196, 92, 62, ${(beamIntensity * 0.68).toFixed(2)})`);
          beamGrad.addColorStop(1, 'rgba(169, 76, 54, 0)');

          // Sharp skyward beams
          ctx.fillStyle = beamGrad;
          ctx.fillRect(bx - beamW, 0, beamW * 2, horizonY + 12);

          // Soft vertical water reflection beneath horizon fading downward
          ctx.save();
          ctx.globalAlpha = 0.42 * (1 - smoothstep(0.88, 0.96, p));
          ctx.fillStyle = beamGrad;
          ctx.fillRect(bx - beamW * 1.1, horizonY, beamW * 2.2, (height - horizonY) * 0.72);
          ctx.restore();
        }
        ctx.restore();
      }

      // 8. Click Ripples
      drawClickRipples(ctx, stateRef, now);

      // 9. Warm Ivory Flash Exit -> Crisp White Screen while Climax Japanese Text Finishes (0.85 -> 0.95)
      const whiteFlash = smoothstep(0.84, 0.94, p);
      if (whiteFlash > 0.01) {
        const toPureWhite = smoothstep(0.92, 0.965, p);
        const rC = Math.round(lerp(250, 255, toPureWhite));
        const gC = Math.round(lerp(246, 255, toPureWhite));
        const bC = Math.round(lerp(236, 255, toPureWhite));
        ctx.fillStyle = `rgba(${rC}, ${gC}, ${bC}, ${whiteFlash.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      // 10. Direct GPU Transform Updates matching e:\Downloads\intro.mp4 scroll cadence
      const fadeOut = 1 - smoothstep(0.84, 0.92, p);
      const maxLeadH = Math.max(cachedHeights.leftLead, cachedHeights.rightLead);
      const maxDescendH = Math.max(cachedHeights.leftDescend, cachedHeights.rightDescend);
      const leadSpanPx = Math.max(height * 1.6, height * 0.96 + maxLeadH + 36);
      const unifiedTriggerP = 0.01 + 0.54 * clamp01((height * 0.96 - height * 0.25) / leadSpanPx);

      const loadingFadeOut = 1 - smoothstep(0.76, 0.87, p);
      if (bottomLoadingRef.current) {
        bottomLoadingRef.current.style.opacity = String(loadingFadeOut);
      }
      const barFill = clamp01(p / 0.85);
      if (loadingProgressBarRef.current) {
        loadingProgressBarRef.current.style.transform = `scaleX(${barFill.toFixed(4)})`;
      }

      // Multilingual LOADING Subtitle Sequence: Japanese -> glitch -> Russian -> glitch -> Hebrew -> glitch -> English
      if (subtitleWordRef.current) {
        const { welcomeSubtitleJa, welcomeSubtitleRu, welcomeSubtitleHe, welcomeSubtitle } =
          SHRINE_INTRO_CONFIG.text;
        let subText = welcomeSubtitleJa;
        let subFont = '"Noto Serif JP", serif';
        let subTracking = '0.06em';
        let subDir = 'ltr';
        let subGlitch = 0;

        if (p < 0.19) {
          subText = welcomeSubtitleJa;
          subFont = '"Noto Serif JP", serif';
          subTracking = '0.06em';
        } else if (p < 0.24) {
          const step = Math.floor(((p - 0.19) / 0.05) * 6) % SUB_GLITCH_JA_RU.length;
          subText = SUB_GLITCH_JA_RU[step];
          subFont = '"Noto Sans", "Noto Serif JP", sans-serif';
          subTracking = '0.04em';
          subGlitch = 1;
        } else if (p < 0.4) {
          subText = welcomeSubtitleRu;
          subFont = '"Noto Sans", "Space Grotesk", sans-serif';
          subTracking = '0.02em';
        } else if (p < 0.45) {
          const step = Math.floor(((p - 0.4) / 0.05) * 6) % SUB_GLITCH_RU_HE.length;
          subText = SUB_GLITCH_RU_HE[step];
          subFont = '"Noto Sans Hebrew", "Noto Sans", sans-serif';
          subTracking = '0.04em';
          subGlitch = 1;
        } else if (p < 0.59) {
          subText = welcomeSubtitleHe;
          subFont = '"Noto Sans Hebrew", "Noto Sans", sans-serif';
          subTracking = '0.03em';
          subDir = 'rtl';
        } else if (p < 0.64) {
          const step = Math.floor(((p - 0.59) / 0.05) * 6) % SUB_GLITCH_HE_EN.length;
          subText = SUB_GLITCH_HE_EN[step];
          subFont = '"Space Grotesk", "Noto Sans Hebrew", sans-serif';
          subTracking = '0.04em';
          subGlitch = 1;
        } else {
          subText = welcomeSubtitle;
          subFont = '"Kaushan Script", cursive';
          subTracking = '0.04em';
        }

        if (subtitleWordRef.current.textContent !== subText) {
          subtitleWordRef.current.textContent = subText;
        }
        subtitleWordRef.current.style.fontFamily = subFont;
        subtitleWordRef.current.style.letterSpacing = subTracking;
        subtitleWordRef.current.dir = subDir;

        if (subtitleGlitchARef.current && subtitleGlitchBRef.current) {
          subtitleGlitchARef.current.style.fontFamily = subFont;
          subtitleGlitchBRef.current.style.fontFamily = subFont;
          subtitleGlitchARef.current.style.letterSpacing = subTracking;
          subtitleGlitchBRef.current.style.letterSpacing = subTracking;
          if (subGlitch > 0) {
            const jPhase = Math.floor(now / 36);
            const jxA = ((jPhase * 7) % 11) - 5;
            const jyA = ((jPhase * 3) % 5) - 2;
            const jxB = -jxA + (((jPhase * 5) % 7) - 3);
            const skew = jPhase % 2 === 0 ? 9 : -7;
            subtitleGlitchARef.current.textContent = subText;
            subtitleGlitchBRef.current.textContent = subText;
            subtitleGlitchARef.current.style.opacity = '0.9';
            subtitleGlitchBRef.current.style.opacity = '0.9';
            subtitleGlitchARef.current.style.transform = `translate3d(${jxA}px, ${jyA}px, 0) skewX(${skew}deg)`;
            subtitleGlitchBRef.current.style.transform = `translate3d(${jxB}px, ${-jyA}px, 0) skewX(${-skew}deg)`;
            subtitleWordRef.current.style.transform = `translate3d(${jxA * 0.35}px, 0, 0) skewX(${skew * 0.45}deg)`;
          } else {
            subtitleGlitchARef.current.style.opacity = '0';
            subtitleGlitchBRef.current.style.opacity = '0';
            subtitleWordRef.current.style.transform = 'translate3d(0, 0, 0) skewX(0deg)';
          }
        }
      }
      if (horizonSvgRef.current) {
        const waveBreath = act12Weight > 0.05 ? Math.sin(sec * 2.1) * 0.06 * act12Weight : 0;
        const horizonScaleY = lerp(1, 0.56, cameraZoomOut) + waveBreath;
        horizonSvgRef.current.style.transform = `translate3d(0, -50%, 0) scaleY(${horizonScaleY.toFixed(4)})`;
        horizonSvgRef.current.style.opacity = String(fadeOut);
      }
      if (shrineStageRef.current) {
        const yAdjustVh = lerp(2.5, 0, cameraZoomOut);
        const stageTransform = `translate3d(0, ${yAdjustVh.toFixed(2)}vh, 0) scale3d(${shrineScale.toFixed(4)}, ${shrineScale.toFixed(4)}, 1)`;
        shrineStageRef.current.style.transform = stageTransform;
        shrineStageRef.current.style.opacity = String(fadeOut);
        if (maidenStageRef.current) {
          maidenStageRef.current.style.transform = stageTransform;
          maidenStageRef.current.style.opacity = String(fadeOut);
        }
      }
      if (gridOverlayRef.current) {
        const gOp = smoothstep(0.55, 0.64, p) * (1 - smoothstep(0.8, 0.87, p));
        gridOverlayRef.current.style.opacity = String(gOp);
      }

      // Synchronized deterministic 4-train motion (Left: Tamil ↑ + Telugu ↓, Right: Japanese ↑ + Malayalam ↓)
      updateVerticalTrainPair(
        leftTextRef,
        leftTeluguTextRef,
        p,
        height,
        fadeOut,
        {
          lead: cachedHeights.leftLead,
          descend: cachedHeights.leftDescend,
          maxLead: maxLeadH,
          maxDescend: maxDescendH,
        },
        unifiedTriggerP
      );
      updateVerticalTrainPair(
        rightJapaneseTextRef,
        rightMalayalamTextRef,
        p,
        height,
        fadeOut,
        {
          lead: cachedHeights.rightLead,
          descend: cachedHeights.rightDescend,
          maxLead: maxLeadH,
          maxDescend: maxDescendH,
        },
        unifiedTriggerP
      );

      // Climax Calligraphy (光の女神となる): begins once 4-language trains clear (p=0.78), completes top exit on white screen before logo appears
      if (climaxTextRef.current) {
        const ct = clamp01((p - 0.78) / 0.205);
        const op = smoothstep(0.785, 0.825, p) * (1 - smoothstep(0.945, 0.985, p));
        const yVh = lerp(38, -62, ct);
        const cScale = lerp(0.96, 1.08, ct);
        climaxTextRef.current.style.transform = `translate3d(0, ${yVh.toFixed(2)}vh, 0) scale(${cScale.toFixed(3)})`;
        climaxTextRef.current.style.opacity = String(op);
      }

      // 11. Exact 2.0-second White Screen Crest Logo & Glitching WELCOME -> ようこそ -> வணக்கம் Finale (only after climax train finishes)
      const websiteReady = checkWebsiteReady();
      if (finaleWrapRef.current && finaleWordRef.current) {
        if (elapsed < FINALE_START_MS) {
          finaleWrapRef.current.style.opacity = '0';
          finaleWrapRef.current.style.transform = 'translate3d(0, 0, 0) scale(0.96)';
          if (backendNoticeRef.current) {
            backendNoticeRef.current.style.opacity = '0';
          }
        } else {
          const finaleElapsedMs = Math.max(0, elapsed - FINALE_START_MS);
          const extraWaitMs = Math.max(0, elapsed - durationMs);
          const isLoopWaiting = elapsed >= durationMs && !websiteReady;
          const ft = isLoopWaiting
            ? (finaleElapsedMs % FINALE_CYCLE_MS) / FINALE_CYCLE_MS
            : clamp01(finaleElapsedMs / FINALE_CYCLE_MS);

          const entryProgress = finaleElapsedMs / FINALE_CYCLE_MS;
          const inOp = entryProgress >= 0.12 ? 1 : smoothstep(0.0, 0.12, entryProgress);
          const fScale = lerp(0.96, 1.0, smoothstep(0, 0.2, Math.min(1, entryProgress)));
          finaleWrapRef.current.style.opacity = String(inOp);
          finaleWrapRef.current.style.transform = `translate3d(0, 0, 0) scale(${fScale.toFixed(3)})`;

          const { finaleEnglish, finaleJapanese, finaleTamil } = SHRINE_INTRO_CONFIG.text;
          let displayText = finaleEnglish;
          let displayTracking = '0.28em';
          let displayFont = '"Syne", "Space Grotesk", sans-serif';
          let glitchStrength = 0;

          if (ft < 0.27) {
            displayText = finaleEnglish;
            displayTracking = '0.28em';
            displayFont = '"Syne", "Space Grotesk", sans-serif';
          } else if (ft < 0.36) {
            // Glitch 1: WELCOME -> ようこそ
            const step = Math.floor(((ft - 0.27) / 0.09) * 5) % GLITCH_1_SAMPLES.length;
            displayText = GLITCH_1_SAMPLES[step];
            displayTracking = '0.2em';
            displayFont = '"Noto Serif JP", serif';
            glitchStrength = 1;
          } else if (ft < 0.62) {
            displayText = finaleJapanese;
            displayTracking = '0.2em';
            displayFont = '"Noto Serif JP", serif';
          } else if (ft < 0.71) {
            // Glitch 2: ようこそ -> வணக்கம்
            const step = Math.floor(((ft - 0.62) / 0.09) * 5) % GLITCH_2_SAMPLES.length;
            displayText = GLITCH_2_SAMPLES[step];
            displayTracking = '0.08em';
            displayFont = '"Noto Sans Tamil", sans-serif';
            glitchStrength = 1;
          } else if (ft < 0.91 || !isLoopWaiting) {
            displayText = finaleTamil;
            displayTracking = '0.04em';
            displayFont = '"Noto Sans Tamil", "Latha", sans-serif';
          } else {
            // Glitch 3 during wait loop: வணக்கம் -> WELCOME
            const step = Math.floor(((ft - 0.91) / 0.09) * 5) % GLITCH_3_SAMPLES.length;
            displayText = GLITCH_3_SAMPLES[step];
            displayTracking = '0.22em';
            displayFont = '"Syne", "Noto Sans Tamil", sans-serif';
            glitchStrength = 1;
          }

          if (finaleWordRef.current.textContent !== displayText) {
            finaleWordRef.current.textContent = displayText;
          }
          finaleWordRef.current.style.letterSpacing = displayTracking;
          finaleWordRef.current.style.fontFamily = displayFont;

          if (finaleGlitchARef.current && finaleGlitchBRef.current) {
            finaleGlitchARef.current.style.letterSpacing = displayTracking;
            finaleGlitchBRef.current.style.letterSpacing = displayTracking;
            finaleGlitchARef.current.style.fontFamily = displayFont;
            finaleGlitchBRef.current.style.fontFamily = displayFont;
            if (glitchStrength > 0) {
              const jitterPhase = Math.floor(now / 36);
              const jxA = ((jitterPhase * 7) % 11) - 5;
              const jyA = ((jitterPhase * 3) % 5) - 2;
              const jxB = -jxA + (((jitterPhase * 5) % 7) - 3);
              const skew = jitterPhase % 2 === 0 ? 10 : -8;
              finaleGlitchARef.current.textContent = displayText;
              finaleGlitchBRef.current.textContent = displayText;
              finaleGlitchARef.current.style.opacity = '0.9';
              finaleGlitchBRef.current.style.opacity = '0.9';
              finaleGlitchARef.current.style.transform = `translate3d(${jxA}px, ${jyA}px, 0) skewX(${skew}deg)`;
              finaleGlitchBRef.current.style.transform = `translate3d(${jxB}px, ${-jyA}px, 0) skewX(${-skew}deg)`;
              finaleWordRef.current.style.transform = `translate3d(${jxA * 0.4}px, 0, 0) skewX(${skew * 0.5}deg)`;
            } else {
              finaleGlitchARef.current.style.opacity = '0';
              finaleGlitchBRef.current.style.opacity = '0';
              finaleWordRef.current.style.transform = 'translate3d(0, 0, 0) skewX(0deg)';
            }
          }
          // After 3 seconds of looping white-screen glitch while still waiting on components/backend,
          // smoothly reveal "Please wait, the backend is connecting..." in the matching template
          if (backendNoticeRef.current) {
            if (isLoopWaiting && extraWaitMs >= BACKEND_NOTICE_DELAY_MS) {
              const noticeFade = smoothstep(
                BACKEND_NOTICE_DELAY_MS,
                BACKEND_NOTICE_DELAY_MS + 420,
                extraWaitMs
              );
              backendNoticeRef.current.style.opacity = String(noticeFade);
              backendNoticeRef.current.style.transform = `translate3d(0, ${((1 - noticeFade) * 8).toFixed(2)}px, 0)`;
            } else {
              backendNoticeRef.current.style.opacity = '0';
              backendNoticeRef.current.style.transform = 'translate3d(0, 8px, 0)';
            }
          }
        }
      }

      if (elapsed >= durationMs && websiteReady && !stateRef.current.dismissed) {
        dismissIntro();
        return;
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener('resize', syncSize);
      window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, reducedMotion, runId, dismissIntro, checkWebsiteReady]);

  const handleStageClick = useCallback(
    (e) => {
      if (e.target.closest('button')) return;

      const now = performance.now();
      stateRef.current.ripples.push({
        x: e.clientX || window.innerWidth / 2,
        y: e.clientY || window.innerHeight / 2,
        t0: now,
      });

      const { durationMs } = SHRINE_INTRO_CONFIG;
      const finaleStart = Math.max(2000, durationMs - 2000) / durationMs;
      const currentElapsed = now - stateRef.current.startTime + stateRef.current.boostOffsetMs;
      const currentGlobalP = clamp01(currentElapsed / durationMs);
      const currentShrineP = clamp01(currentGlobalP / finaleStart);
      if (currentShrineP < 0.78) {
        const targetGlobal = (currentShrineP < 0.54 ? 0.56 : 0.78) * finaleStart;
        const neededElapsed = targetGlobal * durationMs;
        if (neededElapsed > currentElapsed) {
          stateRef.current.boostOffsetMs += neededElapsed - currentElapsed;
        }
      } else if (currentGlobalP < finaleStart) {
        const neededElapsed = finaleStart * durationMs;
        if (neededElapsed > currentElapsed) {
          stateRef.current.boostOffsetMs += neededElapsed - currentElapsed;
        }
      } else if (checkWebsiteReady()) {
        dismissIntro();
      }
    },
    [dismissIntro, checkWebsiteReady]
  );

  const registerHostLifecycle = useCallback(() => {
    hasHostRef.current = true;
    return () => {
      hasHostRef.current = false;
    };
  }, []);

  const markComponentsReady = useCallback(() => {
    componentsReadyRef.current = true;
  }, []);

  const contextValue = useMemo(
    () => ({ isOpen, replayIntro, dismissIntro, registerHostLifecycle, markComponentsReady }),
    [isOpen, replayIntro, dismissIntro, registerHostLifecycle, markComponentsReady]
  );

  const { text } = SHRINE_INTRO_CONFIG;
  const tamilGraphemes = useMemo(
    () => splitVerticalGraphemes(text.leftScroll, 'ta'),
    [text.leftScroll]
  );
  const teluguGraphemes = useMemo(
    () => splitVerticalGraphemes(text.leftTeluguScroll, 'te'),
    [text.leftTeluguScroll]
  );
  const japaneseGraphemes = useMemo(
    () => splitVerticalGraphemes(text.rightJapaneseScroll, 'ja'),
    [text.rightJapaneseScroll]
  );
  const malayalamGraphemes = useMemo(
    () => splitVerticalGraphemes(text.rightMalayalamScroll, 'ml'),
    [text.rightMalayalamScroll]
  );

  return (
    <ToriiIntroContext.Provider value={contextValue}>
      {children}

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Torii Shrine loading cinematic"
          data-testid="torii-shrine-intro"
          data-act={actNumber}
          onClick={handleStageClick}
          className={`fixed inset-0 z-[200] flex cursor-pointer items-center justify-center overflow-hidden bg-[#14231B] select-none transition-opacity duration-500 ${
            closingFlash ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
          style={{ fontFamily: '"Noto Serif JP", "Yu Mincho", serif', touchAction: 'manipulation' }}
        >
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 block h-full w-full"
          />

          <MirroredHorizonCurves svgRef={horizonSvgRef} actNumber={actNumber} />

          <div
            ref={shrineStageRef}
            aria-hidden="true"
            className="pointer-events-none relative z-[3] flex h-screen w-full items-center justify-center will-change-transform"
          >
            <div className="relative flex h-full w-full max-w-[1160px] items-center justify-center">
              <MonumentalToriiTemple gridRef={gridOverlayRef} actNumber={actNumber} />
            </div>
          </div>

          <canvas
            ref={windCanvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[4] block h-full w-full"
          />

          <div
            ref={maidenStageRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[5] flex h-screen w-full items-center justify-center will-change-transform"
          >
            <div className="relative flex h-full w-full max-w-[1160px] items-center justify-center">
              <div className="absolute top-[34%] h-[40vh] max-h-[485px] min-h-[210px] w-auto sm:top-[32%] sm:h-[50vh] sm:min-h-[245px]">
                <ShrineMaidenHero />
              </div>
            </div>
          </div>

          {/* Left Side Pair: Tamil (bottom -> top) & Telugu (top -> down) with randomized horizontal locations */}
          <div
            className={`pointer-events-none absolute top-0 z-[5] flex items-start ${
              trainLocations.swapLeftOrder ? 'flex-row-reverse' : 'flex-row'
            } ${trainLocations.leftPosClass} ${trainLocations.leftGapClass}`}
          >
            <VerticalTrainColumn
              trainRef={leftTextRef}
              testId="intro-tamil-scroll"
              text={text.leftScroll}
              graphemes={tamilGraphemes}
              fontFamily='"Noto Sans Tamil", "Latha", sans-serif'
              initialTransform={
                reducedMotion ? 'translate3d(0, 8vh, 0)' : 'translate3d(0, 96vh, 0)'
              }
              initialOpacity={1}
              bright
            />
            <VerticalTrainColumn
              trainRef={leftTeluguTextRef}
              testId="intro-telugu-scroll"
              text={text.leftTeluguScroll}
              graphemes={teluguGraphemes}
              fontFamily='"Noto Sans Telugu", "Gautami", sans-serif'
              glyphClassName={TELUGU_TRAIN_GLYPH_CLASS}
              initialTransform={
                reducedMotion ? 'translate3d(0, 8vh, 0)' : 'translate3d(0, -140vh, 0)'
              }
              initialOpacity={reducedMotion ? 1 : 0}
              bright
            />
          </div>

          {/* Right Side Pair (symmetric): Japanese (bottom -> top) & Malayalam (top -> down) with randomized horizontal locations */}
          <div
            className={`pointer-events-none absolute top-0 z-[5] flex items-start ${
              trainLocations.swapRightOrder ? 'flex-row' : 'flex-row-reverse'
            } ${trainLocations.rightPosClass} ${trainLocations.rightGapClass}`}
          >
            <VerticalTrainColumn
              trainRef={rightJapaneseTextRef}
              testId="intro-japanese-scroll"
              text={text.rightJapaneseScroll}
              graphemes={japaneseGraphemes}
              fontFamily='"Noto Serif JP", "Yu Mincho", sans-serif'
              initialTransform={
                reducedMotion ? 'translate3d(0, 8vh, 0)' : 'translate3d(0, 96vh, 0)'
              }
              initialOpacity={1}
              bright
            />
            <VerticalTrainColumn
              trainRef={rightMalayalamTextRef}
              testId="intro-malayalam-scroll"
              text={text.rightMalayalamScroll}
              graphemes={malayalamGraphemes}
              fontFamily='"Noto Sans Malayalam", "Kartika", sans-serif'
              glyphClassName={MALAYALAM_TRAIN_GLYPH_CLASS}
              initialTransform={
                reducedMotion ? 'translate3d(0, 8vh, 0)' : 'translate3d(0, -140vh, 0)'
              }
              initialOpacity={reducedMotion ? 1 : 0}
              bright
            />
          </div>

          {/* Monumental Climax Calligraphy Streaming Through Twin Crimson Beams */}
          <div
            ref={climaxTextRef}
            data-testid="intro-climax-title"
            aria-label={text.climaxTitle}
            className="pointer-events-none absolute inset-0 z-[6] flex items-center justify-center will-change-transform"
            style={{
              opacity: 0,
              transform: 'translate3d(0, 34vh, 0)',
            }}
          >
            <div
              style={{
                writingMode: 'vertical-rl',
                textOrientation: 'upright',
                textShadow: '0 0 18px rgba(169, 76, 54, 0.96), 0 0 44px rgba(170, 137, 80, 0.85)',
              }}
              className="text-4xl font-black tracking-[0.08em] text-[#211F1B] sm:text-7xl md:text-8xl"
            >
              {text.climaxTitle}
            </div>
          </div>

          {/* Steady Centered Anime-Manga LOADING Typography */}
          <div
            ref={bottomLoadingRef}
            className="pointer-events-none fixed inset-x-0 bottom-5 z-[8] flex justify-center px-3 pb-[env(safe-area-inset-bottom,0px)] sm:bottom-8 sm:px-4"
          >
            <div
              data-testid="intro-loading-plaque"
              className="relative inline-flex max-w-[94vw] flex-col items-center text-center"
            >
              {/* Top Row: Clean Sakura Accents & Anime-Manga LOADING */}
              <div className="relative flex items-center justify-center gap-2.5 sm:gap-3.5">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
                >
                  <path
                    d="M12 2 C14.4 6 14.4 9.5 12 12 C9.6 9.5 9.6 6 12 2 Z M12 12 C15.8 9.4 19.3 9.4 22 12 C18.5 14.4 15.2 14.2 12 12 Z M12 12 C14.5 15.8 14.5 19.4 12 22 C9.5 18.6 9.5 15.2 12 12 Z M12 12 C8.5 14.4 5 14.4 2 12 C5.6 9.5 8.8 9.5 12 12 Z"
                    fill="#E9A6B7"
                  />
                  <circle cx="12" cy="12" r="2.2" fill="#AA8950" />
                </svg>

                <span
                  className="font-manga-outline relative text-base font-black tracking-[0.2em] text-[#FAF6EC] uppercase italic sm:text-2xl sm:tracking-[0.34em]"
                  style={{
                    WebkitTextStroke: '1px rgba(20, 35, 27, 0.92)',
                    paintOrder: 'stroke fill',
                    textShadow:
                      '2.5px 2.5px 0 #14231B, 4.5px 4.5px 0 rgba(170, 137, 80, 0.65), 0 0 12px rgba(20, 35, 27, 0.65)',
                  }}
                >
                  {text.loadingPrefix}
                </span>

                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
                >
                  <path
                    d="M12 2 C14.4 6 14.4 9.5 12 12 C9.6 9.5 9.6 6 12 2 Z M12 12 C15.8 9.4 19.3 9.4 22 12 C18.5 14.4 15.2 14.2 12 12 Z M12 12 C14.5 15.8 14.5 19.4 12 22 C9.5 18.6 9.5 15.2 12 12 Z M12 12 C8.5 14.4 5 14.4 2 12 C5.6 9.5 8.8 9.5 12 12 Z"
                    fill="#E9A6B7"
                  />
                  <circle cx="12" cy="12" r="2.2" fill="#AA8950" />
                </svg>
              </div>

              {/* Clean Steady Gold & Sakura Hairline Progress Slash */}
              <div
                aria-hidden="true"
                className="relative my-1.5 h-[2px] w-40 max-w-[78vw] -skew-x-12 overflow-hidden rounded-full bg-[#14231B]/35 sm:my-2 sm:w-64"
              >
                <div
                  ref={loadingProgressBarRef}
                  className="h-full w-full origin-left rounded-full will-change-transform"
                  style={{
                    transform: reducedMotion ? 'scaleX(1)' : 'scaleX(0.05)',
                    background: 'linear-gradient(90deg, #AA8950, #E9A6B7)',
                  }}
                />
              </div>

              {/* Multilingual Welcome Subtitle: Japanese -> glitch -> Russian -> glitch -> Hebrew -> glitch -> English */}
              <div className="relative inline-flex max-w-[92vw] items-center justify-center">
                <span
                  ref={subtitleGlitchARef}
                  aria-hidden="true"
                  className="pointer-events-none absolute text-center text-xs leading-snug font-normal text-[#A94C36] select-none sm:text-lg sm:whitespace-nowrap md:text-xl"
                  style={{ opacity: 0, clipPath: 'inset(10% 0 44% 0)' }}
                />
                <span
                  ref={subtitleGlitchBRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute text-center text-xs leading-snug font-normal text-[#E9A6B7] select-none sm:text-lg sm:whitespace-nowrap md:text-xl"
                  style={{ opacity: 0, clipPath: 'inset(46% 0 8% 0)' }}
                />
                <span
                  ref={subtitleWordRef}
                  data-testid="intro-loading-subtitle"
                  className="relative text-center text-xs leading-snug font-normal tracking-[0.06em] text-[#FAF6EC] will-change-transform sm:text-lg sm:whitespace-nowrap md:text-xl"
                  style={{
                    fontFamily: reducedMotion
                      ? '"Kaushan Script", cursive'
                      : '"Noto Serif JP", serif',
                    textShadow:
                      '0 1px 4px rgba(14, 24, 18, 0.96), 1.5px 2px 0 rgba(14, 24, 18, 0.88)',
                  }}
                >
                  {reducedMotion ? text.welcomeSubtitle : text.welcomeSubtitleJa}
                </span>
              </div>
            </div>
          </div>

          {/* White-Screen 2s Crest Logo + Glitching WELCOME -> Japanese -> Tamil Finale */}
          <div
            ref={finaleWrapRef}
            data-testid="intro-finale-screen"
            className="pointer-events-none fixed inset-0 z-[12] flex flex-col items-center justify-center bg-white px-4 text-center will-change-transform sm:px-6"
            style={{
              opacity: reducedMotion ? 1 : 0,
              transform: 'translate3d(0, 0, 0) scale(0.96)',
            }}
          >
            <img
              src={commanderCrestLogo}
              alt="Commander crest emblem"
              className="h-24 w-auto mix-blend-multiply select-none sm:h-36 md:h-44"
            />
            <div className="relative mt-5 inline-flex items-center justify-center sm:mt-6">
              <span
                ref={finaleGlitchARef}
                aria-hidden="true"
                className="font-display pointer-events-none absolute text-xl font-black text-[#A94C36] select-none sm:text-4xl"
                style={{ opacity: 0, clipPath: 'inset(12% 0 42% 0)', letterSpacing: '0.28em' }}
              />
              <span
                ref={finaleGlitchBRef}
                aria-hidden="true"
                className="font-display pointer-events-none absolute text-xl font-black text-[#294C36] select-none sm:text-4xl"
                style={{ opacity: 0, clipPath: 'inset(48% 0 10% 0)', letterSpacing: '0.28em' }}
              />
              <span
                ref={finaleWordRef}
                data-testid="intro-finale-word"
                className="font-display relative text-xl font-black text-[#14231B] sm:text-4xl"
                style={{ letterSpacing: reducedMotion ? '0.04em' : '0.28em' }}
              >
                {reducedMotion ? text.finaleTamil : text.finaleEnglish}
              </span>
            </div>

            {/* Floating Anime-Manga Template Backend Connecting Notice after 3s wait loop */}
            <div
              ref={backendNoticeRef}
              data-testid="intro-backend-connecting"
              aria-live="polite"
              className="relative mt-6 inline-flex max-w-[90vw] flex-col items-center text-center will-change-transform sm:mt-7"
              style={{
                opacity: reducedMotion && showReducedBackendNotice ? 1 : 0,
                transform:
                  reducedMotion && showReducedBackendNotice
                    ? 'translate3d(0, 0, 0)'
                    : 'translate3d(0, 8px, 0)',
              }}
            >
              <div className="mb-1.5 h-[1.5px] w-28 -skew-x-12 bg-gradient-to-r from-[#AA8950]/0 via-[#AA8950] to-[#A94C36]/0 sm:w-36" />
              <div className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#A94C36]"
                />
                <span
                  className="font-anime-script text-sm tracking-[0.03em] text-[#14231B] sm:text-base"
                  style={{ textShadow: '1px 1px 0 rgba(170, 137, 80, 0.35)' }}
                >
                  {text.backendConnectingText}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </ToriiIntroContext.Provider>
  );
}
