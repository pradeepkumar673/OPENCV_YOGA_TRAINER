let paletteSynced = false;
let delegationAttached = false;
let registryBootstrapped = false;
let sfxWordIndex = 0;

function isJsdomEnvironment() {
  return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
}

function ensureSakugaRegistry() {
  if (registryBootstrapped || typeof window === 'undefined' || isJsdomEnvironment()) return;
  registryBootstrapped = true;
  void import('./sakugaRegistry.js').then(() => {
    syncSakugaTheme();
  });
}

const MANGA_SFX_WORDS = ['FLOW!', 'ALIGN!', 'STEADY!', 'CALM!', 'POISE!', 'ZEN!', 'BREATHE'];
const CALLOUT_THEMES = [
  { bg: '#183629', fg: '#FAF7EF', stroke: '#10271D' }, // Dark Evergreen + Soft Ivory
  { bg: '#B9A16A', fg: '#10271D', stroke: '#10271D' }, // Natural Gold + Deep Forest
  { bg: '#F3EBD8', fg: '#10271D', stroke: '#10271D' }, // Warm Cream + Deep Forest
  { bg: '#8A9C79', fg: '#FAF7EF', stroke: '#10271D' }, // Muted Sage + Soft Ivory
];

let calloutCanvas = null;
let calloutCtx = null;
let calloutRafId = 0;
const activeCallouts = [];

function ensureCalloutCanvas() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
    return null;
  }
  if (!calloutCanvas || !document.body.contains(calloutCanvas)) {
    calloutCanvas = document.createElement('canvas');
    calloutCanvas.setAttribute('aria-hidden', 'true');
    calloutCanvas.setAttribute('data-sakuga-callout-canvas', 'true');
    Object.assign(calloutCanvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '2147483647',
    });
    document.body.appendChild(calloutCanvas);
    try {
      calloutCtx = calloutCanvas.getContext('2d');
    } catch {
      calloutCtx = null;
    }
  }
  if (!calloutCtx || typeof calloutCtx.fillText !== 'function') {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (calloutCanvas.width !== Math.round(w * dpr) || calloutCanvas.height !== Math.round(h * dpr)) {
    calloutCanvas.width = Math.round(w * dpr);
    calloutCanvas.height = Math.round(h * dpr);
  }
  calloutCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx: calloutCtx, width: w, height: h };
}

function drawMiniStarburst(ctx, cx, cy, rx, ry, spikes, fill, stroke) {
  const total = spikes * 2;
  ctx.beginPath();
  for (let i = 0; i < total; i += 1) {
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    const isOuter = i % 2 === 0;
    const scaleR = isOuter ? (i % 4 === 0 ? 1.06 : 0.94) : 0.64;
    const px = cx + Math.cos(angle) * rx * scaleR;
    const py = cy + Math.sin(angle) * ry * scaleR;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  // Hard offset editorial drop shadow
  ctx.save();
  ctx.translate(2.5, 3);
  ctx.fillStyle = '#10271D';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function renderCalloutsFrame(now) {
  calloutRafId = 0;
  const surface = ensureCalloutCanvas();
  if (!surface) {
    activeCallouts.length = 0;
    return;
  }
  const { ctx, width, height } = surface;
  ctx.clearRect(0, 0, width, height);

  for (let i = activeCallouts.length - 1; i >= 0; i -= 1) {
    if (now - activeCallouts[i].startTime >= activeCallouts[i].duration) {
      activeCallouts.splice(i, 1);
    }
  }

  for (const item of activeCallouts) {
    const t = Math.max(0, Math.min(1, (now - item.startTime) / item.duration));
    // Snappy elastic pop: 0 -> 1.18 at t=0.18 -> settle 1.0 -> gentle shrink fade at end
    let scale = 1;
    if (t < 0.16) {
      const k = t / 0.16;
      scale = 0.42 + 0.76 * (1 - Math.pow(1 - k, 2.2));
    } else if (t < 0.34) {
      const k = (t - 0.16) / 0.18;
      scale = 1.18 - 0.18 * k;
    } else if (t > 0.72) {
      const k = (t - 0.72) / 0.28;
      scale = 1 - 0.16 * k;
    }
    const alpha = t > 0.74 ? Math.max(0, 1 - (t - 0.74) / 0.26) : 1;
    const xPos = item.x + item.xDrift * t;
    const yPos = item.y - 24 * Math.pow(t, 0.72);
    const angleRad = ((item.tilt + 5 * t) * Math.PI) / 180;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(xPos, yPos);
    ctx.rotate(angleRad);
    ctx.scale(scale, scale);

    ctx.font = 'italic 900 13px "Arial Black", "Impact", "Noto Sans", sans-serif';
    const textW = Math.max(44, ctx.measureText(item.word).width);
    const rx = textW * 0.76 + 16;
    const ry = 22;

    drawMiniStarburst(ctx, 0, 0, rx, ry, 9, item.theme.bg, item.theme.stroke);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (item.theme.fg !== '#10271D') {
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#10271D';
      ctx.strokeText(item.word, 0, 1);
    }
    ctx.fillStyle = item.theme.fg;
    ctx.fillText(item.word, 0, 1);
    ctx.restore();
  }

  if (activeCallouts.length > 0) {
    calloutRafId = window.requestAnimationFrame(renderCalloutsFrame);
  } else {
    ctx.clearRect(0, 0, width, height);
  }
}

/**
 * Spawns a crisp small serrated manga comic callout ("BANG!", "DANG!", "BAM!", "DON!!")
 * anchored cleanly beside the user's cursor so it stays sharp over both light and dark sections.
 */
export function spawnMangaSfxWord(clientX, clientY, customWord = null) {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) return;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  } catch {
    return;
  }
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY) || (clientX === 0 && clientY === 0)) {
    return;
  }

  const idx = sfxWordIndex;
  const word = customWord || MANGA_SFX_WORDS[idx % MANGA_SFX_WORDS.length];
  const theme = CALLOUT_THEMES[idx % CALLOUT_THEMES.length];
  const tilt = idx % 2 === 0 ? -11 : 9;
  const sideOffset = idx % 2 === 0 ? -44 : 44;
  const xDrift = idx % 2 === 0 ? -12 : 12;
  sfxWordIndex += 1;

  const safeX = Math.max(70, Math.min(window.innerWidth - 70, clientX + sideOffset));
  const safeY = Math.max(48, Math.min(window.innerHeight - 38, clientY - 34));

  const surface = ensureCalloutCanvas();
  if (!surface) return;

  activeCallouts.push({
    word,
    theme,
    tilt,
    x: safeX,
    y: safeY,
    xDrift,
    startTime: performance.now(),
    duration: 920,
  });

  if (!calloutRafId) {
    calloutRafId = window.requestAnimationFrame(renderCalloutsFrame);
  }
}

/**
 * Triggers authentic canvas Sakuga VFX + manga SFX effort directly at any mouse click point.
 */
export function fireSakugaAtPoint(clientX, clientY, word = null) {
  if (typeof window === 'undefined' || isJsdomEnvironment()) return;
  ensureSakugaRegistry();
  syncSakugaTheme();
  const fx = window.SakugaFX;
  if (!fx || fx.calm) return;

  const cx = clientX + (window.scrollX || 0);
  const cy = clientY + (window.scrollY || 0);

  try {
    fx.burst?.(cx, cy, { r: 38, spikes: 11, life: 0.3 });
    fx.shards?.(cx, cy, { n: 6, speed: 185, size: 6, life: 0.48, arc: 6.28, grav: 240 });
    fx.ticks?.(cx + 6, cy - 8, { dir: -1.0, n: 3, r: 4, len: 13, fan: 0.46, life: 0.3 });
    fx.puff?.(cx, cy + 4, { size: 6.5, n: 3, vx: 0, vy: -18, life: 0.38 });
    fx.kira?.(cx - 10, cy - 12, { r: 10, life: 0.44 });
    spawnMangaSfxWord(clientX, clientY, word);
  } catch {
    // Ignore benign canvas errors in headless environments
  }
}

/**
 * Harmonizes window.SakugaFX palette & CSS variables with our Deep Forest / Warm Cream /
 * Natural Gold / Muted Sage visual system while preserving all interactive FX physics.
 */
export function syncSakugaTheme() {
  if (typeof window === 'undefined' || paletteSynced) return;
  const fx = window.SakugaFX;
  if (!fx) return;

  try {
    if (fx.tune) {
      fx.tune.accent = '#B9A16A';
      fx.tune.fxScale = 0.88;
      fx.tune.stiffness = 1.05;
    }
    if (fx.P) {
      fx.P.fill = '#FAF7EF';
      fx.P.shade = '#8A9C79';
      fx.P.shadeDeep = '#B9A16A';
      fx.P.line = '#183629';
      fx.P.ink = '#10271D';
      fx.P.accent = '#B9A16A';
      fx.P.sfx = ['#10271D', '#FAF7EF'];
    }
    const root = document.documentElement?.style;
    if (root) {
      root.setProperty('--sk-card', '#FAF7EF');
      root.setProperty('--sk-ink', '#242923');
      root.setProperty('--sk-dim', '#556348');
      root.setProperty('--sk-soft', '#B9A16A');
      root.setProperty('--sk-pri', '#183629');
      root.setProperty('--sk-pri-ink', '#FAF7EF');
      root.setProperty('--sk-acc', '#B9A16A');
      root.setProperty('--sk-track', '#F3EBD8');
      root.setProperty('--sk-btn-line', '#B9A16A');
      root.setProperty('--sk-alt-line', '#8A9C79');
      root.setProperty('--sk-tick', '#B9A16A');
      root.setProperty('--sk-fill', '#8A9C79');
      root.setProperty('--sk-on-pri', '#FAF7EF');
    }
    paletteSynced = true;
  } catch {
    // Graceful no-op in non-DOM test environments
  }
}

function pulseSquash(el, strength = 'normal') {
  if (!el || typeof el.animate !== 'function') return;
  const scaleDown = strength === 'hero' ? 'scale(1.06, 0.91)' : 'scale(1.03, 0.95)';
  const scaleRebound = strength === 'hero' ? 'scale(0.97, 1.04)' : 'scale(0.99, 1.02)';
  try {
    el.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: scaleDown, offset: 0.25 },
        { transform: scaleRebound, offset: 0.65 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
  } catch {
    // Web Animations API may be absent in unit-test jsdom
  }
}

/**
 * Triggers real canvas-drawn Sakuga VFX (spiky bursts, crystal shards, smoke puffs,
 * speed wedges, slashes, or sakura star sparkles) anchored cleanly to the target element.
 */
export function fireSakugaEffect(target, kind = 'primary') {
  if (
    typeof window === 'undefined' ||
    isJsdomEnvironment() ||
    !target ||
    typeof target.getBoundingClientRect !== 'function'
  ) {
    return;
  }
  ensureSakugaRegistry();
  syncSakugaTheme();
  const fx = window.SakugaFX;
  if (!fx || fx.calm) return;

  const rect = target.getBoundingClientRect();
  if (!rect || (rect.width === 0 && rect.height === 0)) return;
  const cx = rect.left + (window.scrollX || 0) + rect.width / 2;
  const cy = rect.top + (window.scrollY || 0) + rect.height / 2;
  const halfW = rect.width / 2;
  const halfH = rect.height / 2;

  try {
    if (kind === 'press') {
      fx.ticks?.(cx, cy - halfH - 4, {
        dir: -Math.PI / 2,
        n: 3,
        r: 4,
        len: 11,
        fan: 0.55,
        life: 0.24,
      });
      fx.lines?.(cx, cy + halfH + 4, { n: 2, dir: 0, len: 12, spread: 0.14, life: 0.2 });
      return;
    }

    if (kind === 'hero' || kind === 'primary' || kind === 'submit') {
      pulseSquash(target, 'hero');
      fx.burst?.(cx, cy, {
        r: Math.min(72, Math.max(42, rect.width * 0.42)),
        spikes: 13,
        life: 0.36,
      });
      fx.shards?.(cx, cy, { n: 8, speed: 210, size: 7, life: 0.65, arc: 6.28, grav: 260 });
      fx.puff?.(cx - halfW - 4, cy + halfH * 0.4, { size: 9, n: 4, vx: -36, vy: -18, life: 0.52 });
      fx.puff?.(cx + halfW + 4, cy + halfH * 0.4, { size: 9, n: 4, vx: 36, vy: -18, life: 0.52 });
      fx.kira?.(cx + halfW - 6, cy - halfH + 4, { r: 12, life: 0.65 });
      return;
    }

    if (kind === 'destructive' || kind === 'danger') {
      pulseSquash(target, 'hero');
      const prevAccent = fx.P?.accent;
      const prevShade = fx.P?.shade;
      if (fx.P) {
        fx.P.accent = '#C96D61';
        fx.P.shade = '#C96D61';
      }
      fx.slash?.(cx - halfW * 0.7, cy - 6, {
        len: Math.max(44, rect.width * 0.8),
        dir: 0.12,
        life: 0.32,
      });
      fx.burst?.(cx, cy, { r: 48, spikes: 11, life: 0.32 });
      fx.shards?.(cx, cy, { n: 7, speed: 230, size: 7, life: 0.55, arc: 6.28, grav: 280 });
      if (fx.P) {
        fx.P.accent = prevAccent ?? '#B9A16A';
        fx.P.shade = prevShade ?? '#8A9C79';
      }
      return;
    }

    if (kind === 'toggle' || kind === 'checkbox' || kind === 'radio') {
      pulseSquash(target, 'normal');
      fx.ticks?.(cx, cy - halfH - 2, {
        dir: -Math.PI / 2,
        n: 3,
        r: 4,
        len: 13,
        fan: 0.5,
        life: 0.32,
      });
      fx.kira?.(cx + halfW + 2, cy - halfH, { r: 10, life: 0.55 });
      fx.puff?.(cx, cy, { size: 7, n: 3, vx: 12, vy: -20, life: 0.4 });
      return;
    }

    if (kind === 'header' || kind === 'nav') {
      pulseSquash(target, 'hero');
      const burstRadius = Math.min(60, Math.max(36, rect.width * 0.45));
      fx.burst?.(cx, cy, {
        r: burstRadius,
        spikes: 14,
        life: 0.36,
      });
      fx.shards?.(cx, cy, { n: 7, speed: 205, size: 6.5, life: 0.58, arc: 6.28, grav: 240 });
      fx.puff?.(cx - halfW - 3, cy + halfH * 0.25, {
        size: 7.5,
        n: 4,
        vx: -28,
        vy: -14,
        life: 0.46,
      });
      fx.puff?.(cx + halfW + 3, cy + halfH * 0.25, {
        size: 7.5,
        n: 4,
        vx: 28,
        vy: -14,
        life: 0.46,
      });
      fx.donut?.(cx + 4, cy - halfH - 8, { r: 14, vx: 14, vy: -32, life: 0.65 });
      fx.ticks?.(cx + halfW * 0.45, cy - halfH - 2, {
        dir: -0.95,
        n: 3,
        r: 4,
        len: 14,
        fan: 0.4,
        life: 0.34,
      });
      fx.kira?.(cx + halfW - 4, cy - halfH + 2, { r: 11, life: 0.55 });
      return;
    }

    if (kind === 'tab') {
      pulseSquash(target, 'normal');
      fx.burst?.(cx, cy, { r: 36, spikes: 11, life: 0.28 });
      fx.shards?.(cx, cy, { n: 5, speed: 170, size: 5.5, life: 0.48, arc: 6.28, grav: 220 });
      fx.ticks?.(cx + halfW * 0.4, cy - 4, {
        dir: -0.9,
        n: 3,
        r: 4,
        len: 12,
        fan: 0.38,
        life: 0.32,
      });
      fx.kira?.(cx, cy + halfH, { r: 10, life: 0.48 });
      return;
    }

    if (kind === 'input') {
      fx.pebble?.(cx + halfW - 14, cy, { n: 2, size: 3.5, vx: 22, vy: -35, life: 0.35 });
      fx.kira?.(cx - halfW + 10, cy - halfH, { r: 7, life: 0.35 });
      return;
    }

    // Default interactive control (secondary / outline / CTA link / pagination / card button)
    pulseSquash(target, 'hero');
    fx.burst?.(cx, cy, {
      r: Math.min(62, Math.max(38, rect.width * 0.38)),
      spikes: 13,
      life: 0.34,
    });
    fx.shards?.(cx, cy, { n: 7, speed: 195, size: 6.5, life: 0.58, arc: 6.28, grav: 250 });
    fx.puff?.(cx - halfW - 3, cy + halfH * 0.3, { size: 8, n: 4, vx: -30, vy: -14, life: 0.48 });
    fx.puff?.(cx + halfW + 3, cy + halfH * 0.3, { size: 8, n: 4, vx: 30, vy: -14, life: 0.48 });
    fx.donut?.(cx, cy - halfH - 10, { r: 16, vx: 12, vy: -36, life: 0.7 });
    fx.ticks?.(cx + halfW * 0.35, cy - halfH * 0.2, {
      dir: -1.05,
      n: 3,
      r: 4,
      len: 14,
      fan: 0.42,
      life: 0.38,
    });
    fx.wob?.(cx - halfW - 4, cy, { dir: -1, r: 7, life: 0.26 });
    fx.kira?.(cx + halfW - 4, cy - halfH + 2, { r: 11, life: 0.55 });
  } catch {
    // Ignore benign canvas errors in headless environments
  }
}

/**
 * Triggers the SakugaTooltip manga speech-bubble entrance FX (puffs + speed ticks + hollow sfx)
 * synchronized with header navigation tooltips on hover or focus without the hover ring.
 */
export function fireSakugaTooltipPop(bubbleEl) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  syncSakugaTheme();
  const fx = window.SakugaFX;
  if (!fx || fx.calm) return () => {};

  try {
    const timer = window.setTimeout(() => {
      if (!bubbleEl || typeof bubbleEl.getBoundingClientRect !== 'function') return;
      const c = bubbleEl.getBoundingClientRect();
      if (c.width === 0 && c.height === 0) return;
      const csx = window.scrollX || 0;
      const csy = window.scrollY || 0;
      const cx = c.left + csx + c.width / 2;
      const cy = c.top + csy + c.height / 2;

      fx.puff?.(cx - c.width / 2 - 6, cy - 6, { size: 7, n: 4, vx: -14, vy: -8, life: 0.7 });
      fx.puff?.(cx + c.width / 2 + 8, cy + 8, { size: 7, n: 4, vx: 14, vy: -5, life: 0.7 });
      fx.ticks?.(cx + c.width / 2 - 2, cy - c.height / 2 - 4, {
        dir: -1.0,
        n: 3,
        r: 4,
        len: 14,
        fan: 0.36,
        life: 0.45,
      });
      if (typeof fx.hollow === 'function' && typeof fx.sfx === 'function') {
        fx.sfx('kachi', cx + 4, cy + c.height / 2 + 18, {
          size: 74,
          rot: -0.06,
          life: 0.65,
          ...fx.hollow(),
        });
      }
    }, 105);

    return () => window.clearTimeout(timer);
  } catch {
    return () => {};
  }
}

/**
 * Legacy helper retained as a harmless no-op because dropdowns now use pure sakura petal
 * showers without Sakuga blast/burst FX.
 */
export function fireSakugaDropdownBurst() {
  // Intentionally disabled: dropdowns unfurl smoothly with falling sakura petals only.
}

function classifyInteractiveElement(el) {
  if (!el || typeof el.matches !== 'function') return null;

  const variant = el.getAttribute?.('data-sakuga-variant');
  if (variant === 'destructive' || variant === 'danger') return 'destructive';
  if (variant === 'header') return 'header';
  if (variant === 'primary' || el.getAttribute?.('type') === 'submit') return 'primary';
  if (variant) return 'secondary';

  if (el.closest?.('header')) return 'header';

  const role = el.getAttribute?.('role');
  if (role === 'tab') return 'tab';
  if (role === 'switch' || role === 'checkbox' || role === 'radio') return 'toggle';
  if (role === 'slider') return 'primary';

  const tag = el.tagName;
  if (tag === 'INPUT') {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (type === 'checkbox' || type === 'radio') return 'toggle';
    return 'input';
  }
  if (tag === 'SELECT') return 'toggle';
  if (tag === 'A') {
    return el.closest('nav') ? 'header' : 'secondary';
  }
  if (tag === 'BUTTON' || role === 'button') {
    const label = (el.textContent || el.getAttribute('aria-label') || '').toLowerCase();
    if (label.includes('delete') || label.includes('remove') || label.includes('reject')) {
      return 'destructive';
    }
    if (
      label.includes('check') ||
      label.includes('estimate') ||
      label.includes('generate') ||
      label.includes('save') ||
      label.includes('confirm') ||
      label.includes('create') ||
      label.includes('submit') ||
      label.includes('details')
    ) {
      return 'primary';
    }
    return 'secondary';
  }
  return null;
}

function shouldSkipSakugaBlast(target) {
  if (!target || typeof target.closest !== 'function') return true;
  if (target.hasAttribute('data-sakuga-handled') || target.hasAttribute('data-sakuga-skip')) {
    return true;
  }
  if (target.closest('[data-sakuga-skip="true"]')) return true;
  if (target.closest('[data-slot="confidential-folder"]')) return true;
  if (target.tagName === 'SELECT') return true;
  if (
    target.closest(
      '[aria-haspopup="listbox"], [aria-haspopup="menu"], [role="listbox"], [role="menu"], [role="option"], [role="menuitem"], select'
    )
  ) {
    return true;
  }
  return false;
}

const DROPDOWN_SELECTOR =
  'select, option, [aria-haspopup="listbox"], [aria-haspopup="menu"], [aria-haspopup="true"], [role="combobox"], [role="listbox"], [role="menu"], [role="option"], [role="menuitem"]';

function isDropdownControl(node) {
  return Boolean(node && typeof node.closest === 'function' && node.closest(DROPDOWN_SELECTOR));
}

function isInsideNativeSakugaHost(event) {
  const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
  return path.some((node) => node?.tagName && String(node.tagName).startsWith('SAKUGA-'));
}

/**
 * Installs delegated Sakuga VFX listeners across every mouse click anywhere on the site
 * (including dropdown triggers & menu items) as well as buttons, links, tabs, and inputs.
 */
export function attachGlobalSakugaDelegation() {
  if (typeof document === 'undefined' || delegationAttached || isJsdomEnvironment())
    return () => {};
  ensureSakugaRegistry();
  syncSakugaTheme();

  const SELECTOR =
    'button:not(:disabled), a[href], [role="button"]:not([aria-disabled="true"]), [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="slider"]';

  const isExcluded = (node) =>
    !node ||
    typeof node.closest !== 'function' ||
    Boolean(node.closest('[data-testid="torii-shrine-intro"]')) ||
    Boolean(node.closest('[data-testid="sanctuary-intro"]')) ||
    Boolean(node.closest('[data-testid="kolam-route-transition"]')) ||
    Boolean(node.closest('[data-sakuga-skip="true"]')) ||
    Boolean(node.closest('[data-slot="confidential-folder"]'));

  let lastDropdownFxTime = 0;

  const onPointerDown = (event) => {
    if (isInsideNativeSakugaHost(event)) return;
    if (isExcluded(event.target)) return;
    if (isDropdownControl(event.target)) {
      if (
        Number.isFinite(event.clientX) &&
        Number.isFinite(event.clientY) &&
        !(event.clientX === 0 && event.clientY === 0)
      ) {
        lastDropdownFxTime = performance.now();
        fireSakugaAtPoint(event.clientX, event.clientY);
      }
      return;
    }
    const target = event.target?.closest?.(SELECTOR);
    if (target && !shouldSkipSakugaBlast(target)) {
      fireSakugaEffect(target, 'press');
    }
  };

  const onClick = (event) => {
    if (isInsideNativeSakugaHost(event)) return;
    if (isExcluded(event.target)) return;

    if (isDropdownControl(event.target)) {
      if (
        event.detail > 0 &&
        Number.isFinite(event.clientX) &&
        Number.isFinite(event.clientY) &&
        performance.now() - lastDropdownFxTime > 400
      ) {
        fireSakugaAtPoint(event.clientX, event.clientY);
      }
      return;
    }

    const target = event.target?.closest?.(SELECTOR);
    if (target) {
      if (!shouldSkipSakugaBlast(target)) {
        const kind = classifyInteractiveElement(target);
        if (kind) fireSakugaEffect(target, kind);
      }
      return;
    }

    // Fire Sakuga impact + manga sound effort wherever the user clicks on the page
    if (event.detail > 0 && Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) {
      fireSakugaAtPoint(event.clientX, event.clientY);
    }
  };

  const onKeyDown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (isInsideNativeSakugaHost(event)) return;
    const target = event.target?.closest?.(SELECTOR);
    if (shouldSkipSakugaBlast(target)) return;
    if (event.key === ' ' && target.tagName === 'A') return;
    const kind = classifyInteractiveElement(target);
    if (kind) fireSakugaEffect(target, kind);
  };

  const onChange = (event) => {
    if (isInsideNativeSakugaHost(event)) return;
    const target = event.target?.closest?.('input[type="checkbox"], input[type="radio"]');
    if (!target || shouldSkipSakugaBlast(target)) return;
    fireSakugaEffect(target, 'toggle');
  };

  let lastInputFx = 0;
  const onInput = (event) => {
    const now = performance.now();
    if (now - lastInputFx < 110) return;
    lastInputFx = now;
    if (isInsideNativeSakugaHost(event)) return;
    const target = event.target?.closest?.(
      'input:not([type="checkbox"]):not([type="radio"]), textarea'
    );
    if (!target) return;
    fireSakugaEffect(target, 'input');
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('change', onChange, true);
  document.addEventListener('input', onInput, true);

  delegationAttached = true;

  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('change', onChange, true);
    document.removeEventListener('input', onInput, true);
    delegationAttached = false;
  };
}
