(function () {
  'use strict';

  const THEMES = ['aurora', 'orbit', 'constellation', 'minimal'];
  const THEME_LABELS = {
    aurora: 'Aurora',
    orbit: 'Órbita',
    constellation: 'Constelación',
    minimal: 'Minimal',
  };
  const STORAGE_THEME_KEY = 'alwayson.theme';

  // ---------------------------------------------------------------------------
  // Formatting & small helpers
  // ---------------------------------------------------------------------------
  function formatDuration(ms) {
    const safeSec = Math.floor(Math.max(0, ms) / 1000);
    const hours = Math.floor(safeSec / 3600);
    const minutes = Math.floor((safeSec % 3600) / 60);
    const seconds = safeSec % 60;
    return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
  }

  function formatClock(date) {
    return (
      String(date.getHours()).padStart(2, '0') +
      ':' +
      String(date.getMinutes()).padStart(2, '0')
    );
  }

  function loadSavedTheme() {
    try {
      const value = window.localStorage.getItem(STORAGE_THEME_KEY);
      if (value && THEMES.includes(value)) {
        return value;
      }
    } catch (_) {
      // Ignore storage errors (private mode / restricted file://)
    }
    return 'aurora';
  }

  function saveTheme(theme) {
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch (_) {
      // Ignore storage errors
    }
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  // ---------------------------------------------------------------------------
  // AmbientRenderer — shared procedural Canvas 2D renderer
  // ---------------------------------------------------------------------------
  class AmbientRenderer {
    constructor(options) {
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.compact = Boolean(options.compact);
      this.theme = options.theme || 'aurora';
      this.isAwake = Boolean(options.isAwake);
      this.energy = this.isAwake ? 1 : 0.22;
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.lastTime = 0;
      this.phase = 0;
      this.pointerX = 0.5;
      this.pointerY = 0.5;
      this.targetPointerX = 0.5;
      this.targetPointerY = 0.5;
      this.seedParticles();
    }

    seedParticles() {
      const dustCount = this.compact ? 18 : 44;
      this.dust = [];
      for (let i = 0; i < dustCount; i += 1) {
        this.dust.push({
          x: Math.random(),
          y: Math.random(),
          r: (this.compact ? 0.65 : 0.8) + Math.random() * (this.compact ? 1.1 : 1.7),
          vx: (Math.random() - 0.5) * 0.008,
          vy: -0.004 - Math.random() * 0.009,
          alpha: 0.16 + Math.random() * 0.45,
          twinkle: Math.random() * Math.PI * 2,
        });
      }

      const nodeCount = this.compact ? 16 : 42;
      this.nodes = [];
      for (let i = 0; i < nodeCount; i += 1) {
        this.nodes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 0.022,
          vy: (Math.random() - 0.5) * 0.022,
          r: (this.compact ? 1.1 : 1.5) + Math.random() * (this.compact ? 1.4 : 2.1),
          hue: i % 3 === 0 ? 'emerald' : i % 3 === 1 ? 'cyan' : 'indigo',
        });
      }

      this.orbs = [
        { ring: 0.19, speed: 0.42, angle: 0.3, size: 6.5, color: [52, 211, 153] },
        { ring: 0.28, speed: -0.29, angle: 2.1, size: 5.5, color: [34, 211, 238] },
        { ring: 0.38, speed: 0.19, angle: 4.0, size: 7.2, color: [99, 102, 241] },
        { ring: 0.47, speed: -0.14, angle: 5.1, size: 4.8, color: [45, 212, 191] },
      ];
    }

    resize(width, height, dpr) {
      this.width = Math.max(1, Math.round(width));
      this.height = Math.max(1, Math.round(height));
      this.dpr = Math.min(dpr || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    setTheme(theme) {
      if (THEMES.includes(theme)) {
        this.theme = theme;
      }
    }

    setAwake(awake) {
      this.isAwake = Boolean(awake);
    }

    setPointer(normX, normY) {
      this.targetPointerX = Math.max(0, Math.min(1, normX));
      this.targetPointerY = Math.max(0, Math.min(1, normY));
    }

    render(nowMs) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;

      const rawDt = this.lastTime ? (nowMs - this.lastTime) / 1000 : 1 / 60;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.12);
      this.lastTime = nowMs;

      const targetEnergy = this.isAwake ? 1.0 : 0.22;
      this.energy = lerp(this.energy, targetEnergy, Math.min(1, dt * 3.2));

      const motionFactor = prefersReducedMotion() ? 0.22 : 1;
      this.phase += dt * (0.28 + 0.72 * this.energy) * motionFactor;

      this.pointerX = lerp(this.pointerX, this.targetPointerX, Math.min(1, dt * 2.6));
      this.pointerY = lerp(this.pointerY, this.targetPointerY, Math.min(1, dt * 2.6));

      ctx.globalCompositeOperation = 'source-over';
      this.drawBase(ctx, w, h);

      switch (this.theme) {
        case 'orbit':
          this.drawOrbit(ctx, w, h, dt);
          break;
        case 'constellation':
          this.drawConstellation(ctx, w, h, dt);
          break;
        case 'minimal':
          this.drawMinimal(ctx, w, h);
          break;
        case 'aurora':
        default:
          this.drawAurora(ctx, w, h, dt);
          break;
      }

      ctx.globalCompositeOperation = 'source-over';
    }

    drawBase(ctx, w, h) {
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.44,
        Math.min(w, h) * 0.04,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.78
      );
      if (this.energy > 0.5) {
        grad.addColorStop(0, '#0a1428');
        grad.addColorStop(0.55, '#060b18');
        grad.addColorStop(1, '#03050c');
      } else {
        grad.addColorStop(0, '#090e1c');
        grad.addColorStop(0.58, '#050811');
        grad.addColorStop(1, '#02040a');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    drawAurora(ctx, w, h, dt) {
      const t = this.phase;
      const e = this.energy;

      const ribbons = [
        {
          yBase: 0.34,
          amp: 0.11,
          freq: 1.5,
          speed: 0.42,
          thickness: 0.34,
          active: [52, 211, 153],
          paused: [71, 85, 135],
          alpha: 0.24,
        },
        {
          yBase: 0.5,
          amp: 0.14,
          freq: 1.15,
          speed: -0.31,
          thickness: 0.38,
          active: [34, 211, 238],
          paused: [79, 90, 148],
          alpha: 0.21,
        },
        {
          yBase: 0.64,
          amp: 0.09,
          freq: 1.85,
          speed: 0.26,
          thickness: 0.3,
          active: [99, 102, 241],
          paused: [67, 74, 122],
          alpha: 0.2,
        },
        {
          yBase: 0.26,
          amp: 0.08,
          freq: 2.1,
          speed: -0.22,
          thickness: 0.24,
          active: [45, 212, 191],
          paused: [62, 74, 118],
          alpha: 0.15,
        },
      ];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < ribbons.length; i += 1) {
        const r = ribbons[i];
        const mix = (e - 0.22) / 0.78;
        const cr = Math.round(lerp(r.paused[0], r.active[0], Math.max(0, Math.min(1, mix))));
        const cg = Math.round(lerp(r.paused[1], r.active[1], Math.max(0, Math.min(1, mix))));
        const cb = Math.round(lerp(r.paused[2], r.active[2], Math.max(0, Math.min(1, mix))));
        const bandH = h * r.thickness;
        const alpha = r.alpha * (0.45 + 0.55 * e);

        const xShift = (this.pointerX - 0.5) * (this.compact ? 0 : 28 * (i + 1) * 0.4);
        const yShift = (this.pointerY - 0.5) * (this.compact ? 0 : 20);

        const grad = ctx.createLinearGradient(0, h * r.yBase - bandH, 0, h * r.yBase + bandH);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        grad.addColorStop(0.5, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();

        const steps = this.compact ? 14 : 24;
        for (let s = 0; s <= steps; s += 1) {
          const u = s / steps;
          const x = u * w + xShift;
          const wave =
            Math.sin(u * Math.PI * r.freq + t * r.speed + i * 1.4) * h * r.amp +
            Math.cos(u * Math.PI * (r.freq * 0.65) - t * r.speed * 0.7 + i) * h * (r.amp * 0.42);
          const y = h * r.yBase + wave - bandH * 0.5 + yShift;
          if (s === 0) ctx.moveTo(x - 40, y);
          else ctx.lineTo(x, y);
        }

        for (let s = steps; s >= 0; s -= 1) {
          const u = s / steps;
          const x = u * w + xShift;
          const wave =
            Math.sin(u * Math.PI * r.freq + t * r.speed + i * 1.4) * h * r.amp +
            Math.cos(u * Math.PI * (r.freq * 0.65) - t * r.speed * 0.7 + i) * h * (r.amp * 0.42);
          const pinch = 0.7 + 0.3 * Math.sin(u * Math.PI);
          const y = h * r.yBase + wave + bandH * 0.5 * pinch + yShift;
          ctx.lineTo(x, y);
        }

        ctx.closePath();
        ctx.fill();
      }

      // Stardust particles
      const driftScale = (0.35 + 0.65 * e) * dt;
      for (let i = 0; i < this.dust.length; i += 1) {
        const p = this.dust[i];
        p.x = (p.x + p.vx * driftScale + 1) % 1;
        p.y = (p.y + p.vy * driftScale + 1) % 1;
        const twinkle = 0.6 + 0.4 * Math.sin(t * 1.8 + p.twinkle);
        const a = p.alpha * twinkle * (0.4 + 0.6 * e);
        ctx.fillStyle = `rgba(210, 244, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawOrbit(ctx, w, h, dt) {
      const cx = w * 0.5 + (this.pointerX - 0.5) * (this.compact ? 0 : 22);
      const cy = h * 0.5 + (this.pointerY - 0.5) * (this.compact ? 0 : 18);
      const minDim = Math.min(w, h);
      const e = this.energy;

      ctx.save();

      // Ambient center core glow
      const coreGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, minDim * 0.54);
      if (e > 0.5) {
        coreGlow.addColorStop(0, `rgba(52, 211, 153, ${(0.22 * e).toFixed(3)})`);
        coreGlow.addColorStop(0.42, `rgba(34, 211, 238, ${(0.1 * e).toFixed(3)})`);
        coreGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
      } else {
        coreGlow.addColorStop(0, 'rgba(100, 116, 139, 0.14)');
        coreGlow.addColorStop(1, 'rgba(100, 116, 139, 0)');
      }
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, minDim * 0.54, 0, Math.PI * 2);
      ctx.fill();

      // Concentric rings and orbiting orbs
      ctx.globalCompositeOperation = 'lighter';
      const motion = (prefersReducedMotion() ? 0.25 : 1) * (0.28 + 0.72 * e);

      for (let i = 0; i < this.orbs.length; i += 1) {
        const orb = this.orbs[i];
        const radius = minDim * orb.ring;
        orb.angle += orb.speed * dt * motion;

        ctx.strokeStyle = `rgba(148, 163, 184, ${(0.08 + 0.08 * e).toFixed(3)})`;
        ctx.lineWidth = this.compact ? 1 : 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();

        const ox = cx + Math.cos(orb.angle) * radius;
        const oy = cy + Math.sin(orb.angle) * radius;
        const [r, g, b] = orb.color;
        const mix = Math.max(0, Math.min(1, (e - 0.22) / 0.78));
        const cr = Math.round(lerp(130, r, mix));
        const cg = Math.round(lerp(145, g, mix));
        const cb = Math.round(lerp(178, b, mix));

        // Soft glowing trail arc
        const trailLen = orb.speed > 0 ? -0.9 : 0.9;
        ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.34 * (0.4 + 0.6 * e)).toFixed(3)})`;
        ctx.lineWidth = this.compact ? 2 : 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (trailLen < 0) {
          ctx.arc(cx, cy, radius, orb.angle + trailLen, orb.angle);
        } else {
          ctx.arc(cx, cy, radius, orb.angle, orb.angle + trailLen);
        }
        ctx.stroke();

        // Orb halo
        const size = this.compact ? orb.size * 0.7 : orb.size;
        const glow = ctx.createRadialGradient(ox, oy, 0, ox, oy, size * 4.2);
        glow.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(0.88 * (0.45 + 0.55 * e)).toFixed(3)})`);
        glow.addColorStop(0.35, `rgba(${cr}, ${cg}, ${cb}, ${(0.28 * (0.45 + 0.55 * e)).toFixed(3)})`);
        glow.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ox, oy, size * 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Orb core
        ctx.fillStyle = `rgba(240, 253, 250, ${(0.85 * (0.45 + 0.55 * e)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ox, oy, size * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawConstellation(ctx, w, h, dt) {
      const e = this.energy;
      const moveScale = (prefersReducedMotion() ? 0.2 : 1) * (0.28 + 0.72 * e) * dt;
      const parallaxX = (this.pointerX - 0.5) * (this.compact ? 0 : 28);
      const parallaxY = (this.pointerY - 0.5) * (this.compact ? 0 : 22);
      const linkDist = this.compact ? Math.min(w, h) * 0.32 : Math.min(w, h) * 0.22;
      const mix = Math.max(0, Math.min(1, (e - 0.22) / 0.78));

      const pts = [];
      for (let i = 0; i < this.nodes.length; i += 1) {
        const n = this.nodes[i];
        n.x += n.vx * moveScale;
        n.y += n.vy * moveScale;
        if (n.x < 0 || n.x > 1) {
          n.vx *= -1;
          n.x = Math.max(0, Math.min(1, n.x));
        }
        if (n.y < 0 || n.y > 1) {
          n.vy *= -1;
          n.y = Math.max(0, Math.min(1, n.y));
        }
        pts.push({
          x: n.x * w + parallaxX * (0.4 + (i % 4) * 0.2),
          y: n.y * h + parallaxY * (0.4 + (i % 4) * 0.2),
          r: n.r,
          hue: n.hue,
        });
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Soft background nebula tint
      const nebula = ctx.createRadialGradient(w * 0.3, h * 0.32, 0, w * 0.3, h * 0.32, Math.max(w, h) * 0.58);
      nebula.addColorStop(0, `rgba(16, 185, 129, ${(0.09 * e).toFixed(3)})`);
      nebula.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = nebula;
      ctx.fillRect(0, 0, w, h);

      const nebula2 = ctx.createRadialGradient(w * 0.72, h * 0.68, 0, w * 0.72, h * 0.68, Math.max(w, h) * 0.55);
      nebula2.addColorStop(0, `rgba(34, 211, 238, ${(0.08 * e).toFixed(3)})`);
      nebula2.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = nebula2;
      ctx.fillRect(0, 0, w, h);

      // Filaments
      const lr = Math.round(lerp(120, 56, mix));
      const lg = Math.round(lerp(136, 224, mix));
      const lb = Math.round(lerp(168, 212, mix));
      ctx.lineWidth = this.compact ? 0.9 : 1.1;

      for (let i = 0; i < pts.length; i += 1) {
        for (let j = i + 1; j < pts.length; j += 1) {
          const dx = pts[i].x - pts[j].x;
          const dy = pts[i].y - pts[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < linkDist) {
            const alpha = (1 - dist / linkDist) * 0.28 * (0.35 + 0.65 * e);
            ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }

      // Luminous nodes
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const base =
          p.hue === 'emerald'
            ? [52, 211, 153]
            : p.hue === 'cyan'
              ? [34, 211, 238]
              : [129, 140, 248];
        const cr = Math.round(lerp(136, base[0], mix));
        const cg = Math.round(lerp(150, base[1], mix));
        const cb = Math.round(lerp(178, base[2], mix));

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5.2);
        g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(0.82 * (0.45 + 0.55 * e)).toFixed(3)})`);
        g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(241, 245, 249, ${(0.88 * (0.4 + 0.6 * e)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    drawMinimal(ctx, w, h) {
      const cx = w * 0.5;
      const cy = h * 0.48;
      const minDim = Math.min(w, h);
      const e = this.energy;
      // 7-second breathing cycle
      const breath = 0.5 + 0.5 * Math.sin(this.phase * ((Math.PI * 2) / 7));
      const mix = Math.max(0, Math.min(1, (e - 0.22) / 0.78));

      const outerR = minDim * (0.34 + 0.14 * breath);
      const cr = Math.round(lerp(100, 52, mix));
      const cg = Math.round(lerp(116, 211, mix));
      const cb = Math.round(lerp(139, 153, mix));

      const cr2 = Math.round(lerp(71, 34, mix));
      const cg2 = Math.round(lerp(85, 211, mix));
      const cb2 = Math.round(lerp(105, 238, mix));

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const halo = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, outerR);
      halo.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(0.22 * (0.3 + 0.7 * e)).toFixed(3)})`);
      halo.addColorStop(0.5, `rgba(${cr2}, ${cg2}, ${cb2}, ${(0.1 * (0.3 + 0.7 * e)).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${cr2}, ${cg2}, ${cb2}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.16 * (0.35 + 0.65 * e)).toFixed(3)})`;
      ctx.lineWidth = this.compact ? 1 : 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, minDim * (0.24 + 0.06 * breath), 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // DOM references
  // ---------------------------------------------------------------------------
  const dom = {
    body: document.body,
    bgCanvas: document.getElementById('bgCanvas'),
    pipCanvas: document.getElementById('pipCanvas'),
    pipVideo: document.getElementById('pipVideo'),
    clockDisplay: document.getElementById('clockDisplay'),
    zenBtn: document.getElementById('zenBtn'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    powerBtn: document.getElementById('powerBtn'),
    powerLabel: document.getElementById('powerLabel'),
    statusTitle: document.getElementById('statusTitle'),
    timerDisplay: document.getElementById('timerDisplay'),
    timerSub: document.getElementById('timerSub'),
    engineBadge: document.getElementById('engineBadge'),
    engineText: document.getElementById('engineText'),
    localHint: document.getElementById('localHint'),
    pipPrimaryBtn: document.getElementById('pipPrimaryBtn'),
    pipPrimaryLabel: document.getElementById('pipPrimaryLabel'),
    pipVideoBtn: document.getElementById('pipVideoBtn'),
    pipVideoLabel: document.getElementById('pipVideoLabel'),
    timerPresets: document.getElementById('timerPresets'),
    themeSelector: document.getElementById('themeSelector'),
    zenPill: document.getElementById('zenPill'),
    zenTimer: document.getElementById('zenTimer'),
    toast: document.getElementById('toast'),
  };

  // ---------------------------------------------------------------------------
  // Application state & capability flags
  // ---------------------------------------------------------------------------
  const hasDocPip =
    'documentPictureInPicture' in window &&
    typeof window.documentPictureInPicture.requestWindow === 'function';

  const hasStandardVideoPip =
    'pictureInPictureEnabled' in document &&
    document.pictureInPictureEnabled &&
    typeof dom.pipVideo.requestPictureInPicture === 'function';

  const hasWebkitVideoPip =
    typeof dom.pipVideo.webkitSupportsPresentationMode === 'function' &&
    dom.pipVideo.webkitSupportsPresentationMode('picture-in-picture');

  const hasVideoPip = hasStandardVideoPip || hasWebkitVideoPip;
  const hasWakeLockApi = 'wakeLock' in navigator && typeof navigator.wakeLock.request === 'function';

  const state = {
    isAwake: false,
    theme: loadSavedTheme(),
    presetMinutes: null,
    elapsedMs: 0,
    remainingMs: 0,
    lastTickAt: Date.now(),
    isZen: false,
    isVideoPip: false,
    isVideoPlaying: false,
    isTogglingPip: false,
    programmaticVideoChange: false,
    wakeLocks: {
      main: null,
      docPip: null,
    },
    miniSession: null, // { win, kind: 'docPip' | 'popup', renderer, rafId, ui, cleanup }
    streamInitialized: false,
    lastPipDrawMs: 0,
    lastUiSyncMs: 0,
    toastTimer: null,
    tickerWorker: null,
    tickerInterval: null,
  };

  const bgRenderer = new AmbientRenderer({
    canvas: dom.bgCanvas,
    compact: false,
    theme: state.theme,
    isAwake: false,
  });

  const pipRenderer = new AmbientRenderer({
    canvas: dom.pipCanvas,
    compact: true,
    theme: state.theme,
    isAwake: false,
  });
  pipRenderer.resize(480, 270, 1);

  // ---------------------------------------------------------------------------
  // Toast helper
  // ---------------------------------------------------------------------------
  function showToast(message, durationMs) {
    window.clearTimeout(state.toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.add('is-visible');
    state.toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
    }, durationMs || 3200);
  }

  // ---------------------------------------------------------------------------
  // Timer logic (timestamp-based so background throttling never drifts)
  // ---------------------------------------------------------------------------
  function updateTimerClock(nowMs) {
    if (state.isAwake) {
      const delta = Math.max(0, nowMs - state.lastTickAt);
      state.lastTickAt = nowMs;
      if (state.presetMinutes !== null) {
        state.remainingMs -= delta;
        if (state.remainingMs <= 0) {
          state.remainingMs = state.presetMinutes * 60 * 1000;
          state.elapsedMs = 0;
          setAwake(false, { silent: true });
          showToast('Temporizador completado · Bloqueo restaurado', 4600);
          return true;
        }
      } else {
        state.elapsedMs += delta;
      }
    } else {
      state.lastTickAt = nowMs;
    }
    return false;
  }

  function getDisplayedTimerMs() {
    if (state.presetMinutes !== null) {
      return Math.max(0, state.remainingMs);
    }
    return Math.max(0, state.elapsedMs);
  }

  function getTimerSubtitle() {
    if (!state.isAwake) {
      if (state.presetMinutes !== null) {
        return `Listo · ${state.presetMinutes >= 60 ? state.presetMinutes / 60 + 'h' : state.presetMinutes + 'm'} programados`;
      }
      return 'Pulsa para activar';
    }
    return state.presetMinutes !== null ? 'Tiempo restante' : 'Tiempo activo';
  }

  function getCountdownProgress() {
    if (state.presetMinutes === null) return null;
    const total = state.presetMinutes * 60 * 1000;
    if (total <= 0) return null;
    return Math.max(0, Math.min(1, state.remainingMs / total));
  }

  function selectTimerPreset(minutesValue) {
    const parsed = minutesValue === '' || minutesValue === null ? null : Number(minutesValue);
    state.presetMinutes = Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    state.lastTickAt = Date.now();
    if (state.presetMinutes !== null) {
      state.remainingMs = state.presetMinutes * 60 * 1000;
    } else if (!state.isAwake) {
      state.elapsedMs = 0;
    }

    const buttons = dom.timerPresets.querySelectorAll('.pill');
    buttons.forEach((btn) => {
      const val = btn.dataset.minutes || '';
      const active =
        (state.presetMinutes === null && val === '') ||
        (state.presetMinutes !== null && Number(val) === state.presetMinutes);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    syncUi();
  }

  // ---------------------------------------------------------------------------
  // Keep-Awake Engine (Screen Wake Lock + Doc PiP Wake Lock + Video stream)
  // ---------------------------------------------------------------------------
  async function acquireWakeLock(nav, slot) {
    if (!nav || !('wakeLock' in nav) || typeof nav.wakeLock.request !== 'function') {
      return false;
    }
    if (state.wakeLocks[slot]) {
      return true;
    }
    try {
      const sentinel = await nav.wakeLock.request('screen');
      if (!state.isAwake) {
        try {
          await sentinel.release();
        } catch (_) {
          // Ignore
        }
        return false;
      }
      if (slot === 'docPip' && (!state.miniSession || state.miniSession.kind !== 'docPip')) {
        try {
          await sentinel.release();
        } catch (_) {
          // Ignore
        }
        return false;
      }
      state.wakeLocks[slot] = sentinel;
      sentinel.addEventListener('release', () => {
        if (state.wakeLocks[slot] === sentinel) {
          state.wakeLocks[slot] = null;
          updateEngineBadge();
        }
      });
      updateEngineBadge();
      return true;
    } catch (_) {
      return false;
    }
  }

  async function releaseWakeLock(slot) {
    const sentinel = state.wakeLocks[slot];
    state.wakeLocks[slot] = null;
    if (sentinel) {
      try {
        await sentinel.release();
      } catch (_) {
        // Ignore already-released sentinel errors
      }
    }
    updateEngineBadge();
  }

  function updateEngineBadge() {
    const hasMainWL = Boolean(state.wakeLocks.main);
    const hasDocPipWL = Boolean(state.wakeLocks.docPip);
    const anyWL = hasMainWL || hasDocPipWL;

    let label = 'En espera';
    let fallback = false;

    if (!state.isAwake) {
      label = state.isVideoPip ? 'PiP en pausa' : 'En espera';
    } else if (anyWL && (state.miniSession || state.isVideoPip)) {
      label = 'Wake Lock + PiP activo';
    } else if (anyWL) {
      label = 'Wake Lock API activo';
    } else if (state.isVideoPlaying) {
      label = 'Stream de vídeo activo';
      fallback = true;
    } else {
      label = 'Activando protección…';
      fallback = true;
    }

    dom.engineText.textContent = label;
    dom.engineBadge.classList.toggle('is-fallback', fallback);
  }

  function initPipVideoStream() {
    if (state.streamInitialized) return true;
    drawPipHud(performance.now());

    const captureFn =
      typeof dom.pipCanvas.captureStream === 'function'
        ? 'captureStream'
        : typeof dom.pipCanvas.mozCaptureStream === 'function'
          ? 'mozCaptureStream'
          : null;

    if (!captureFn) {
      return false;
    }

    try {
      const stream = dom.pipCanvas[captureFn](24);
      dom.pipVideo.muted = true;
      dom.pipVideo.defaultMuted = true;
      dom.pipVideo.playsInline = true;
      dom.pipVideo.setAttribute('muted', '');
      dom.pipVideo.setAttribute('playsinline', '');
      dom.pipVideo.srcObject = stream;
      state.streamInitialized = true;
      return true;
    } catch (_) {
      return false;
    }
  }

  async function syncVideoPlayback() {
    const shouldPlay = state.isAwake || state.isVideoPip;
    if (shouldPlay) {
      if (!initPipVideoStream()) return false;
      drawPipHud(performance.now());
      if (dom.pipVideo.paused) {
        state.programmaticVideoChange = true;
        try {
          await dom.pipVideo.play();
          state.isVideoPlaying = true;
          updateEngineBadge();
          return true;
        } catch (_) {
          state.isVideoPlaying = false;
          updateEngineBadge();
          return false;
        } finally {
          window.setTimeout(() => {
            state.programmaticVideoChange = false;
          }, 120);
        }
      }
      state.isVideoPlaying = true;
      updateEngineBadge();
      return true;
    }

    if (!dom.pipVideo.paused) {
      state.programmaticVideoChange = true;
      try {
        dom.pipVideo.pause();
      } catch (_) {
        // Ignore
      } finally {
        window.setTimeout(() => {
          state.programmaticVideoChange = false;
        }, 120);
      }
    }
    state.isVideoPlaying = false;
    updateEngineBadge();
    return true;
  }

  function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'AlwaysOn',
        artist: state.isAwake ? 'Equipo despierto' : 'En pausa',
        album: THEME_LABELS[state.theme] || 'Aurora',
      });
      navigator.mediaSession.playbackState = state.isAwake ? 'playing' : 'paused';
    } catch (_) {
      // Ignore MediaMetadata errors in unsupported browsers
    }
  }

  async function setAwake(nextAwake, options) {
    const opts = options || {};
    const awake = Boolean(nextAwake);
    state.isAwake = awake;
    state.lastTickAt = Date.now();
    bgRenderer.setAwake(awake);
    pipRenderer.setAwake(awake);
    if (state.miniSession && state.miniSession.renderer) {
      state.miniSession.renderer.setAwake(awake);
    }

    syncUi();
    updateMediaSession();

    if (awake) {
      const results = await Promise.all([
        acquireWakeLock(navigator, 'main'),
        state.miniSession && state.miniSession.kind === 'docPip'
          ? acquireWakeLock(state.miniSession.win.navigator, 'docPip')
          : Promise.resolve(false),
        syncVideoPlayback(),
      ]);

      const anySuccess = results[0] || results[1] || results[2];
      if (!anySuccess && !state.isVideoPip) {
        // If every mechanism failed (e.g. strict autoplay policy + no Wake Lock on startup), stay paused cleanly
        state.isAwake = false;
        bgRenderer.setAwake(false);
        pipRenderer.setAwake(false);
        if (state.miniSession && state.miniSession.renderer) {
          state.miniSession.renderer.setAwake(false);
        }
        syncUi();
        updateMediaSession();
        if (!opts.silent) {
          showToast('No se pudo activar automáticamente. Pulsa el botón para reintentar.');
        }
        return false;
      }

      if (!opts.silent) {
        showToast('Equipo despierto · Bloqueo desactivado', 2400);
      }
      updateEngineBadge();
      return true;
    }

    await Promise.all([
      releaseWakeLock('main'),
      releaseWakeLock('docPip'),
      syncVideoPlayback(),
    ]);

    if (!opts.silent) {
      showToast('Modo despierto en pausa', 2200);
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // Video PiP HUD rendering (480x270)
  // ---------------------------------------------------------------------------
  function drawPipHud(nowPerfMs) {
    pipRenderer.render(nowPerfMs);
    const ctx = pipRenderer.ctx;
    const w = pipRenderer.width;
    const h = pipRenderer.height;

    ctx.save();
    // High-contrast scrim vignette so text stays crisp at small PiP sizes
    const scrim = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.72);
    scrim.addColorStop(0, 'rgba(3, 6, 15, 0.34)');
    scrim.addColorStop(1, 'rgba(3, 6, 15, 0.72)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, w, h);

    // Top row: status badge + wall clock
    const dotColor = state.isAwake ? '#34d399' : '#f59e0b';
    const statusLabel = state.isAwake ? 'ACTIVO' : 'EN PAUSA';
    const pulse = state.isAwake ? 0.65 + 0.35 * Math.sin(nowPerfMs * 0.004) : 1;

    ctx.fillStyle = `rgba(10, 15, 28, 0.56)`;
    roundRectPath(ctx, 22, 18, 134, 32, 16);
    ctx.fill();
    ctx.strokeStyle = state.isAwake ? 'rgba(52, 211, 153, 0.48)' : 'rgba(245, 158, 11, 0.46)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.globalAlpha = pulse;
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(41, 34, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.font = '700 13px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = state.isAwake ? '#ecfdf5' : '#fef3c7';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(statusLabel, 55, 34.5);

    ctx.font = '600 18px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.textAlign = 'right';
    ctx.fillText(formatClock(new Date()), w - 24, 34.5);

    // Center timer + subtitle
    const timerStr = formatDuration(getDisplayedTimerMs());
    ctx.font = '700 66px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = state.isAwake ? '#f8fafc' : 'rgba(226, 232, 240, 0.78)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(timerStr, w * 0.5, h * 0.51);

    const subtitle = !state.isAwake
      ? 'En pausa'
      : state.presetMinutes !== null
        ? 'Tiempo restante'
        : 'Equipo despierto';
    ctx.font = '500 18px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = state.isAwake ? 'rgba(209, 250, 229, 0.86)' : 'rgba(203, 213, 225, 0.74)';
    ctx.fillText(subtitle, w * 0.5, h * 0.72);

    // Bottom edge: slim progress or breathing shimmer bar
    const barY = h - 7;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, barY, w, 7);

    const progress = getCountdownProgress();
    if (progress !== null) {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#34d399');
      grad.addColorStop(1, '#22d3ee');
      ctx.fillStyle = state.isAwake ? grad : '#94a3b8';
      ctx.fillRect(0, barY, w * progress, 7);
    } else if (state.isAwake) {
      const shimmerW = w * 0.34;
      const offset = ((nowPerfMs * 0.09) % (w + shimmerW)) - shimmerW;
      const grad = ctx.createLinearGradient(offset, 0, offset + shimmerW, 0);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
      grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.92)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, barY, w, 7);
    }

    ctx.restore();
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ---------------------------------------------------------------------------
  // Theme switching
  // ---------------------------------------------------------------------------
  function setTheme(theme) {
    if (!THEMES.includes(theme)) return;
    state.theme = theme;
    saveTheme(theme);
    bgRenderer.setTheme(theme);
    pipRenderer.setTheme(theme);
    if (state.miniSession && state.miniSession.renderer) {
      state.miniSession.renderer.setTheme(theme);
    }

    const buttons = dom.themeSelector.querySelectorAll('.pill');
    buttons.forEach((btn) => {
      const active = btn.dataset.theme === theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    updateMediaSession();
    syncMiniUi();
  }

  function cycleTheme() {
    const idx = THEMES.indexOf(state.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    setTheme(next);
    showToast(`Fondo: ${THEME_LABELS[next]}`, 1800);
  }

  // ---------------------------------------------------------------------------
  // Zen Mode & Fullscreen
  // ---------------------------------------------------------------------------
  function setZenMode(enabled) {
    state.isZen = Boolean(enabled);
    dom.body.classList.toggle('zen-mode', state.isZen);
    dom.zenBtn.setAttribute('aria-pressed', state.isZen ? 'true' : 'false');
    dom.zenPill.hidden = !state.isZen;
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (typeof el.requestFullscreen === 'function') {
        el.requestFullscreen().catch(() => {
          showToast('El navegador no permitió pantalla completa');
        });
      } else {
        showToast('Pantalla completa no disponible en este navegador');
      }
    } else if (typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ---------------------------------------------------------------------------
  // Shared interactive mini widget (Document PiP + Mini Popup fallback)
  // ---------------------------------------------------------------------------
  function buildMiniWidgetCss() {
    return `
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: #050811;
        color: #f1f5f9;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        -webkit-font-smoothing: antialiased;
        user-select: none;
      }
      canvas#miniCanvas {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
      }
      .scrim {
        position: fixed;
        inset: 0;
        background: radial-gradient(circle at 50% 45%, rgba(4, 8, 18, 0.25), rgba(4, 8, 18, 0.72));
        pointer-events: none;
      }
      .hud {
        position: relative;
        z-index: 1;
        height: 100%;
        padding: 13px 15px 15px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(52, 211, 153, 0.45);
        background: rgba(6, 78, 59, 0.34);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: #d1fae5;
      }
      body[data-awake="false"] .badge {
        border-color: rgba(245, 158, 11, 0.45);
        background: rgba(120, 53, 15, 0.34);
        color: #fde68a;
      }
      .dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #34d399;
        box-shadow: 0 0 8px #34d399;
      }
      body[data-awake="false"] .dot {
        background: #f59e0b;
        box-shadow: 0 0 8px #f59e0b;
      }
      .clock {
        font-size: 13px;
        font-weight: 600;
        color: rgba(226, 232, 240, 0.85);
        font-variant-numeric: tabular-nums;
      }
      .center {
        text-align: center;
        margin: 2px 0;
      }
      .timer {
        font-size: 38px;
        font-weight: 700;
        letter-spacing: -0.03em;
        line-height: 1.05;
        font-variant-numeric: tabular-nums;
        color: #f8fafc;
        text-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      }
      body[data-awake="false"] .timer {
        color: rgba(226, 232, 240, 0.72);
      }
      .sub {
        margin-top: 3px;
        font-size: 12px;
        color: rgba(203, 213, 225, 0.82);
      }
      .actions {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      button {
        appearance: none;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 10px;
        background: rgba(15, 23, 42, 0.66);
        color: #f1f5f9;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        height: 32px;
        padding: 0 11px;
        cursor: pointer;
        backdrop-filter: blur(12px);
        transition: background 0.18s ease, border-color 0.18s ease, transform 0.15s ease;
      }
      button:hover {
        background: rgba(30, 41, 59, 0.86);
        border-color: rgba(255, 255, 255, 0.28);
      }
      button:active {
        transform: scale(0.96);
      }
      button:focus-visible {
        outline: 2px solid #22d3ee;
        outline-offset: 2px;
      }
      .btn-toggle {
        flex: 1;
        border-color: rgba(52, 211, 153, 0.45);
        background: rgba(6, 78, 59, 0.34);
        color: #ecfdf5;
      }
      body[data-awake="false"] .btn-toggle {
        border-color: rgba(34, 211, 238, 0.42);
        background: rgba(14, 116, 144, 0.32);
        color: #e0f2fe;
      }
      .bar {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        height: 4px;
        background: rgba(255, 255, 255, 0.1);
        overflow: hidden;
      }
      .bar-fill {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #34d399, #22d3ee);
        transform-origin: left center;
        transition: transform 0.25s linear;
      }
      body[data-awake="false"] .bar-fill {
        background: #64748b;
      }
    `;
  }

  function mountMiniWidget(targetWin, kind) {
    const doc = targetWin.document;
    doc.title = 'AlwaysOn · PiP';
    doc.head.textContent = '';
    doc.body.textContent = '';
    doc.body.setAttribute('data-awake', state.isAwake ? 'true' : 'false');

    const styleEl = doc.createElement('style');
    styleEl.textContent = buildMiniWidgetCss();
    doc.head.appendChild(styleEl);

    const canvas = doc.createElement('canvas');
    canvas.id = 'miniCanvas';
    doc.body.appendChild(canvas);

    const scrim = doc.createElement('div');
    scrim.className = 'scrim';
    doc.body.appendChild(scrim);

    const hud = doc.createElement('div');
    hud.className = 'hud';

    const top = doc.createElement('div');
    top.className = 'top';
    const badge = doc.createElement('span');
    badge.className = 'badge';
    const dot = doc.createElement('span');
    dot.className = 'dot';
    const statusText = doc.createElement('span');
    badge.appendChild(dot);
    badge.appendChild(statusText);

    const clockEl = doc.createElement('time');
    clockEl.className = 'clock';
    top.appendChild(badge);
    top.appendChild(clockEl);

    const center = doc.createElement('div');
    center.className = 'center';
    const timerEl = doc.createElement('div');
    timerEl.className = 'timer';
    const subEl = doc.createElement('div');
    subEl.className = 'sub';
    center.appendChild(timerEl);
    center.appendChild(subEl);

    const actions = doc.createElement('div');
    actions.className = 'actions';

    const toggleBtn = doc.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-toggle';

    const themeBtn = doc.createElement('button');
    themeBtn.type = 'button';
    themeBtn.title = 'Cambiar animación de fondo';

    const returnBtn = doc.createElement('button');
    returnBtn.type = 'button';
    returnBtn.textContent = 'Volver';
    returnBtn.title = 'Cerrar y volver a la ventana principal';

    actions.appendChild(toggleBtn);
    actions.appendChild(themeBtn);
    actions.appendChild(returnBtn);

    hud.appendChild(top);
    hud.appendChild(center);
    hud.appendChild(actions);
    doc.body.appendChild(hud);

    const bar = doc.createElement('div');
    bar.className = 'bar';
    const barFill = doc.createElement('div');
    barFill.className = 'bar-fill';
    bar.appendChild(barFill);
    doc.body.appendChild(bar);

    const renderer = new AmbientRenderer({
      canvas,
      compact: true,
      theme: state.theme,
      isAwake: state.isAwake,
    });

    const handleResize = () => {
      renderer.resize(targetWin.innerWidth, targetWin.innerHeight, targetWin.devicePixelRatio);
    };
    handleResize();

    const onToggle = () => {
      setAwake(!state.isAwake);
    };
    const onTheme = () => {
      cycleTheme();
    };
    const onReturn = () => {
      try {
        window.focus();
      } catch (_) {
        // Ignore
      }
      closeMiniSession();
    };
    const onUnload = () => {
      cleanupMiniSession();
    };

    toggleBtn.addEventListener('click', onToggle);
    themeBtn.addEventListener('click', onTheme);
    returnBtn.addEventListener('click', onReturn);
    targetWin.addEventListener('resize', handleResize);
    targetWin.addEventListener('pagehide', onUnload);

    const session = {
      win: targetWin,
      kind,
      renderer,
      rafId: 0,
      ui: { statusText, clockEl, timerEl, subEl, toggleBtn, themeBtn, barFill },
      removeListeners() {
        toggleBtn.removeEventListener('click', onToggle);
        themeBtn.removeEventListener('click', onTheme);
        returnBtn.removeEventListener('click', onReturn);
        targetWin.removeEventListener('resize', handleResize);
        targetWin.removeEventListener('pagehide', onUnload);
      },
    };

    state.miniSession = session;
    syncMiniUi();

    const tickMini = (ts) => {
      if (state.miniSession !== session) return;
      renderer.render(ts);
      session.rafId = targetWin.requestAnimationFrame(tickMini);
    };
    session.rafId = targetWin.requestAnimationFrame(tickMini);
  }

  function syncMiniUi() {
    const s = state.miniSession;
    if (!s || !s.ui) return;
    try {
      s.win.document.body.setAttribute('data-awake', state.isAwake ? 'true' : 'false');
      s.ui.statusText.textContent = state.isAwake ? 'ACTIVO' : 'EN PAUSA';
      s.ui.clockEl.textContent = formatClock(new Date());
      s.ui.timerEl.textContent = formatDuration(getDisplayedTimerMs());
      s.ui.subEl.textContent = state.isAwake
        ? state.presetMinutes !== null
          ? 'Tiempo restante'
          : 'Equipo despierto'
        : 'En pausa';
      s.ui.toggleBtn.textContent = state.isAwake ? 'Pausar' : 'Activar';
      s.ui.themeBtn.textContent = THEME_LABELS[state.theme] || 'Tema';
      const progress = getCountdownProgress();
      s.ui.barFill.style.transform = `scaleX(${progress !== null ? progress : 1})`;
    } catch (_) {
      cleanupMiniSession();
    }
  }

  function cleanupMiniSession() {
    const s = state.miniSession;
    if (!s) return;
    state.miniSession = null;
    try {
      if (s.rafId && s.win && typeof s.win.cancelAnimationFrame === 'function') {
        s.win.cancelAnimationFrame(s.rafId);
      }
      s.removeListeners();
    } catch (_) {
      // Ignore cross-lifecycle errors on closing window
    }
    releaseWakeLock('docPip');
    syncUi();
  }

  function closeMiniSession() {
    const s = state.miniSession;
    if (!s) return;
    const win = s.win;
    cleanupMiniSession();
    try {
      if (win && !win.closed) {
        win.close();
      }
    } catch (_) {
      // Ignore
    }
  }

  // ---------------------------------------------------------------------------
  // Document PiP / Video PiP / Mini Popup controllers
  // ---------------------------------------------------------------------------
  async function openDocumentPip() {
    if (state.isTogglingPip) return;
    state.isTogglingPip = true;
    try {
      if (!state.isAwake) {
        await setAwake(true, { silent: true });
      }
      if (state.isVideoPip) {
        await closeVideoPip();
      }
      const pipWindow = await window.documentPictureInPicture.requestWindow({
        width: 320,
        height: 196,
      });
      mountMiniWidget(pipWindow, 'docPip');
      await acquireWakeLock(pipWindow.navigator, 'docPip');
      updateEngineBadge();
      syncUi();
      showToast('Ventana PiP interactiva abierta', 2200);
    } catch (_) {
      showToast('No se pudo abrir Document PiP');
    } finally {
      state.isTogglingPip = false;
    }
  }

  async function openVideoPip() {
    if (state.isTogglingPip) return;
    state.isTogglingPip = true;
    try {
      if (!state.isAwake) {
        await setAwake(true, { silent: true });
      }
      if (state.miniSession) {
        closeMiniSession();
      }
      if (!initPipVideoStream()) {
        showToast('Tu navegador no permite generar stream para PiP');
        return;
      }
      drawPipHud(performance.now());
      await syncVideoPlayback();

      if (hasStandardVideoPip) {
        await dom.pipVideo.requestPictureInPicture();
      } else if (hasWebkitVideoPip) {
        dom.pipVideo.webkitSetPresentationMode('picture-in-picture');
      } else {
        showToast('PiP de vídeo no disponible en este navegador');
      }
    } catch (_) {
      showToast('No se pudo iniciar PiP de vídeo');
    } finally {
      state.isTogglingPip = false;
    }
  }

  async function closeVideoPip() {
    try {
      if (document.pictureInPictureElement === dom.pipVideo && typeof document.exitPictureInPicture === 'function') {
        await document.exitPictureInPicture();
      } else if (
        hasWebkitVideoPip &&
        dom.pipVideo.webkitPresentationMode === 'picture-in-picture'
      ) {
        dom.pipVideo.webkitSetPresentationMode('inline');
      }
    } catch (_) {
      // Ignore
    }
  }

  async function openMiniPopup() {
    if (state.isTogglingPip) return;
    state.isTogglingPip = true;
    try {
      if (!state.isAwake) {
        await setAwake(true, { silent: true });
      }
      const popup = window.open(
        '',
        'alwayson_mini',
        'popup=yes,width=320,height=200,resizable=yes'
      );
      if (!popup || popup.closed) {
        showToast('Ventana emergente bloqueada. Permite ventanas emergentes para usar el modo pequeño.', 4400);
        return;
      }
      mountMiniWidget(popup, 'popup');
      syncUi();
      showToast('Mini ventana abierta', 2200);
    } catch (_) {
      showToast('No se pudo abrir la mini ventana');
    } finally {
      state.isTogglingPip = false;
    }
  }

  async function togglePrimaryPip() {
    if (hasDocPip) {
      if (state.miniSession && state.miniSession.kind === 'docPip') {
        closeMiniSession();
      } else {
        await openDocumentPip();
      }
      return;
    }

    if (hasVideoPip) {
      if (state.isVideoPip) {
        await closeVideoPip();
      } else {
        await openVideoPip();
      }
      return;
    }

    if (state.miniSession && state.miniSession.kind === 'popup') {
      closeMiniSession();
    } else {
      await openMiniPopup();
    }
  }

  async function toggleVideoPip() {
    if (state.isVideoPip) {
      await closeVideoPip();
    } else {
      await openVideoPip();
    }
  }

  // ---------------------------------------------------------------------------
  // UI synchronization
  // ---------------------------------------------------------------------------
  function syncUi() {
    const awake = state.isAwake;
    dom.body.setAttribute('data-awake', awake ? 'true' : 'false');
    dom.powerBtn.setAttribute('aria-pressed', awake ? 'true' : 'false');
    dom.powerBtn.setAttribute(
      'aria-label',
      awake ? 'Pausar modo despierto' : 'Activar modo despierto'
    );
    dom.powerLabel.textContent = awake ? 'ACTIVO' : 'PAUSADO';
    dom.statusTitle.textContent = awake ? 'Equipo despierto' : 'Modo despierto en pausa';

    const formatted = formatDuration(getDisplayedTimerMs());
    dom.timerDisplay.textContent = formatted;
    dom.zenTimer.textContent = formatted;
    dom.timerSub.textContent = getTimerSubtitle();

    const clockText = formatClock(new Date());
    dom.clockDisplay.textContent = clockText;
    dom.clockDisplay.setAttribute('datetime', new Date().toISOString());

    const isPrimaryOpen = hasDocPip
      ? Boolean(state.miniSession && state.miniSession.kind === 'docPip')
      : hasVideoPip
        ? state.isVideoPip
        : Boolean(state.miniSession && state.miniSession.kind === 'popup');

    dom.pipPrimaryBtn.classList.toggle('is-open', isPrimaryOpen);
    dom.pipPrimaryLabel.textContent = isPrimaryOpen ? 'Cerrar PiP' : 'Modo pequeño (PiP)';

    if (hasDocPip && hasVideoPip) {
      dom.pipVideoBtn.hidden = false;
      dom.pipVideoBtn.classList.toggle('is-open', state.isVideoPip);
      dom.pipVideoLabel.textContent = state.isVideoPip ? 'Cerrar PiP vídeo' : 'PiP vídeo';
    } else {
      dom.pipVideoBtn.hidden = true;
    }

    updateEngineBadge();
    syncMiniUi();
  }

  // ---------------------------------------------------------------------------
  // Animation loop + background-safe ticker (Blob Web Worker w/ interval fallback)
  // ---------------------------------------------------------------------------
  function handleBackgroundTick() {
    const nowWall = Date.now();
    const expired = updateTimerClock(nowWall);

    if (document.visibilityState === 'hidden' && state.isVideoPip) {
      drawPipHud(performance.now());
    }

    if (expired || nowWall - state.lastUiSyncMs >= 250) {
      state.lastUiSyncMs = nowWall;
      syncUi();
    }
  }

  function startBackgroundTicker() {
    const workerCode = `
      let timer = null;
      self.onmessage = function (e) {
        if (e.data === 'start' && !timer) {
          timer = setInterval(function () { self.postMessage('tick'); }, 65);
        } else if (e.data === 'stop' && timer) {
          clearInterval(timer);
          timer = null;
        }
      };
    `;
    try {
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      worker.onmessage = handleBackgroundTick;
      worker.postMessage('start');
      state.tickerWorker = { worker, url };
    } catch (_) {
      state.tickerInterval = window.setInterval(handleBackgroundTick, 120);
    }
  }

  function stopBackgroundTicker() {
    if (state.tickerWorker) {
      try {
        state.tickerWorker.worker.postMessage('stop');
        state.tickerWorker.worker.terminate();
        URL.revokeObjectURL(state.tickerWorker.url);
      } catch (_) {
        // Ignore
      }
      state.tickerWorker = null;
    }
    if (state.tickerInterval !== null) {
      window.clearInterval(state.tickerInterval);
      state.tickerInterval = null;
    }
  }

  function mainLoop(perfNow) {
    if (document.visibilityState === 'visible') {
      bgRenderer.render(perfNow);

      const shouldDrawPip = state.isVideoPip || state.isVideoPlaying;
      if (shouldDrawPip && perfNow - state.lastPipDrawMs >= 41) {
        state.lastPipDrawMs = perfNow;
        drawPipHud(perfNow);
      }

      const nowWall = Date.now();
      updateTimerClock(nowWall);
      if (nowWall - state.lastUiSyncMs >= 250) {
        state.lastUiSyncMs = nowWall;
        syncUi();
      }
    }
    window.requestAnimationFrame(mainLoop);
  }

  // ---------------------------------------------------------------------------
  // Event bindings
  // ---------------------------------------------------------------------------
  function bindEvents() {
    const handleResize = () => {
      bgRenderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    window.addEventListener(
      'pointermove',
      (e) => {
        if (window.innerWidth > 0 && window.innerHeight > 0) {
          bgRenderer.setPointer(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
        }
      },
      { passive: true }
    );

    dom.powerBtn.addEventListener('click', () => {
      setAwake(!state.isAwake);
    });

    dom.pipPrimaryBtn.addEventListener('click', togglePrimaryPip);
    dom.pipVideoBtn.addEventListener('click', toggleVideoPip);

    dom.zenBtn.addEventListener('click', () => setZenMode(!state.isZen));
    dom.zenPill.addEventListener('click', () => setZenMode(false));
    dom.fullscreenBtn.addEventListener('click', toggleFullscreen);

    dom.timerPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-minutes]');
      if (!btn) return;
      selectTimerPreset(btn.dataset.minutes);
    });

    dom.themeSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-theme]');
      if (!btn) return;
      setTheme(btn.dataset.theme);
    });

    // Video PiP lifecycle & user play/pause clicks inside the PiP overlay
    dom.pipVideo.addEventListener('enterpictureinpicture', () => {
      state.isVideoPip = true;
      updateEngineBadge();
      syncUi();
      showToast('PiP de vídeo activo', 2200);
    });

    dom.pipVideo.addEventListener('leavepictureinpicture', () => {
      state.isVideoPip = false;
      syncVideoPlayback();
      syncUi();
    });

    if (hasWebkitVideoPip) {
      dom.pipVideo.addEventListener('webkitpresentationmodechanged', () => {
        const entering = dom.pipVideo.webkitPresentationMode === 'picture-in-picture';
        state.isVideoPip = entering;
        if (!entering) {
          syncVideoPlayback();
        }
        syncUi();
      });
    }

    dom.pipVideo.addEventListener('play', () => {
      state.isVideoPlaying = true;
      if (!state.programmaticVideoChange && state.isVideoPip && !state.isAwake) {
        setAwake(true, { silent: true });
      }
      updateEngineBadge();
    });

    dom.pipVideo.addEventListener('pause', () => {
      state.isVideoPlaying = false;
      if (!state.programmaticVideoChange && state.isVideoPip && state.isAwake) {
        setAwake(false, { silent: true });
      }
      updateEngineBadge();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        if (state.isAwake) {
          acquireWakeLock(navigator, 'main');
        }
        syncUi();
      }
    });

    document.addEventListener('fullscreenchange', () => {
      const isFs = Boolean(document.fullscreenElement);
      dom.fullscreenBtn.setAttribute('aria-pressed', isFs ? 'true' : 'false');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      const isEditable =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable) return;

      const key = e.key.toLowerCase();

      if (e.code === 'Space') {
        const isInteractive =
          target instanceof HTMLElement && Boolean(target.closest('button, a'));
        if (isInteractive) return;
        e.preventDefault();
        setAwake(!state.isAwake);
        return;
      }

      if (key === 'p') {
        e.preventDefault();
        togglePrimaryPip();
      } else if (key === 't') {
        e.preventDefault();
        cycleTheme();
      } else if (key === 'h') {
        e.preventDefault();
        setZenMode(!state.isZen);
      } else if (key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (key === 'escape' && state.isZen) {
        setZenMode(false);
      }
    });

    window.addEventListener('beforeunload', () => {
      stopBackgroundTicker();
      closeMiniSession();
      releaseWakeLock('main');
      releaseWakeLock('docPip');
    });
  }

  // ---------------------------------------------------------------------------
  // Startup
  // ---------------------------------------------------------------------------
  function init() {
    if (!hasWakeLockApi) {
      dom.localHint.hidden = false;
    }

    // Apply persisted theme state to UI buttons
    setTheme(state.theme);
    bindEvents();
    syncUi();

    // Draw initial PiP canvas frame cleanly
    drawPipHud(performance.now());
    startBackgroundTicker();
    window.requestAnimationFrame(mainLoop);

    // Attempt automatic keep-awake activation on load (silent fallback if blocked)
    setAwake(true, { silent: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
