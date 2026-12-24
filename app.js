(function () {
  'use strict';

  const SCENES = ['tas', 'gbc', 'island', 'rain', 'ripples', 'window', 'nightsky'];
  const SCENE_LABELS = {
    tas: '100% TAS',
    gbc: 'GBC Real',
    island: 'Isla DX',
    rain: 'Lluvia',
    ripples: 'Ondas',
    window: 'Cristal',
    nightsky: 'Cielo',
  };
  const SCENE_FULL_LABELS = {
    tas: "Gameplay 100% · Link's Awakening DX",
    gbc: "GBC Real · Link's Awakening DX (Rev 1)",
    island: "Isla DX · Link's Awakening",
    rain: 'Lluvia neón',
    ripples: 'Ondas en agua',
    window: 'Cristal con lluvia',
    nightsky: 'Cielo nocturno',
  };
  const TAS_RUNS = {
    '100p': {
      id: '100p',
      label: '100% 51M',
      credit: 'TAS 100% · TWISTEDTAMMER · #4929M (CC BY 2.0)',
      url: 'https://archive.org/download/zeldalinksawakening-tas-100p-twistedtammer/zeldalinksawakeningdx-tas-100p-twistedtammer.mp4',
    },
    anyp: {
      id: 'anyp',
      label: 'ANY% 27M',
      credit: 'TAS ANY% · TWISTEDTAMMER · #4017M (CC BY 2.0)',
      url: 'https://archive.org/download/lozladx-tas-twistedtammer/lozladx-tas-twistedtammer_512kb.mp4',
    },
  };
  const TAS_SPEEDS = [1, 1.5, 2];
  const STORAGE_SCENE_KEY = 'alwayson.scene.v3';
  const HUD_IDLE_MS = 2800;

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

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Ignore storage errors (private mode / restricted file://)
    }
  }

  function loadInitialScene() {
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('scene');
      if (fromUrl && SCENES.includes(fromUrl)) {
        return fromUrl;
      }
    } catch (_) {
      // Ignore URLSearchParams errors
    }
    const saved = readStorage(STORAGE_SCENE_KEY);
    if (saved && SCENES.includes(saved)) {
      return saved;
    }
    return 'tas';
  }

  function loadIslandParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      return {
        initialRoom: params.get('room') || null,
        initialDungeon: params.get('dungeon') || null,
        initialEnding: params.get('ending') === '1',
        initialMapOpen: params.get('map') === '1',
        botDisabled: params.get('bot') === '0',
        initialSpeed: params.get('speed') || null,
      };
    } catch (_) {
      return {
        initialRoom: null,
        initialDungeon: null,
        initialEnding: false,
        initialMapOpen: false,
        botDisabled: false,
        initialSpeed: null,
      };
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
  // SceneRenderer — 4 relaxing procedural retro/cyberpunk Canvas 2D scenes
  // ---------------------------------------------------------------------------
  class SceneRenderer {
    constructor(options) {
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.compact = Boolean(options.compact);
      this.scene = SCENES.includes(options.scene) ? options.scene : 'tas';
      this.gbc = options.gbc || null;
      this.isAwake = Boolean(options.isAwake);
      this.energy = this.isAwake ? 1.0 : 0.26;
      this.width = 1;
      this.height = 1;
      this.dpr = 1;
      this.lastTime = 0;
      this.elapsed = 0;

      // Scene data pools
      this.cityBack = [];
      this.cityFront = [];
      this.neonColumns = [];
      this.rainDrops = [];
      this.groundRipples = [];
      this.waterRipples = [];
      this.waterSparks = [];
      this.waterSpawnTimer = 0;
      this.bokeh = [];
      this.condensation = [];
      this.glassDrops = [];
      this.stars = [];
      this.ridgePointsBack = [];
      this.ridgePointsFront = [];
      this.shootingStar = null;
      this.shootingTimer = 2.6;

      this.island =
        window.AlwaysOnIsland && typeof window.AlwaysOnIsland.IslandWorld === 'function'
          ? new window.AlwaysOnIsland.IslandWorld({
              compact: this.compact,
              initialRoom: options.initialRoom || null,
              initialDungeon: options.initialDungeon || null,
              initialEnding: Boolean(options.initialEnding),
            })
          : null;

      this.seedDynamicPools();
      this.layoutStaticGeometry();
    }

    resize(width, height, dpr) {
      this.width = Math.max(1, Math.round(width));
      this.height = Math.max(1, Math.round(height));
      this.dpr = Math.min(dpr || 1, 2);
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.layoutStaticGeometry();
    }

    setScene(scene) {
      if (SCENES.includes(scene)) {
        this.scene = scene;
      }
    }

    setAwake(awake) {
      this.isAwake = Boolean(awake);
    }

    addRipple(px, py) {
      const w = this.width;
      const h = this.height;
      if (w <= 0 || h <= 0) return;
      const colors = [
        [0, 240, 255],
        [57, 255, 182],
        [255, 46, 147],
      ];
      const c = colors[Math.floor(Math.random() * colors.length)];
      this.waterRipples.push({
        x: px / w,
        y: py / h,
        r: 4,
        maxR: Math.min(w, h) * (0.16 + Math.random() * 0.14),
        speed: (this.compact ? 42 : 70) + Math.random() * 28,
        alpha: 0.78,
        color: c,
        rings: 3,
      });
      if (this.waterRipples.length > 26) {
        this.waterRipples.shift();
      }
    }

    seedDynamicPools() {
      const rng = mulberry32(20261224);

      // Rain streaks (3 depth layers)
      const dropCount = this.compact ? 62 : 175;
      this.rainDrops = [];
      for (let i = 0; i < dropCount; i += 1) {
        const layer = i % 3; // 0 = far, 1 = mid, 2 = near
        const colorPick = rng();
        const color =
          colorPick < 0.56 ? [0, 240, 255] : colorPick < 0.8 ? [185, 240, 255] : [255, 64, 160];
        this.rainDrops.push({
          x: rng(),
          y: rng(),
          layer,
          speed: (0.46 + layer * 0.24 + rng() * 0.18),
          len: (this.compact ? 11 : 18) + layer * (this.compact ? 8 : 14) + rng() * 10,
          alpha: 0.14 + layer * 0.14 + rng() * 0.12,
          color,
        });
      }

      // Ground ripples seeded lightly
      this.groundRipples = [];
      for (let i = 0; i < (this.compact ? 6 : 16); i += 1) {
        this.groundRipples.push({
          x: rng(),
          y: 0.74 + rng() * 0.24,
          r: rng() * 24,
          maxR: (this.compact ? 14 : 26) + rng() * (this.compact ? 14 : 26),
          alpha: 0.35 + rng() * 0.3,
          color: rng() < 0.65 ? [0, 240, 255] : [255, 46, 147],
        });
      }

      // Water surface ripples (pre-seed 3 subtle active rings)
      this.waterRipples = [];
      for (let i = 0; i < 3; i += 1) {
        this.waterRipples.push({
          x: 0.2 + rng() * 0.6,
          y: 0.2 + rng() * 0.6,
          r: 18 + i * 32,
          maxR: 120 + rng() * 90,
          speed: 44 + rng() * 20,
          alpha: 0.52,
          color: i === 1 ? [255, 46, 147] : i === 2 ? [57, 255, 182] : [0, 240, 255],
          rings: 2,
        });
      }

      // Water sparks / dust
      this.waterSparks = [];
      const sparkCount = this.compact ? 14 : 36;
      for (let i = 0; i < sparkCount; i += 1) {
        this.waterSparks.push({
          x: rng(),
          y: rng(),
          r: 0.6 + rng() * 1.4,
          vx: (rng() - 0.5) * 0.008,
          vy: (rng() - 0.5) * 0.006,
          phase: rng() * Math.PI * 2,
          color: rng() < 0.5 ? [0, 240, 255] : rng() < 0.78 ? [57, 255, 182] : [255, 174, 66],
        });
      }

      // Window bokeh orbs (smooth radial gradients, zero ctx.filter)
      const bokehColors = [
        [0, 240, 255],
        [255, 46, 147],
        [255, 174, 66],
        [57, 255, 182],
        [255, 92, 142],
        [96, 165, 250],
      ];
      const bokehCount = this.compact ? 10 : 18;
      this.bokeh = [];
      for (let i = 0; i < bokehCount; i += 1) {
        this.bokeh.push({
          x: rng(),
          y: 0.08 + rng() * 0.84,
          r: (this.compact ? 0.09 : 0.07) + rng() * (this.compact ? 0.14 : 0.11),
          vx: (rng() - 0.5) * 0.006,
          vy: (rng() - 0.5) * 0.003,
          alpha: 0.12 + rng() * 0.16,
          pulsePhase: rng() * Math.PI * 2,
          color: bokehColors[i % bokehColors.length],
        });
      }

      // Static condensation beads on glass
      const beadCount = this.compact ? 38 : 115;
      this.condensation = [];
      for (let i = 0; i < beadCount; i += 1) {
        this.condensation.push({
          x: rng(),
          y: rng(),
          r: 0.7 + Math.pow(rng(), 2) * (this.compact ? 1.8 : 2.6),
          alpha: 0.16 + rng() * 0.34,
          tint: rng() < 0.55 ? [170, 245, 255] : [255, 195, 224],
        });
      }

      // Slowly sliding rain droplets leaving translucent wet trails
      const slideCount = this.compact ? 7 : 18;
      this.glassDrops = [];
      for (let i = 0; i < slideCount; i += 1) {
        this.glassDrops.push({
          x: 0.04 + rng() * 0.92,
          y: rng(),
          r: (this.compact ? 2.1 : 2.8) + rng() * 2.2,
          speed: 0.02 + rng() * 0.045,
          trailLen: 0.08 + rng() * 0.22,
          wobbleSeed: rng() * 100,
          tint: rng() < 0.55 ? [0, 240, 255] : rng() < 0.8 ? [255, 174, 66] : [255, 46, 147],
        });
      }

      // Night sky multi-temperature starfield
      const starCount = this.compact ? 58 : 195;
      this.stars = [];
      for (let i = 0; i < starCount; i += 1) {
        const temp = rng();
        const color =
          temp < 0.45 ? [210, 232, 255] : temp < 0.8 ? [246, 250, 255] : [255, 224, 172];
        this.stars.push({
          x: rng(),
          y: rng() * 0.76,
          r: rng() < 0.88 ? 0.55 + rng() * 1.15 : 1.5 + rng() * 1.1,
          alpha: 0.28 + rng() * 0.65,
          twinkleSpeed: 0.9 + rng() * 2.6,
          phase: rng() * Math.PI * 2,
          color,
        });
      }
    }

    layoutStaticGeometry() {
      const rng = mulberry32(84729);
      const horizon = 0.73;

      // Distant silhouette skyline
      this.cityBack = [];
      let bx = -0.02;
      while (bx < 1.04) {
        const bw = 0.032 + rng() * 0.056;
        const bh = 0.1 + rng() * 0.28;
        this.cityBack.push({
          x: bx,
          w: bw,
          h: bh,
          top: horizon - bh,
          stepped: rng() > 0.55,
          antenna: rng() > 0.62,
          antennaH: 0.03 + rng() * 0.06,
          beaconPhase: rng() * Math.PI * 2,
          beaconColor: rng() > 0.45 ? '#ff2e93' : '#00f0ff',
        });
        bx += bw + rng() * 0.012;
      }

      // Foreground detailed skyline + sparse window grid + vertical neon signs
      this.cityFront = [];
      this.neonColumns = [];
      const signPalette = [
        [0, 240, 255],
        [255, 46, 147],
        [57, 255, 182],
        [255, 174, 66],
      ];
      let fx = -0.01;
      let signCount = 0;
      while (fx < 1.02) {
        const fw = 0.044 + rng() * 0.072;
        const fh = 0.09 + rng() * 0.29;
        const top = horizon - fh;
        const cols = Math.max(2, Math.floor(fw * 115));
        const rows = Math.max(3, Math.floor(fh * 78));
        const windows = [];
        for (let r = 1; r < rows - 1; r += 1) {
          for (let c = 1; c < cols - 1; c += 1) {
            if (rng() > 0.78) {
              const wc = rng();
              windows.push({
                rx: c / cols,
                ry: r / rows,
                rw: 0.48 / cols,
                rh: 0.44 / rows,
                color:
                  wc < 0.55
                    ? 'rgba(0, 240, 255, 0.52)'
                    : wc < 0.8
                      ? 'rgba(255, 174, 66, 0.55)'
                      : 'rgba(255, 46, 147, 0.46)',
              });
            }
          }
        }

        let neonSign = null;
        if (signCount < 4 && fw > 0.05 && fh > 0.16 && rng() > 0.34) {
          const col = signPalette[signCount % signPalette.length];
          const sx = fx + (rng() < 0.5 ? fw * 0.16 : fw * 0.76);
          const sy = top + fh * (0.16 + rng() * 0.12);
          const sh = Math.min(0.11, fh * 0.48);
          neonSign = { x: sx, y: sy, h: sh, color: col, phase: rng() * Math.PI * 2 };
          this.neonColumns.push({ x: sx, w: 0.018 + rng() * 0.022, color: col, phase: neonSign.phase });
          signCount += 1;
        } else if (rng() > 0.6) {
          const col = signPalette[Math.floor(rng() * signPalette.length)];
          this.neonColumns.push({ x: fx + fw * 0.5, w: 0.014 + rng() * 0.018, color: col, phase: rng() * Math.PI * 2 });
        }

        this.cityFront.push({
          x: fx,
          w: fw,
          h: fh,
          top,
          windows,
          neonSign,
          spire: rng() > 0.7,
          spireH: 0.03 + rng() * 0.05,
          beaconPhase: rng() * Math.PI * 2,
          beaconColor: rng() > 0.5 ? '#ff2e93' : '#39ffb6',
        });
        fx += fw + rng() * 0.014;
      }

      // Nightsky layered mountain ridges
      const mRng = mulberry32(44192);
      this.ridgePointsBack = [];
      this.ridgePointsFront = [];
      const steps = 22;
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const backPeak =
          0.74 -
          Math.sin(u * Math.PI * 2.1 + 0.4) * 0.055 -
          Math.abs(Math.sin(u * Math.PI * 5.2 + 1.1)) * 0.035 -
          mRng() * 0.018;
        const frontPeak =
          0.83 -
          Math.sin(u * Math.PI * 1.8 + 1.9) * 0.042 -
          Math.cos(u * Math.PI * 4.4) * 0.024 -
          mRng() * 0.014;
        this.ridgePointsBack.push({ x: u, y: backPeak });
        this.ridgePointsFront.push({ x: u, y: frontPeak });
      }
    }

    render(nowMs) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const rawDt = this.lastTime ? (nowMs - this.lastTime) / 1000 : 1 / 60;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.12);
      this.lastTime = nowMs;

      const targetEnergy = this.isAwake ? 1.0 : 0.26;
      this.energy = lerp(this.energy, targetEnergy, Math.min(1, dt * 3.0));
      const motion = prefersReducedMotion() ? 0.22 : 1;
      this.elapsed += dt * (0.35 + 0.65 * this.energy) * motion;

      ctx.globalCompositeOperation = 'source-over';
      switch (this.scene) {
        case 'tas':
          this.drawTasBackdrop(ctx, w, h);
          break;
        case 'gbc':
          if (this.gbc) {
            if (!this.compact) {
              this.gbc.step(dt * motion, !this.isAwake);
            }
            this.gbc.renderTo(ctx, w, h, this.compact);
          } else {
            this.drawTasBackdrop(ctx, w, h);
          }
          break;
        case 'island':
          if (this.island) {
            this.island.update(dt * motion, this.isAwake);
            this.island.render(ctx, w, h, this.isAwake);
          } else {
            this.drawRainScene(ctx, w, h, dt, motion);
          }
          break;
        case 'ripples':
          this.drawRipplesScene(ctx, w, h, dt, motion);
          break;
        case 'window':
          this.drawWindowScene(ctx, w, h, dt, motion);
          break;
        case 'nightsky':
          this.drawNightSkyScene(ctx, w, h, dt, motion);
          break;
        case 'rain':
        default:
          this.drawRainScene(ctx, w, h, dt, motion);
          break;
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // -------------------------------------------------------------------------
    // Scene 1: Lluvia neón (cyberpunk skyline + wet reflective street + rain)
    // -------------------------------------------------------------------------
    drawRainScene(ctx, w, h, dt, motion) {
      const e = this.energy;
      const t = this.elapsed;
      const horizonY = h * 0.73;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, '#04060d');
      sky.addColorStop(0.42, '#070c1c');
      sky.addColorStop(0.82, '#10122c');
      sky.addColorStop(1, '#18102e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // Soft atmospheric neon smog glows
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cyanFog = ctx.createRadialGradient(w * 0.24, horizonY * 0.88, 10, w * 0.24, horizonY * 0.88, w * 0.44);
      cyanFog.addColorStop(0, `rgba(0, 240, 255, ${(0.18 * e).toFixed(3)})`);
      cyanFog.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = cyanFog;
      ctx.fillRect(0, 0, w, horizonY + 4);

      const magFog = ctx.createRadialGradient(w * 0.76, horizonY * 0.82, 10, w * 0.76, horizonY * 0.82, w * 0.46);
      magFog.addColorStop(0, `rgba(255, 46, 147, ${(0.16 * e).toFixed(3)})`);
      magFog.addColorStop(1, 'rgba(255, 46, 147, 0)');
      ctx.fillStyle = magFog;
      ctx.fillRect(0, 0, w, horizonY + 4);
      ctx.restore();

      // Back skyline silhouettes
      for (let i = 0; i < this.cityBack.length; i += 1) {
        const b = this.cityBack[i];
        const bx = b.x * w;
        const bw = b.w * w;
        const by = b.top * h;
        const bh = horizonY - by;
        ctx.fillStyle = 'rgba(10, 14, 30, 0.94)';
        ctx.fillRect(bx, by, bw, bh);
        if (b.stepped) {
          ctx.fillRect(bx + bw * 0.22, by - bh * 0.1, bw * 0.56, bh * 0.12);
        }
        if (b.antenna) {
          const ax = bx + bw * 0.5;
          const ay = by - b.antennaH * h;
          ctx.strokeStyle = 'rgba(92, 124, 168, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ax, by);
          ctx.lineTo(ax, ay);
          ctx.stroke();
          const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1 + b.beaconPhase), 2);
          ctx.fillStyle = b.beaconColor;
          ctx.globalAlpha = pulse * (0.45 + 0.55 * e);
          ctx.beginPath();
          ctx.arc(ax, ay, this.compact ? 1.2 : 1.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // Foreground cyberpunk skyline + windows + vertical neon signs
      for (let i = 0; i < this.cityFront.length; i += 1) {
        const b = this.cityFront[i];
        const bx = b.x * w;
        const bw = b.w * w;
        const by = b.top * h;
        const bh = horizonY - by;
        ctx.fillStyle = '#050812';
        ctx.fillRect(bx, by, bw, bh);

        // Subtle cyan/slate roof edge highlight
        ctx.fillStyle = `rgba(0, 240, 255, ${(0.08 + 0.08 * e).toFixed(3)})`;
        ctx.fillRect(bx, by, bw, 1.2);

        // Sparse lit windows
        if (!this.compact || i % 2 === 0) {
          for (let j = 0; j < b.windows.length; j += 1) {
            const win = b.windows[j];
            ctx.fillStyle = win.color;
            ctx.globalAlpha = 0.42 + 0.58 * e;
            ctx.fillRect(bx + win.rx * bw, by + win.ry * bh, Math.max(1.5, win.rw * bw), Math.max(1.5, win.rh * bh));
          }
          ctx.globalAlpha = 1;
        }

        // Spire + blinking beacon
        if (b.spire) {
          const sx = bx + bw * 0.5;
          const sy = by - b.spireH * h;
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, by);
          ctx.lineTo(sx, sy);
          ctx.stroke();
          const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.7 + b.beaconPhase), 3);
          ctx.fillStyle = b.beaconColor;
          ctx.globalAlpha = pulse * (0.4 + 0.6 * e);
          ctx.beginPath();
          ctx.arc(sx, sy, this.compact ? 1.4 : 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Glowing vertical neon sign strip
        if (b.neonSign) {
          const ns = b.neonSign;
          const nx = ns.x * w;
          const ny = ns.y * h;
          const nh = ns.h * h;
          const [r, g, bl] = ns.color;
          const flicker = 0.84 + 0.16 * Math.sin(t * 3.8 + ns.phase);
          const alpha = flicker * (0.4 + 0.6 * e);

          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const halo = ctx.createRadialGradient(nx, ny + nh * 0.5, 0, nx, ny + nh * 0.5, nh * 0.9);
          halo.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${(0.28 * alpha).toFixed(3)})`);
          halo.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
          ctx.fillStyle = halo;
          ctx.fillRect(nx - nh * 0.9, ny - nh * 0.4, nh * 1.8, nh * 1.8);

          ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, ${(0.9 * alpha).toFixed(3)})`;
          const barW = this.compact ? 2.5 : 4.2;
          ctx.fillRect(nx - barW * 0.5, ny, barW, nh);
          ctx.restore();
        }
      }

      // Wet reflective street horizon band
      const streetGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      streetGrad.addColorStop(0, '#0a1022');
      streetGrad.addColorStop(0.2, '#060a16');
      streetGrad.addColorStop(1, '#03050a');
      ctx.fillStyle = streetGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Subtle glowing horizon seam
      const seamGrad = ctx.createLinearGradient(0, 0, w, 0);
      seamGrad.addColorStop(0, 'rgba(0, 240, 255, 0.08)');
      seamGrad.addColorStop(0.32, `rgba(0, 240, 255, ${(0.34 * e).toFixed(3)})`);
      seamGrad.addColorStop(0.68, `rgba(255, 46, 147, ${(0.28 * e).toFixed(3)})`);
      seamGrad.addColorStop(1, 'rgba(255, 46, 147, 0.08)');
      ctx.fillStyle = seamGrad;
      ctx.fillRect(0, horizonY - 1, w, 2);

      // Shimmering reflected neon columns in wet street
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const streetH = h - horizonY;
      for (let i = 0; i < this.neonColumns.length; i += 1) {
        const col = this.neonColumns[i];
        const [r, g, b] = col.color;
        const cx = col.x * w;
        const cw = col.w * w;
        const bands = this.compact ? 9 : 16;
        for (let s = 0; s < bands; s += 1) {
          const u = s / bands;
          const y = horizonY + 3 + u * streetH * 0.92;
          const sway = Math.sin(t * 2.4 + u * 18 + col.phase) * (2 + u * 8);
          const segW = cw * (0.65 + u * 0.9);
          const segH = Math.max(1.5, streetH / bands * 0.56);
          const alpha = (1 - u * 0.72) * 0.22 * (0.35 + 0.65 * e);
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          ctx.fillRect(cx - segW * 0.5 + sway, y, segW, segH);
        }
      }
      ctx.restore();

      // Ground rain ripples & micro-splashes
      const rippleSpeed = dt * (0.45 + 0.55 * e) * motion;
      for (let i = 0; i < this.groundRipples.length; i += 1) {
        const rp = this.groundRipples[i];
        rp.r += rippleSpeed * (this.compact ? 22 : 34);
        if (rp.r >= rp.maxR) {
          rp.r = 1;
          rp.x = Math.random();
          rp.y = 0.74 + Math.random() * 0.23;
          rp.maxR = (this.compact ? 12 : 24) + Math.random() * (this.compact ? 14 : 26);
        }
        const progress = rp.r / rp.maxR;
        const alpha = (1 - progress) * rp.alpha * (0.3 + 0.7 * e);
        const [r, g, b] = rp.color;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = this.compact ? 0.9 : 1.15;
        ctx.beginPath();
        ctx.ellipse(rp.x * w, rp.y * h, rp.r, rp.r * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3 depth layers of diagonal rain streaks
      const slopeX = -0.14;
      const moveScale = dt * (0.4 + 0.6 * e) * motion;
      ctx.lineCap = 'round';
      for (let i = 0; i < this.rainDrops.length; i += 1) {
        const d = this.rainDrops[i];
        d.y += d.speed * moveScale;
        d.x += d.speed * slopeX * 0.55 * moveScale;
        if (d.y > 1.04) {
          d.y = -0.06 - Math.random() * 0.1;
          d.x = Math.random() * 1.15;
        }
        if (d.x < -0.06) {
          d.x += 1.12;
        }
        const x1 = d.x * w;
        const y1 = d.y * h;
        const x2 = x1 + d.len * slopeX;
        const y2 = y1 - d.len;
        const [r, g, b] = d.color;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(d.alpha * (0.38 + 0.62 * e)).toFixed(3)})`;
        ctx.lineWidth = d.layer === 2 ? (this.compact ? 1.1 : 1.45) : d.layer === 1 ? 0.95 : 0.7;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // -------------------------------------------------------------------------
    // Scene 2: Ondas (top-down dark water surface with concentric neon ripples)
    // -------------------------------------------------------------------------
    drawRipplesScene(ctx, w, h, dt, motion) {
      const e = this.energy;
      const t = this.elapsed;
      const minDim = Math.min(w, h);

      // Deep midnight water base
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      bg.addColorStop(0, '#071422');
      bg.addColorStop(0.55, '#040a14');
      bg.addColorStop(1, '#02040a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 4 drifting neon surface reflections
      const pools = [
        { cx: 0.28 + Math.sin(t * 0.22) * 0.08, cy: 0.34 + Math.cos(t * 0.17) * 0.07, rad: 0.44, col: [0, 240, 255], a: 0.17 },
        { cx: 0.72 + Math.cos(t * 0.19) * 0.08, cy: 0.62 + Math.sin(t * 0.23) * 0.08, rad: 0.42, col: [255, 46, 147], a: 0.14 },
        { cx: 0.68 + Math.sin(t * 0.14) * 0.07, cy: 0.28 + Math.cos(t * 0.21) * 0.06, rad: 0.36, col: [57, 255, 182], a: 0.12 },
        { cx: 0.32 + Math.cos(t * 0.16) * 0.06, cy: 0.74 + Math.sin(t * 0.18) * 0.05, rad: 0.32, col: [255, 174, 66], a: 0.09 },
      ];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < pools.length; i += 1) {
        const p = pools[i];
        const [r, g, b] = p.col;
        const grad = ctx.createRadialGradient(p.cx * w, p.cy * h, 0, p.cx * w, p.cy * h, Math.max(w, h) * p.rad);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(p.a * (0.4 + 0.6 * e)).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Subtle drifting horizontal caustic sheen lines
      ctx.strokeStyle = `rgba(0, 240, 255, ${(0.032 * e).toFixed(3)})`;
      ctx.lineWidth = 1;
      const bandCount = this.compact ? 5 : 10;
      for (let i = 0; i < bandCount; i += 1) {
        const by = (i / bandCount) * h + Math.sin(t * 0.6 + i * 1.4) * 14;
        ctx.beginPath();
        for (let x = 0; x <= w; x += Math.max(28, Math.round(w / 20))) {
          const y = by + Math.sin(x * 0.008 + t * 1.2 + i) * 6;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Spawn periodic raindrops creating concentric ripple rings
      this.waterSpawnTimer -= dt * (0.45 + 0.55 * e) * motion;
      if (this.waterSpawnTimer <= 0) {
        this.waterSpawnTimer = (this.compact ? 0.9 : 0.72) + Math.random() * 0.95;
        const palette = [
          [0, 240, 255],
          [57, 255, 182],
          [255, 46, 147],
          [165, 243, 252],
        ];
        this.waterRipples.push({
          x: 0.08 + Math.random() * 0.84,
          y: 0.1 + Math.random() * 0.8,
          r: 2,
          maxR: minDim * (0.16 + Math.random() * 0.18),
          speed: (this.compact ? 34 : 56) + Math.random() * 24,
          alpha: 0.58 + Math.random() * 0.2,
          color: palette[Math.floor(Math.random() * palette.length)],
          rings: 2 + (Math.random() > 0.55 ? 1 : 0),
        });
        if (this.waterRipples.length > 26) {
          this.waterRipples.shift();
        }
      }

      // Draw expanding concentric rings
      const stepDt = dt * (0.45 + 0.55 * e) * motion;
      for (let i = this.waterRipples.length - 1; i >= 0; i -= 1) {
        const rp = this.waterRipples[i];
        rp.r += rp.speed * stepDt;
        if (rp.r > rp.maxR + 46) {
          this.waterRipples.splice(i, 1);
          continue;
        }
        const [r, g, b] = rp.color;
        for (let k = 0; k < rp.rings; k += 1) {
          const ringR = rp.r - k * (this.compact ? 11 : 19);
          if (ringR <= 1 || ringR > rp.maxR) continue;
          const progress = ringR / rp.maxR;
          const fade = Math.pow(1 - progress, 1.35);
          const alpha = fade * rp.alpha * (1 - k * 0.26) * (0.38 + 0.62 * e);
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = (1 - progress * 0.5) * (k === 0 ? (this.compact ? 1.5 : 2.1) : 1.15);
          ctx.beginPath();
          ctx.arc(rp.x * w, rp.y * h, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Bright impact core droplet on spawn
        if (rp.r < 16) {
          const coreA = (1 - rp.r / 16) * 0.85 * e;
          ctx.fillStyle = `rgba(240, 253, 255, ${coreA.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(rp.x * w, rp.y * h, 2.2 * (1 - rp.r / 20), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Luminous drifting water dust
      for (let i = 0; i < this.waterSparks.length; i += 1) {
        const s = this.waterSparks[i];
        s.x = (s.x + s.vx * stepDt + 1) % 1;
        s.y = (s.y + s.vy * stepDt + 1) % 1;
        const tw = 0.45 + 0.55 * Math.sin(t * 2.0 + s.phase);
        const [r, g, b] = s.color;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(0.45 * tw * (0.35 + 0.65 * e)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // Scene 3: Cristal (rainy night window + smooth city bokeh + sliding drops)
    // -------------------------------------------------------------------------
    drawWindowScene(ctx, w, h, dt, motion) {
      const e = this.energy;
      const t = this.elapsed;
      const minDim = Math.min(w, h);
      const stepDt = dt * (0.4 + 0.6 * e) * motion;

      // Deep night glass background
      const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
      bg.addColorStop(0, '#070a18');
      bg.addColorStop(0.5, '#09071a');
      bg.addColorStop(1, '#04060e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft out-of-focus city bokeh orbs (pure radial gradients — super fast)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.bokeh.length; i += 1) {
        const orb = this.bokeh[i];
        orb.x = (orb.x + orb.vx * stepDt + 1.2) % 1.2 - 0.1;
        orb.y = (orb.y + orb.vy * stepDt + 1.2) % 1.2 - 0.1;
        const bx = orb.x * w;
        const by = orb.y * h;
        const br = orb.r * minDim;
        const pulse = 0.85 + 0.15 * Math.sin(t * 0.9 + orb.pulsePhase);
        const [r, g, b] = orb.color;
        const a = orb.alpha * pulse * (0.42 + 0.58 * e);

        const grad = ctx.createRadialGradient(bx, by, br * 0.12, bx, by, br);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(a * 0.95).toFixed(3)})`);
        grad.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, ${(a * 0.46).toFixed(3)})`);
        grad.addColorStop(0.86, `rgba(${r}, ${g}, ${b}, ${(a * 0.62).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Cool dark glass condensation vignette
      const glassTint = ctx.createRadialGradient(w * 0.5, h * 0.45, minDim * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      glassTint.addColorStop(0, 'rgba(6, 12, 24, 0.18)');
      glassTint.addColorStop(1, 'rgba(3, 5, 12, 0.62)');
      ctx.fillStyle = glassTint;
      ctx.fillRect(0, 0, w, h);

      // Tiny static condensation beads
      for (let i = 0; i < this.condensation.length; i += 1) {
        const c = this.condensation[i];
        const [r, g, b] = c.tint;
        const cx = c.x * w;
        const cy = c.y * h;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(c.alpha * (0.35 + 0.65 * e)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, c.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sliding foreground raindrops with wet refraction trails
      for (let i = 0; i < this.glassDrops.length; i += 1) {
        const d = this.glassDrops[i];
        d.y += d.speed * stepDt * (0.75 + 0.25 * Math.sin(t * 2.1 + d.wobbleSeed));
        if (d.y > 1.08) {
          d.y = -0.08 - Math.random() * 0.1;
          d.x = 0.04 + Math.random() * 0.92;
        }
        const wob = Math.sin(d.y * 16 + d.wobbleSeed) * (this.compact ? 2 : 3.5);
        const dx = d.x * w + wob;
        const dy = d.y * h;
        const tLen = d.trailLen * h;
        const [r, g, b] = d.tint;

        // Wet trail
        const trail = ctx.createLinearGradient(dx, dy - tLen, dx, dy);
        trail.addColorStop(0, 'rgba(180, 235, 255, 0)');
        trail.addColorStop(0.75, `rgba(${r}, ${g}, ${b}, ${(0.18 * (0.4 + 0.6 * e)).toFixed(3)})`);
        trail.addColorStop(1, `rgba(220, 248, 255, ${(0.34 * (0.4 + 0.6 * e)).toFixed(3)})`);
        ctx.strokeStyle = trail;
        ctx.lineWidth = d.r * 0.72;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx - wob * 0.4, dy - tLen);
        ctx.lineTo(dx, dy);
        ctx.stroke();

        // Droplet body
        ctx.fillStyle = `rgba(10, 16, 28, 0.48)`;
        ctx.beginPath();
        ctx.ellipse(dx, dy, d.r * 0.85, d.r * 1.15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Refracted rim glow & specular highlight
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(0.62 * (0.45 + 0.55 * e)).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = `rgba(240, 252, 255, ${(0.82 * (0.45 + 0.55 * e)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(dx - d.r * 0.25, dy - d.r * 0.35, Math.max(1, d.r * 0.28), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // -------------------------------------------------------------------------
    // Scene 4: Cielo nocturno (stars, Milky Way, shooting star, ridge + tower)
    // -------------------------------------------------------------------------
    drawNightSkyScene(ctx, w, h, dt, motion) {
      const e = this.energy;
      const t = this.elapsed;

      // Deep realistic zenith-to-horizon night gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.88);
      sky.addColorStop(0, '#02040a');
      sky.addColorStop(0.36, '#050e1e');
      sky.addColorStop(0.7, '#0b1b32');
      sky.addColorStop(1, '#122238');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Subtle diagonal Milky Way band
      ctx.save();
      ctx.translate(w * 0.5, h * 0.36);
      ctx.rotate(-0.34);
      ctx.globalCompositeOperation = 'lighter';
      const mw = ctx.createRadialGradient(0, 0, 8, 0, 0, Math.max(w, h) * 0.52);
      mw.addColorStop(0, `rgba(110, 175, 255, ${(0.12 * e).toFixed(3)})`);
      mw.addColorStop(0.45, `rgba(60, 140, 220, ${(0.06 * e).toFixed(3)})`);
      mw.addColorStop(1, 'rgba(20, 40, 90, 0)');
      ctx.fillStyle = mw;
      ctx.scale(1.65, 0.34);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(w, h) * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Horizon atmospheric glow
      const horGlow = ctx.createLinearGradient(0, h * 0.58, 0, h * 0.86);
      horGlow.addColorStop(0, 'rgba(0, 240, 255, 0)');
      horGlow.addColorStop(1, `rgba(0, 240, 255, ${(0.09 * e).toFixed(3)})`);
      ctx.fillStyle = horGlow;
      ctx.fillRect(0, h * 0.58, w, h * 0.3);

      // Multi-temperature twinkling starfield
      for (let i = 0; i < this.stars.length; i += 1) {
        const s = this.stars[i];
        const tw = 0.55 + 0.45 * Math.sin(t * s.twinkleSpeed + s.phase);
        const [r, g, b] = s.color;
        const a = s.alpha * tw * (0.45 + 0.55 * e);
        const sx = s.x * w;
        const sy = s.y * h;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (!this.compact && s.r > 1.7) {
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(a * 0.25).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Shooting star lifecycle
      const stepDt = dt * (0.45 + 0.55 * e) * motion;
      if (!this.shootingStar) {
        this.shootingTimer -= stepDt;
        if (this.shootingTimer <= 0) {
          this.shootingTimer = 4.6 + Math.random() * 6.5;
          this.shootingStar = {
            x: 0.14 + Math.random() * 0.62,
            y: 0.08 + Math.random() * 0.26,
            vx: 0.36 + Math.random() * 0.14,
            vy: 0.15 + Math.random() * 0.08,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.45,
          };
        }
      } else {
        const st = this.shootingStar;
        st.life += stepDt;
        st.x += st.vx * stepDt;
        st.y += st.vy * stepDt;
        if (st.life >= st.maxLife) {
          this.shootingStar = null;
        } else {
          const p = st.life / st.maxLife;
          const fade = Math.sin(p * Math.PI);
          const hx = st.x * w;
          const hy = st.y * h;
          const tx = hx - st.vx * w * 0.24;
          const ty = hy - st.vy * h * 0.24;
          const tail = ctx.createLinearGradient(tx, ty, hx, hy);
          tail.addColorStop(0, 'rgba(0, 240, 255, 0)');
          tail.addColorStop(0.7, `rgba(140, 245, 255, ${(0.45 * fade * e).toFixed(3)})`);
          tail.addColorStop(1, `rgba(255, 255, 255, ${(0.95 * fade * e).toFixed(3)})`);
          ctx.strokeStyle = tail;
          ctx.lineWidth = this.compact ? 1.4 : 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(hx, hy);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 255, 255, ${(fade * e).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(hx, hy, this.compact ? 1.6 : 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Distant mountain ridge silhouette
      this.drawRidge(ctx, this.ridgePointsBack, w, h, '#070f1d', `rgba(0, 240, 255, ${(0.1 * e).toFixed(3)})`);

      // Radio tower / observatory silhouette perched on back ridge
      const towerIdx = Math.floor(this.ridgePointsBack.length * 0.72);
      const anchor = this.ridgePointsBack[towerIdx];
      if (anchor) {
        const ax = anchor.x * w;
        const ay = anchor.y * h + 2;
        const th = h * (this.compact ? 0.11 : 0.095);
        ctx.strokeStyle = '#040812';
        ctx.lineWidth = this.compact ? 1.6 : 2.1;
        ctx.beginPath();
        ctx.moveTo(ax - th * 0.16, ay + 6);
        ctx.lineTo(ax, ay - th);
        ctx.lineTo(ax + th * 0.16, ay + 6);
        ctx.stroke();

        // Crossbars
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(10, 20, 36, 0.9)';
        ctx.beginPath();
        ctx.moveTo(ax - th * 0.11, ay - th * 0.25);
        ctx.lineTo(ax + th * 0.11, ay - th * 0.25);
        ctx.moveTo(ax - th * 0.07, ay - th * 0.56);
        ctx.lineTo(ax + th * 0.07, ay - th * 0.56);
        ctx.stroke();

        // Aviation blinking red beacon
        const pulse = 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9), 4);
        ctx.fillStyle = `rgba(255, 58, 92, ${(pulse * (0.45 + 0.55 * e)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ax, ay - th, this.compact ? 1.8 : 2.4, 0, Math.PI * 2);
        ctx.fill();

        const bGlow = ctx.createRadialGradient(ax, ay - th, 0, ax, ay - th, this.compact ? 10 : 18);
        bGlow.addColorStop(0, `rgba(255, 46, 100, ${(0.45 * pulse * e).toFixed(3)})`);
        bGlow.addColorStop(1, 'rgba(255, 46, 100, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(ax, ay - th, this.compact ? 10 : 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Foreground darker ridge
      this.drawRidge(ctx, this.ridgePointsFront, w, h, '#03060c', 'rgba(0, 240, 255, 0.05)');
    }

    drawTasBackdrop(ctx, w, h) {
      const t = this.elapsed;
      const e = this.energy;
      const grad = ctx.createRadialGradient(
        w * (0.5 + Math.sin(t * 0.14) * 0.06),
        h * (0.48 + Math.cos(t * 0.11) * 0.04),
        Math.min(w, h) * 0.08,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.78
      );
      grad.addColorStop(0, `rgba(0, 48, 68, ${(0.32 + 0.28 * e).toFixed(3)})`);
      grad.addColorStop(0.46, '#050b16');
      grad.addColorStop(1, '#020409');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle horizon glow ring behind the 10:9 game bezel
      const halo = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.16,
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.62
      );
      halo.addColorStop(0, `rgba(57, 255, 182, ${(0.04 + 0.05 * e).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      if (this.compact) {
        const mono = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(0, 240, 255, 0.85)';
        ctx.font = `700 16px ${mono}`;
        ctx.fillText("LINK'S AWAKENING DX", w * 0.5, h * 0.44);
        ctx.fillStyle = 'rgba(57, 255, 182, 0.82)';
        ctx.font = `600 11px ${mono}`;
        ctx.fillText('TAS 100% SIN CORTES', w * 0.5, h * 0.56);
        ctx.restore();
      }
    }

    drawRidge(ctx, points, w, h, fill, stroke) {
      if (!points || points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let i = 0; i < points.length; i += 1) {
        ctx.lineTo(points[i].x * w, points[i].y * h);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < points.length; i += 1) {
        const px = points[i].x * w;
        const py = points[i].y * h;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // ---------------------------------------------------------------------------
  // DOM references
  // ---------------------------------------------------------------------------
  const dom = {
    body: document.body,
    bgCanvas: document.getElementById('bgCanvas'),
    tasStage: document.getElementById('tasStage'),
    tasFrame: document.getElementById('tasFrame'),
    tasVideo: document.getElementById('tasVideo'),
    tasOverlay: document.getElementById('tasOverlay'),
    tasOverlayTitle: document.getElementById('tasOverlayTitle'),
    tasOverlaySub: document.getElementById('tasOverlaySub'),
    tasOverlayActions: document.getElementById('tasOverlayActions'),
    tasFallbackLocalBtn: document.getElementById('tasFallbackLocalBtn'),
    tasFallbackGbcBtn: document.getElementById('tasFallbackGbcBtn'),
    tasCreditBadge: document.getElementById('tasCreditBadge'),
    tasScrubber: document.getElementById('tasScrubber'),
    tasScrubberFill: document.getElementById('tasScrubberFill'),
    tasRunBtn: document.getElementById('tasRunBtn'),
    tasSpeedBtn: document.getElementById('tasSpeedBtn'),
    tasAudioBtn: document.getElementById('tasAudioBtn'),
    tasLocalBtn: document.getElementById('tasLocalBtn'),
    gbcBotBtn: document.getElementById('gbcBotBtn'),
    gbcSpeedBtn: document.getElementById('gbcSpeedBtn'),
    gbcLoadBtn: document.getElementById('gbcLoadBtn'),
    gbcAudioBtn: document.getElementById('gbcAudioBtn'),
    gbcSaveBtn: document.getElementById('gbcSaveBtn'),
    gbcLoadStateBtn: document.getElementById('gbcLoadStateBtn'),
    gbcResetBtn: document.getElementById('gbcResetBtn'),
    romFileInput: document.getElementById('romFileInput'),
    videoFileInput: document.getElementById('videoFileInput'),
    dropOverlay: document.getElementById('dropOverlay'),
    pipCanvas: document.getElementById('pipCanvas'),
    pipVideo: document.getElementById('pipVideo'),
    hudTopbar: document.querySelector('.hud-topbar'),
    hudDock: document.querySelector('.hud-dock'),
    statusText: document.getElementById('statusText'),
    engineBadge: document.getElementById('engineBadge'),
    engineText: document.getElementById('engineText'),
    localHint: document.getElementById('localHint'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    mapBtn: document.getElementById('mapBtn'),
    mapModal: document.getElementById('mapModal'),
    mapCloseBtn: document.getElementById('mapCloseBtn'),
    mapRegion: document.getElementById('mapRegion'),
    mapGrid: document.getElementById('mapGrid'),
    countdownBadge: document.getElementById('countdownBadge'),
    powerBtn: document.getElementById('powerBtn'),
    powerIcon: document.getElementById('powerIcon'),
    powerLabel: document.getElementById('powerLabel'),
    timerPresets: document.getElementById('timerPresets'),
    sceneSelector: document.getElementById('sceneSelector'),
    pipPrimaryBtn: document.getElementById('pipPrimaryBtn'),
    pipPrimaryLabel: document.getElementById('pipPrimaryLabel'),
    pipVideoBtn: document.getElementById('pipVideoBtn'),
    pipVideoLabel: document.getElementById('pipVideoLabel'),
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

  const gbcController =
    window.AlwaysOnGBC && typeof window.AlwaysOnGBC.createController === 'function'
      ? window.AlwaysOnGBC.createController()
      : null;

  const state = {
    isAwake: false,
    scene: loadInitialScene(),
    presetMinutes: null,
    remainingMs: 0,
    lastTickAt: Date.now(),
    isVideoPip: false,
    activeVideoPipEl: null,
    isVideoPlaying: false,
    isTogglingPip: false,
    programmaticVideoChange: false,
    isMapOpen: false,
    hudHovered: false,
    hudHideTimer: null,
    wakeLocks: {
      main: null,
      docPip: null,
    },
    miniSession: null, // { win, kind: 'docPip' | 'popup', renderer, rafId, ui, tasSlot, removeListeners }
    streamInitialized: false,
    lastPipDrawMs: 0,
    lastUiSyncMs: 0,
    toastTimer: null,
    tickerWorker: null,
    tickerInterval: null,
    tasRunId: '100p',
    tasLoadedSrc: '',
    tasLocalUrl: null,
    tasLocalName: '',
    tasFallbackTried: false,
    tasSpeedIdx: 0,
    tasMuted: true,
    tasError: false,
    tasLoading: false,
    dragDepth: 0,
  };

  const islandInit = loadIslandParams();
  if (gbcController) {
    gbcController.botEnabled = !islandInit.botDisabled;
    if (islandInit.initialSpeed && typeof gbcController.setSpeed === 'function') {
      gbcController.setSpeed(islandInit.initialSpeed);
    }
    gbcController.onBotStateChange = (st) => {
      if (st && st.manualTakeover) {
        showToast('CONTROL MANUAL · PULSA BOT PARA REANUDAR', 2600);
      }
      syncUi();
    };
  }
  const bgRenderer = new SceneRenderer({
    canvas: dom.bgCanvas,
    compact: false,
    scene: state.scene,
    gbc: gbcController,
    isAwake: false,
    initialRoom: islandInit.initialRoom,
    initialDungeon: islandInit.initialDungeon,
    initialEnding: islandInit.initialEnding,
  });

  const pipRenderer = new SceneRenderer({
    canvas: dom.pipCanvas,
    compact: true,
    scene: state.scene,
    gbc: gbcController,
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
    }, durationMs || 2800);
  }

  // ---------------------------------------------------------------------------
  // Auto-hiding Video-Player HUD Controller
  // ---------------------------------------------------------------------------
  function isKeyboardFocusInHud() {
    const active = document.activeElement;
    if (!active || !(active instanceof HTMLElement)) return false;
    const inHud =
      (dom.hudTopbar && dom.hudTopbar.contains(active)) ||
      (dom.hudDock && dom.hudDock.contains(active));
    if (!inHud) return false;
    try {
      return active.matches(':focus-visible');
    } catch (_) {
      return false;
    }
  }

  function scheduleHudHide(delayMs) {
    window.clearTimeout(state.hudHideTimer);
    if (!state.isAwake || state.hudHovered || isKeyboardFocusInHud()) {
      dom.body.classList.remove('hud-hidden');
      return;
    }
    state.hudHideTimer = window.setTimeout(() => {
      if (state.isAwake && !state.hudHovered && !isKeyboardFocusInHud()) {
        dom.body.classList.add('hud-hidden');
      }
    }, typeof delayMs === 'number' ? delayMs : HUD_IDLE_MS);
  }

  function revealHud(tempHoldMs) {
    dom.body.classList.remove('hud-hidden');
    scheduleHudHide(tempHoldMs);
  }

  // ---------------------------------------------------------------------------
  // Optional auto-stop countdown logic (no visible clock on screen!)
  // ---------------------------------------------------------------------------
  function updateTimerClock(nowMs) {
    if (state.isAwake && state.presetMinutes !== null) {
      const delta = Math.max(0, nowMs - state.lastTickAt);
      state.lastTickAt = nowMs;
      state.remainingMs -= delta;
      if (state.remainingMs <= 0) {
        state.remainingMs = state.presetMinutes * 60 * 1000;
        setAwake(false, { silent: true });
        revealHud();
        showToast('TEMPORIZADOR COMPLETADO · BLOQUEO RESTAURADO', 4400);
        return true;
      }
    } else {
      state.lastTickAt = nowMs;
    }
    return false;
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
    }

    const buttons = dom.timerPresets.querySelectorAll('.seg-btn');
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
    const anyWL = Boolean(state.wakeLocks.main || state.wakeLocks.docPip);
    let label = 'STANDBY';
    let fallback = false;

    if (!state.isAwake) {
      label = state.isVideoPip ? 'PIP:PAUSED' : 'STANDBY';
    } else if (anyWL && (state.miniSession || state.isVideoPip)) {
      label = 'WAKELOCK+PIP';
    } else if (anyWL) {
      label = 'WAKELOCK:ON';
    } else if (state.isVideoPlaying) {
      label = 'VIDEO:STREAM';
      fallback = true;
    } else {
      label = 'BOOTING...';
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

  // ---------------------------------------------------------------------------
  // Uncut TAS Video Controller (Archive.org #4929M 100% / #4017M Any% / Local MP4)
  // ---------------------------------------------------------------------------
  function getActiveTasRun() {
    return TAS_RUNS[state.tasRunId] || TAS_RUNS['100p'];
  }

  function updateTasOverlay() {
    if (!dom.tasOverlay) return;
    if (state.scene !== 'tas') {
      dom.tasOverlay.hidden = true;
      return;
    }
    if (state.tasError) {
      dom.tasOverlay.hidden = false;
      dom.tasOverlayTitle.textContent = 'NO SE PUDO REPRODUCIR EL VÍDEO';
      dom.tasOverlaySub.textContent =
        'SIN CONEXIÓN O STREAM BLOQUEADO. CARGA UN MP4 LOCAL O USA EL EMULADOR GBC REAL CON TU ROM.';
      dom.tasOverlayActions.hidden = false;
    } else if (state.tasLoading && dom.tasVideo.readyState < 2) {
      dom.tasOverlay.hidden = false;
      dom.tasOverlayTitle.textContent = 'CARGANDO GAMEPLAY 100%...';
      dom.tasOverlaySub.textContent = state.tasLocalUrl
        ? `ARCHIVO LOCAL: ${state.tasLocalName}`
        : `CONECTANDO CON TASVIDEOS #${state.tasRunId === '100p' ? '4929M' : '4017M'}`;
      dom.tasOverlayActions.hidden = true;
    } else {
      dom.tasOverlay.hidden = true;
    }
  }

  function syncTasPlayback() {
    if (!dom.tasVideo) return;
    if (state.scene !== 'tas') {
      if (!dom.tasVideo.paused) {
        dom.tasVideo.pause();
      }
      return;
    }

    const desiredSrc = state.tasLocalUrl || getActiveTasRun().url;
    if (state.tasLoadedSrc !== desiredSrc) {
      state.tasLoadedSrc = desiredSrc;
      state.tasError = false;
      state.tasLoading = true;
      dom.tasVideo.src = desiredSrc;
      dom.tasVideo.load();
    }

    dom.tasVideo.muted = state.tasMuted;
    dom.tasVideo.playbackRate = TAS_SPEEDS[state.tasSpeedIdx] || 1;
    updateTasOverlay();

    if (state.isAwake && !state.tasError) {
      const p = dom.tasVideo.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Autoplay blocked without gesture; user can press play/audio
        });
      }
    } else if (!dom.tasVideo.paused) {
      dom.tasVideo.pause();
    }
  }

  function toggleTasRun() {
    if (state.tasLocalUrl) {
      URL.revokeObjectURL(state.tasLocalUrl);
      state.tasLocalUrl = null;
      state.tasLocalName = '';
    }
    state.tasRunId = state.tasRunId === '100p' ? 'anyp' : '100p';
    state.tasFallbackTried = false;
    state.tasError = false;
    state.tasLoading = true;
    syncTasPlayback();
    syncUi();
    showToast(`MODO: ${getActiveTasRun().label}`, 2000);
  }

  function cycleTasSpeed() {
    state.tasSpeedIdx = (state.tasSpeedIdx + 1) % TAS_SPEEDS.length;
    const rate = TAS_SPEEDS[state.tasSpeedIdx];
    if (dom.tasVideo) dom.tasVideo.playbackRate = rate;
    syncUi();
    showToast(`VELOCIDAD TAS: ${rate}×`, 1400);
  }

  function toggleTasAudio() {
    state.tasMuted = !state.tasMuted;
    if (dom.tasVideo) {
      dom.tasVideo.muted = state.tasMuted;
      if (!state.tasMuted && state.isAwake && state.scene === 'tas') {
        dom.tasVideo.play().catch(() => {});
      }
    }
    syncUi();
  }

  function loadLocalVideoFile(file) {
    if (!file) return;
    if (state.tasLocalUrl) {
      URL.revokeObjectURL(state.tasLocalUrl);
    }
    state.tasLocalUrl = URL.createObjectURL(file);
    state.tasLocalName = file.name || 'gameplay.mp4';
    state.tasError = false;
    state.tasFallbackTried = true;
    setScene('tas', true);
    if (!state.isAwake) {
      setAwake(true, { silent: true });
    } else {
      syncTasPlayback();
    }
    syncUi();
    showToast(`VÍDEO LOCAL: ${state.tasLocalName}`, 2400);
  }

  function updateTasScrubber() {
    if (!dom.tasScrubber || !dom.tasScrubberFill || !dom.tasVideo) return;
    const dur = dom.tasVideo.duration;
    if (state.scene === 'tas' && Number.isFinite(dur) && dur > 0) {
      const pct = Math.max(0, Math.min(100, (dom.tasVideo.currentTime / dur) * 100));
      dom.tasScrubberFill.style.width = `${pct.toFixed(2)}%`;
      dom.tasScrubber.setAttribute('aria-valuenow', String(Math.round(pct)));
    } else {
      dom.tasScrubberFill.style.width = '0%';
      dom.tasScrubber.setAttribute('aria-valuenow', '0');
    }
  }

  async function handleRomFile(file) {
    if (!file || !gbcController) return;
    setScene('gbc', true);
    showToast('CARGANDO CARTUCHO .GBC...', 2000);
    const ok = await gbcController.loadRomFromFile(file);
    if (ok) {
      if (!state.isAwake) {
        setAwake(true, { silent: true });
      }
      showToast(`ROM LISTA: ${file.name}`, 2400);
    } else {
      showToast(gbcController.errorMessage || 'NO SE PUDO CARGAR LA ROM', 3200);
    }
    syncUi();
  }

  function restoreTasVideoToStage() {
    if (!dom.tasVideo || !dom.tasFrame) return;
    if (dom.tasVideo.parentElement !== dom.tasFrame) {
      dom.tasFrame.insertBefore(dom.tasVideo, dom.tasOverlay || null);
      if (state.scene === 'tas' && state.isAwake && dom.tasVideo.paused) {
        dom.tasVideo.play().catch(() => {});
      }
    }
  }

  function mountTasVideoIntoMini(session) {
    if (!session || !session.tasSlot || !dom.tasVideo) return;
    if (state.scene === 'tas' && !state.tasError) {
      if (dom.tasVideo.parentElement !== session.tasSlot) {
        session.tasSlot.textContent = '';
        session.tasSlot.appendChild(dom.tasVideo);
        session.tasSlot.hidden = false;
        if (state.isAwake && dom.tasVideo.paused) {
          dom.tasVideo.play().catch(() => {});
        }
      }
    } else {
      restoreTasVideoToStage();
      session.tasSlot.hidden = true;
    }
  }

  function updateMediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'AlwaysOn',
        artist: state.isAwake ? 'Equipo despierto' : 'En espera',
        album: SCENE_FULL_LABELS[state.scene] || 'Lluvia neón',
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
    syncTasPlayback();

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
        state.isAwake = false;
        bgRenderer.setAwake(false);
        pipRenderer.setAwake(false);
        if (state.miniSession && state.miniSession.renderer) {
          state.miniSession.renderer.setAwake(false);
        }
        syncUi();
        updateMediaSession();
        revealHud();
        if (!opts.silent) {
          showToast('NO SE PUDO ACTIVAR · PULSA PARA REINTENTAR');
        }
        return false;
      }

      scheduleHudHide();
      if (!opts.silent) {
        showToast('ONLINE · BLOQUEO DESACTIVADO', 2200);
      }
      updateEngineBadge();
      return true;
    }

    await Promise.all([
      releaseWakeLock('main'),
      releaseWakeLock('docPip'),
      syncVideoPlayback(),
    ]);

    revealHud();
    if (!opts.silent) {
      showToast('STANDBY · MODO DESPIERTO EN PAUSA', 2000);
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // Retro-Tech Video PiP HUD rendering (480x270)
  // ---------------------------------------------------------------------------
  function drawCornerBrackets(ctx, w, h, pad, len, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    // TL
    ctx.moveTo(pad, pad + len);
    ctx.lineTo(pad, pad);
    ctx.lineTo(pad + len, pad);
    // TR
    ctx.moveTo(w - pad - len, pad);
    ctx.lineTo(w - pad, pad);
    ctx.lineTo(w - pad, pad + len);
    // BL
    ctx.moveTo(pad, h - pad - len);
    ctx.lineTo(pad, h - pad);
    ctx.lineTo(pad + len, h - pad);
    // BR
    ctx.moveTo(w - pad - len, h - pad);
    ctx.lineTo(w - pad, h - pad);
    ctx.lineTo(w - pad, h - pad - len);
    ctx.stroke();
  }

  function drawPipHud(nowPerfMs) {
    pipRenderer.render(nowPerfMs);
    const ctx = pipRenderer.ctx;
    const w = pipRenderer.width;
    const h = pipRenderer.height;

    ctx.save();
    // Keep PiP completely unobstructed — only subtle corner status tag & bottom laser bar
    const monoFont = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    const statusText = state.isAwake ? '[● ONLINE]' : '[○ STANDBY]';
    const statusColor = state.isAwake ? '#39ffb6' : '#ffae42';

    ctx.fillStyle = 'rgba(4, 8, 16, 0.62)';
    ctx.fillRect(10, 10, 108, 22);
    ctx.font = `700 12px ${monoFont}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = statusColor;
    ctx.fillText(statusText, 18, 21.5);

    if (state.scene === 'tas') {
      ctx.fillStyle = 'rgba(4, 8, 16, 0.56)';
      ctx.fillRect(10, h - 30, 178, 18);
      ctx.font = `600 10px ${monoFont}`;
      ctx.fillStyle = '#00f0ff';
      ctx.fillText('TAS 100% · LINK\'S AWAKENING DX', 16, h - 21);
    }

    if (state.presetMinutes !== null) {
      const cdText = formatDuration(state.remainingMs);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.62)';
      ctx.fillRect(w - 92, 10, 82, 22);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#00f0ff';
      ctx.fillText(cdText, w - 18, 21.5);
    }

    // Bottom neon laser progress bar
    const barY = h - 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, barY, w, 4);

    const progress = getCountdownProgress();
    if (progress !== null) {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#00f0ff');
      grad.addColorStop(1, '#39ffb6');
      ctx.fillStyle = state.isAwake ? grad : '#ffae42';
      ctx.fillRect(0, barY, w * progress, 4);
    } else if (state.isAwake) {
      const sweepW = w * 0.3;
      const offset = ((nowPerfMs * 0.11) % (w + sweepW)) - sweepW;
      const grad = ctx.createLinearGradient(offset, 0, offset + sweepW, 0);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0)');
      grad.addColorStop(0.5, 'rgba(0, 240, 255, 0.92)');
      grad.addColorStop(1, 'rgba(57, 255, 182, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, barY, w, 4);
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Scene switching
  // ---------------------------------------------------------------------------
  function setScene(scene, silent) {
    if (!SCENES.includes(scene)) return;
    state.scene = scene;
    writeStorage(STORAGE_SCENE_KEY, scene);
    bgRenderer.setScene(scene);
    pipRenderer.setScene(scene);
    if (state.miniSession && state.miniSession.renderer) {
      state.miniSession.renderer.setScene(scene);
      mountTasVideoIntoMini(state.miniSession);
    }
    if (scene === 'gbc' && gbcController) {
      gbcController.ensureBoot().then(() => syncUi());
    } else if (gbcController) {
      gbcController.clearInput();
    }
    syncTasPlayback();

    const buttons = dom.sceneSelector.querySelectorAll('.seg-btn');
    buttons.forEach((btn) => {
      const active = btn.dataset.scene === scene;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    syncUi();
    updateMediaSession();
    syncMiniUi();
    if (!silent) {
      showToast(`ESCENA: ${SCENE_FULL_LABELS[scene].toUpperCase()}`, 1700);
    }
  }

  function cycleScene() {
    const idx = SCENES.indexOf(state.scene);
    const next = SCENES[(idx + 1) % SCENES.length];
    setScene(next, false);
  }

  // ---------------------------------------------------------------------------
  // Interactive Full 8x8 Koholint Map Overlay
  // ---------------------------------------------------------------------------
  function buildMapGrid() {
    if (!dom.mapGrid || !window.AlwaysOnIslandData) return;
    const { WORLD_COLS, WORLD_ROWS, OVERWORLD, BIOMES } = window.AlwaysOnIslandData;
    dom.mapGrid.textContent = '';
    for (let ry = 0; ry < WORLD_ROWS; ry += 1) {
      for (let rx = 0; rx < WORLD_COLS; rx += 1) {
        const key = `${rx},${ry}`;
        const rm = OVERWORLD[key];
        const biome = rm ? BIOMES[rm.biome] : BIOMES.village;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-cell';
        btn.dataset.room = key;
        btn.style.background = biome.mini;
        btn.title = rm ? `${rm.name} (${key})` : key;
        btn.setAttribute('aria-label', rm ? `Ir a ${rm.name}` : `Ir a ${key}`);
        if (rm && rm.portal) {
          if (rm.portal.dungeonId === 'D9') {
            btn.textContent = '🥚';
            btn.style.fontSize = '0.78rem';
          } else {
            btn.textContent = rm.portal.dungeonId.replace('D', '');
            btn.style.color = '#fff8cf';
            btn.style.textShadow = '0 1px 2px #000';
          }
        } else if (key === '2,9') {
          btn.textContent = '★';
          btn.style.color = '#fff8cf';
          btn.style.textShadow = '0 1px 2px #000';
        }
        btn.addEventListener('pointerenter', () => {
          if (rm && dom.mapRegion) dom.mapRegion.textContent = `VER: ${rm.name} (${key})`;
        });
        btn.addEventListener('click', () => {
          if (bgRenderer.island) {
            setScene('island', true);
            bgRenderer.island.teleportToRoom(key);
            showToast(`TELETRANSPORTE: ${rm ? rm.name : key}`, 1800);
          }
          setMapOpen(false);
        });
        dom.mapGrid.appendChild(btn);
      }
    }
  }

  function refreshMapModal() {
    if (!state.isMapOpen || !bgRenderer.island || !dom.mapGrid) return;
    const ms = bgRenderer.island.getMapState();
    const visited = new Set(ms.visitedRooms);
    const cleared = new Set(ms.clearedDungeons);
    if (dom.mapRegion) {
      const total =
        window.AlwaysOnIslandData.WORLD_COLS * window.AlwaysOnIslandData.WORLD_ROWS;
      dom.mapRegion.textContent = `UBICACIÓN: ${ms.currentName} · ${ms.visitedRooms.length}/${total} PANTALLAS · ${ms.instruments.filter(Boolean).length}/8 INST.`;
    }
    const cells = dom.mapGrid.querySelectorAll('.map-cell');
    cells.forEach((cell) => {
      const key = cell.dataset.room;
      const rm = window.AlwaysOnIslandData.OVERWORLD[key];
      cell.classList.toggle('is-current', key === ms.roomKey);
      cell.classList.toggle('is-unvisited', !visited.has(key));
      cell.classList.toggle('is-cleared', Boolean(rm && rm.portal && cleared.has(rm.portal.dungeonId)));
    });
  }

  function setMapOpen(open) {
    state.isMapOpen = Boolean(open);
    if (dom.mapModal) dom.mapModal.hidden = !state.isMapOpen;
    if (dom.mapBtn) dom.mapBtn.setAttribute('aria-pressed', state.isMapOpen ? 'true' : 'false');
    if (state.isMapOpen) {
      if (state.scene !== 'island') setScene('island', true);
      window.clearTimeout(state.hudHideTimer);
      dom.body.classList.remove('hud-hidden');
      refreshMapModal();
    } else {
      scheduleHudHide();
    }
  }

  // ---------------------------------------------------------------------------
  // Fullscreen
  // ---------------------------------------------------------------------------
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      const el = document.documentElement;
      if (typeof el.requestFullscreen === 'function') {
        el.requestFullscreen().catch(() => {
          showToast('PANTALLA COMPLETA NO PERMITIDA');
        });
      } else {
        showToast('PANTALLA COMPLETA NO DISPONIBLE');
      }
    } else if (typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {});
    }
  }

  // ---------------------------------------------------------------------------
  // Shared retro-tech mini widget (Document PiP + Mini Popup fallback)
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
        background: #04060d;
        color: #e6f4ff;
        font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-variant-numeric: tabular-nums;
        user-select: none;
      }
      canvas#miniCanvas {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
      }
      .tas-pip-slot {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #020408;
      }
      .tas-pip-slot[hidden] {
        display: none;
      }
      .tas-pip-slot video {
        width: 100%;
        height: 100%;
        object-fit: contain;
        image-rendering: pixelated;
        image-rendering: crisp-edges;
        background: #000;
      }
      .scanlines {
        position: fixed;
        inset: 0;
        pointer-events: none;
        background: repeating-linear-gradient(
          to bottom,
          transparent 0px,
          transparent 2px,
          rgba(255, 255, 255, 0.025) 3px
        );
      }
      .scrim {
        position: fixed;
        inset: 0;
        background: radial-gradient(circle at 50% 45%, rgba(3, 6, 14, 0.25), rgba(3, 6, 14, 0.72));
        pointer-events: none;
      }
      .frame {
        position: fixed;
        inset: 6px;
        pointer-events: none;
        border: 1px solid rgba(0, 240, 255, 0.26);
      }
      body[data-awake="false"] .frame {
        border-color: rgba(255, 174, 66, 0.34);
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
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.08em;
      }
      .status {
        padding: 3px 7px;
        border-radius: 3px;
        background: rgba(4, 8, 16, 0.68);
        border: 1px solid rgba(57, 255, 182, 0.36);
        color: #39ffb6;
      }
      body[data-awake="false"] .status {
        border-color: rgba(255, 174, 66, 0.42);
        color: #ffae42;
      }
      .countdown {
        padding: 3px 7px;
        border-radius: 3px;
        background: rgba(4, 8, 16, 0.68);
        border: 1px solid rgba(0, 240, 255, 0.32);
        color: #00f0ff;
      }
      .actions {
        display: flex;
        align-items: center;
        gap: 6px;
        opacity: 0;
        transition: opacity 0.22s ease;
      }
      body:hover .actions,
      body:focus-within .actions {
        opacity: 1;
      }
      button {
        appearance: none;
        border: 1px solid rgba(0, 240, 255, 0.32);
        border-radius: 3px;
        background: rgba(5, 9, 18, 0.82);
        color: #e6f4ff;
        font-family: inherit;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        height: 28px;
        padding: 0 9px;
        cursor: pointer;
        transition: background 0.16s ease, border-color 0.16s ease;
      }
      button:hover {
        background: rgba(0, 240, 255, 0.18);
        border-color: #00f0ff;
      }
      button:focus-visible {
        outline: 2px solid #00f0ff;
        outline-offset: 2px;
      }
      .btn-toggle {
        flex: 1;
        border-color: rgba(57, 255, 182, 0.5);
        color: #d9fff0;
      }
      body[data-awake="false"] .btn-toggle {
        border-color: rgba(255, 174, 66, 0.55);
        color: #ffe3b8;
      }
      .bar {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        height: 3px;
        background: rgba(255, 255, 255, 0.1);
        overflow: hidden;
      }
      .bar-fill {
        height: 100%;
        width: 100%;
        background: linear-gradient(90deg, #00f0ff, #39ffb6);
        transform-origin: left center;
        transition: transform 0.25s linear;
      }
      body[data-awake="false"] .bar-fill {
        background: #ffae42;
      }
    `;
  }

  function mountMiniWidget(targetWin, kind) {
    const doc = targetWin.document;
    doc.title = 'AlwaysOn // PiP';
    doc.head.textContent = '';
    doc.body.textContent = '';
    doc.body.setAttribute('data-awake', state.isAwake ? 'true' : 'false');

    const styleEl = doc.createElement('style');
    styleEl.textContent = buildMiniWidgetCss();
    doc.head.appendChild(styleEl);

    const canvas = doc.createElement('canvas');
    canvas.id = 'miniCanvas';
    doc.body.appendChild(canvas);

    const tasSlot = doc.createElement('div');
    tasSlot.className = 'tas-pip-slot';
    tasSlot.hidden = true;
    doc.body.appendChild(tasSlot);

    const scanlines = doc.createElement('div');
    scanlines.className = 'scanlines';
    doc.body.appendChild(scanlines);

    const scrim = doc.createElement('div');
    scrim.className = 'scrim';
    doc.body.appendChild(scrim);

    const frame = doc.createElement('div');
    frame.className = 'frame';
    doc.body.appendChild(frame);

    const hud = doc.createElement('div');
    hud.className = 'hud';

    const top = doc.createElement('div');
    top.className = 'top';
    const statusText = doc.createElement('span');
    statusText.className = 'status';
    const countdownEl = doc.createElement('span');
    countdownEl.className = 'countdown';
    countdownEl.hidden = true;
    top.appendChild(statusText);
    top.appendChild(countdownEl);

    const actions = doc.createElement('div');
    actions.className = 'actions';

    const toggleBtn = doc.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-toggle';

    const sceneBtn = doc.createElement('button');
    sceneBtn.type = 'button';
    sceneBtn.title = 'Cambiar escena de fondo';

    const returnBtn = doc.createElement('button');
    returnBtn.type = 'button';
    returnBtn.textContent = 'VOLVER';
    returnBtn.title = 'Cerrar y volver a la ventana principal';

    actions.appendChild(toggleBtn);
    actions.appendChild(sceneBtn);
    actions.appendChild(returnBtn);

    hud.appendChild(top);
    hud.appendChild(actions);
    doc.body.appendChild(hud);

    const bar = doc.createElement('div');
    bar.className = 'bar';
    const barFill = doc.createElement('div');
    barFill.className = 'bar-fill';
    bar.appendChild(barFill);
    doc.body.appendChild(bar);

    const renderer = new SceneRenderer({
      canvas,
      compact: true,
      scene: state.scene,
      gbc: gbcController,
      isAwake: state.isAwake,
    });

    const handleResize = () => {
      renderer.resize(targetWin.innerWidth, targetWin.innerHeight, targetWin.devicePixelRatio);
    };
    handleResize();

    const onToggle = () => {
      setAwake(!state.isAwake);
    };
    const onScene = () => {
      cycleScene();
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
    sceneBtn.addEventListener('click', onScene);
    returnBtn.addEventListener('click', onReturn);
    targetWin.addEventListener('resize', handleResize);
    targetWin.addEventListener('pagehide', onUnload);

    const session = {
      win: targetWin,
      kind,
      renderer,
      rafId: 0,
      tasSlot,
      ui: { statusText, countdownEl, toggleBtn, sceneBtn, barFill },
      removeListeners() {
        toggleBtn.removeEventListener('click', onToggle);
        sceneBtn.removeEventListener('click', onScene);
        returnBtn.removeEventListener('click', onReturn);
        targetWin.removeEventListener('resize', handleResize);
        targetWin.removeEventListener('pagehide', onUnload);
      },
    };

    state.miniSession = session;
    mountTasVideoIntoMini(session);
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
      s.ui.statusText.textContent = state.isAwake ? '[● ONLINE]' : '[○ STANDBY]';
      if (state.presetMinutes !== null) {
        s.ui.countdownEl.hidden = false;
        s.ui.countdownEl.textContent = formatDuration(state.remainingMs);
      } else {
        s.ui.countdownEl.hidden = true;
      }
      s.ui.toggleBtn.textContent = state.isAwake ? 'PAUSAR' : 'ACTIVAR';
      s.ui.sceneBtn.textContent = SCENE_LABELS[state.scene] || 'ESCENA';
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
    restoreTasVideoToStage();
    try {
      if (s.rafId && s.win && typeof s.win.cancelAnimationFrame === 'function') {
        s.win.cancelAnimationFrame(s.rafId);
      }
      s.removeListeners();
    } catch (_) {
      // Ignore cross-lifecycle errors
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
      showToast('PIP INTERACTIVO ABIERTO', 2000);
    } catch (_) {
      showToast('NO SE PUDO ABRIR DOCUMENT PIP');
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

      // Use #tasVideo directly in TAS mode (zero CORS taint & native video quality)
      const useTasVideo =
        state.scene === 'tas' &&
        !state.tasError &&
        dom.tasVideo &&
        dom.tasVideo.readyState >= 2 &&
        (typeof dom.tasVideo.requestPictureInPicture === 'function' ||
          (typeof dom.tasVideo.webkitSupportsPresentationMode === 'function' &&
            dom.tasVideo.webkitSupportsPresentationMode('picture-in-picture')));

      if (useTasVideo) {
        if (dom.tasVideo.paused) {
          await dom.tasVideo.play().catch(() => {});
        }
        if (typeof dom.tasVideo.requestPictureInPicture === 'function') {
          await dom.tasVideo.requestPictureInPicture();
        } else {
          dom.tasVideo.webkitSetPresentationMode('picture-in-picture');
        }
        return;
      }

      if (!initPipVideoStream()) {
        showToast('NAVEGADOR SIN SOPORTE STREAM PIP');
        return;
      }
      drawPipHud(performance.now());
      await syncVideoPlayback();

      if (hasStandardVideoPip) {
        await dom.pipVideo.requestPictureInPicture();
      } else if (hasWebkitVideoPip) {
        dom.pipVideo.webkitSetPresentationMode('picture-in-picture');
      } else {
        showToast('PIP DE VÍDEO NO DISPONIBLE');
      }
    } catch (_) {
      showToast('NO SE PUDO INICIAR PIP DE VÍDEO');
    } finally {
      state.isTogglingPip = false;
    }
  }

  async function closeVideoPip() {
    try {
      if (document.pictureInPictureElement && typeof document.exitPictureInPicture === 'function') {
        await document.exitPictureInPicture();
      } else if (
        hasWebkitVideoPip &&
        dom.pipVideo.webkitPresentationMode === 'picture-in-picture'
      ) {
        dom.pipVideo.webkitSetPresentationMode('inline');
      } else if (
        dom.tasVideo &&
        typeof dom.tasVideo.webkitSetPresentationMode === 'function' &&
        dom.tasVideo.webkitPresentationMode === 'picture-in-picture'
      ) {
        dom.tasVideo.webkitSetPresentationMode('inline');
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
        showToast('VENTANA EMERGENTE BLOQUEADA POR EL NAVEGADOR', 4200);
        return;
      }
      mountMiniWidget(popup, 'popup');
      syncUi();
      showToast('MINI VENTANA ABIERTA', 2000);
    } catch (_) {
      showToast('NO SE PUDO ABRIR LA MINI VENTANA');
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
    dom.body.setAttribute('data-scene', state.scene);
    dom.statusText.textContent = awake ? 'ALWAYSON // ONLINE' : 'ALWAYSON // STANDBY';

    const isTas = state.scene === 'tas';
    const isGbc = state.scene === 'gbc';
    if (dom.tasStage) dom.tasStage.hidden = !isTas;
    if (dom.tasCreditBadge) {
      dom.tasCreditBadge.hidden = !isTas;
      dom.tasCreditBadge.textContent = state.tasLocalUrl
        ? `VÍDEO LOCAL · ${state.tasLocalName}`
        : getActiveTasRun().credit;
    }
    if (dom.tasScrubber) dom.tasScrubber.hidden = !isTas || state.tasError;
    if (dom.tasRunBtn) {
      dom.tasRunBtn.hidden = !isTas;
      dom.tasRunBtn.textContent = getActiveTasRun().label;
    }
    if (dom.tasSpeedBtn) {
      dom.tasSpeedBtn.hidden = !isTas;
      dom.tasSpeedBtn.textContent = `${TAS_SPEEDS[state.tasSpeedIdx] || 1}×`;
    }
    if (dom.tasAudioBtn) {
      dom.tasAudioBtn.hidden = !isTas;
      dom.tasAudioBtn.textContent = state.tasMuted ? 'AUDIO: OFF' : 'AUDIO: ON';
      dom.tasAudioBtn.setAttribute('aria-pressed', state.tasMuted ? 'false' : 'true');
    }
    if (dom.tasLocalBtn) dom.tasLocalBtn.hidden = !isTas;

    if (dom.gbcBotBtn) {
      dom.gbcBotBtn.hidden = !isGbc;
      const on = gbcController ? gbcController.botEnabled : false;
      dom.gbcBotBtn.textContent = on ? 'BOT: ON' : 'BOT: OFF';
      dom.gbcBotBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (dom.gbcSpeedBtn) {
      dom.gbcSpeedBtn.hidden = !isGbc;
      dom.gbcSpeedBtn.textContent = gbcController ? gbcController.getSpeedLabel() : '1×';
    }
    if (dom.gbcLoadBtn) dom.gbcLoadBtn.hidden = !isGbc;
    if (dom.gbcAudioBtn) {
      dom.gbcAudioBtn.hidden = !isGbc;
      const muted = gbcController ? gbcController.muted : true;
      dom.gbcAudioBtn.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
      dom.gbcAudioBtn.setAttribute('aria-pressed', muted ? 'false' : 'true');
    }
    if (dom.gbcSaveBtn) dom.gbcSaveBtn.hidden = !isGbc;
    if (dom.gbcLoadStateBtn) dom.gbcLoadStateBtn.hidden = !isGbc;
    if (dom.gbcResetBtn) dom.gbcResetBtn.hidden = !isGbc;

    updateTasOverlay();
    updateTasScrubber();

    dom.powerBtn.setAttribute('aria-pressed', awake ? 'true' : 'false');
    dom.powerBtn.setAttribute(
      'aria-label',
      awake ? 'Pausar modo despierto' : 'Activar modo despierto'
    );
    dom.powerIcon.textContent = awake ? '❚❚' : '▶';
    dom.powerLabel.textContent = awake ? 'ACTIVO' : 'ACTIVAR';

    if (dom.countdownBadge) {
      if (state.presetMinutes !== null) {
        dom.countdownBadge.hidden = false;
        dom.countdownBadge.textContent = formatDuration(state.remainingMs);
      } else {
        dom.countdownBadge.hidden = true;
      }
    }

    const isPrimaryOpen = hasDocPip
      ? Boolean(state.miniSession && state.miniSession.kind === 'docPip')
      : hasVideoPip
        ? state.isVideoPip
        : Boolean(state.miniSession && state.miniSession.kind === 'popup');

    dom.pipPrimaryBtn.classList.toggle('is-open', isPrimaryOpen);
    dom.pipPrimaryLabel.textContent = isPrimaryOpen ? 'Cerrar PiP' : 'PiP';

    if (hasDocPip && hasVideoPip) {
      dom.pipVideoBtn.hidden = false;
      dom.pipVideoBtn.classList.toggle('is-open', state.isVideoPip);
      dom.pipVideoLabel.textContent = state.isVideoPip ? 'Cerrar vídeo' : 'PiP vídeo';
    } else {
      dom.pipVideoBtn.hidden = true;
    }

    if (dom.mapBtn) dom.mapBtn.hidden = state.scene !== 'island';
    if (state.isMapOpen) refreshMapModal();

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
      if (state.scene === 'tas') {
        updateTasScrubber();
      }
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

    // Reveal HUD on activity (video-player / screensaver behavior)
    window.addEventListener('pointermove', () => revealHud(), { passive: true });
    window.addEventListener('pointerdown', (e) => {
      revealHud();
      const target = e.target;
      const clickedControls =
        (dom.hudTopbar && dom.hudTopbar.contains(target)) ||
        (dom.hudDock && dom.hudDock.contains(target));
      if (!clickedControls && state.scene === 'ripples') {
        bgRenderer.addRipple(e.clientX, e.clientY);
      }
    }, { passive: true });
    window.addEventListener('touchstart', () => revealHud(), { passive: true });

    // Double-click empty background canvas toggles fullscreen like a video player
    window.addEventListener('dblclick', (e) => {
      const target = e.target;
      const clickedControls =
        (dom.hudTopbar && dom.hudTopbar.contains(target)) ||
        (dom.hudDock && dom.hudDock.contains(target));
      if (!clickedControls) {
        toggleFullscreen();
      }
    });

    // Keep HUD open while hovering topbar or dock
    [dom.hudTopbar, dom.hudDock].forEach((el) => {
      if (!el) return;
      el.addEventListener('pointerenter', () => {
        state.hudHovered = true;
        window.clearTimeout(state.hudHideTimer);
        dom.body.classList.remove('hud-hidden');
      });
      el.addEventListener('pointerleave', () => {
        state.hudHovered = false;
        scheduleHudHide();
      });
    });

    // Keyboard focus keeps HUD visible; mouse clicks don't pin it open
    document.addEventListener('focusin', () => {
      if (isKeyboardFocusInHud()) {
        window.clearTimeout(state.hudHideTimer);
        dom.body.classList.remove('hud-hidden');
      }
    });
    document.addEventListener('focusout', () => {
      window.setTimeout(() => scheduleHudHide(), 0);
    });

    dom.powerBtn.addEventListener('click', () => {
      setAwake(!state.isAwake);
    });

    dom.pipPrimaryBtn.addEventListener('click', togglePrimaryPip);
    dom.pipVideoBtn.addEventListener('click', toggleVideoPip);
    if (dom.mapBtn) dom.mapBtn.addEventListener('click', () => setMapOpen(!state.isMapOpen));
    if (dom.mapCloseBtn) dom.mapCloseBtn.addEventListener('click', () => setMapOpen(false));
    if (dom.mapModal) {
      dom.mapModal.addEventListener('click', (e) => {
        if (e.target === dom.mapModal) setMapOpen(false);
      });
    }
    dom.fullscreenBtn.addEventListener('click', toggleFullscreen);

    // TAS controls & scrubber
    if (dom.tasRunBtn) dom.tasRunBtn.addEventListener('click', toggleTasRun);
    if (dom.tasSpeedBtn) dom.tasSpeedBtn.addEventListener('click', cycleTasSpeed);
    if (dom.tasAudioBtn) dom.tasAudioBtn.addEventListener('click', toggleTasAudio);
    if (dom.tasLocalBtn) dom.tasLocalBtn.addEventListener('click', () => dom.videoFileInput && dom.videoFileInput.click());
    if (dom.tasFallbackLocalBtn) dom.tasFallbackLocalBtn.addEventListener('click', () => dom.videoFileInput && dom.videoFileInput.click());
    if (dom.tasFallbackGbcBtn) dom.tasFallbackGbcBtn.addEventListener('click', () => setScene('gbc', false));

    if (dom.tasScrubber) {
      dom.tasScrubber.addEventListener('click', (e) => {
        const dur = dom.tasVideo ? dom.tasVideo.duration : 0;
        if (!Number.isFinite(dur) || dur <= 0) return;
        const rect = dom.tasScrubber.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
        dom.tasVideo.currentTime = ratio * dur;
        updateTasScrubber();
      });
      dom.tasScrubber.addEventListener('keydown', (e) => {
        const dur = dom.tasVideo ? dom.tasVideo.duration : 0;
        if (!Number.isFinite(dur) || dur <= 0) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          dom.tasVideo.currentTime = Math.min(dur, dom.tasVideo.currentTime + 30);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          dom.tasVideo.currentTime = Math.max(0, dom.tasVideo.currentTime - 30);
        }
        updateTasScrubber();
      });
    }

    if (dom.tasVideo) {
      dom.tasVideo.addEventListener('loadstart', () => {
        if (state.scene === 'tas') {
          state.tasLoading = true;
          updateTasOverlay();
        }
      });
      dom.tasVideo.addEventListener('loadeddata', () => {
        state.tasLoading = false;
        state.tasError = false;
        updateTasOverlay();
        updateTasScrubber();
      });
      dom.tasVideo.addEventListener('canplay', () => {
        state.tasLoading = false;
        state.tasError = false;
        updateTasOverlay();
      });
      dom.tasVideo.addEventListener('waiting', () => {
        if (state.scene === 'tas') {
          state.tasLoading = true;
          updateTasOverlay();
        }
      });
      dom.tasVideo.addEventListener('playing', () => {
        state.tasLoading = false;
        state.tasError = false;
        updateTasOverlay();
      });
      dom.tasVideo.addEventListener('timeupdate', updateTasScrubber);
      dom.tasVideo.addEventListener('error', () => {
        if (state.scene !== 'tas') return;
        if (!state.tasLocalUrl && state.tasRunId === '100p' && !state.tasFallbackTried) {
          state.tasFallbackTried = true;
          state.tasRunId = 'anyp';
          state.tasLoadedSrc = '';
          syncTasPlayback();
          syncUi();
          showToast('100% NO DISPONIBLE · PROBANDO ANY% 27M', 2800);
          return;
        }
        state.tasLoading = false;
        state.tasError = true;
        syncUi();
      });
      dom.tasVideo.addEventListener('enterpictureinpicture', () => {
        state.isVideoPip = true;
        state.activeVideoPipEl = dom.tasVideo;
        updateEngineBadge();
        syncUi();
        showToast('PIP DE VÍDEO ACTIVO', 2000);
      });
      dom.tasVideo.addEventListener('leavepictureinpicture', () => {
        if (state.activeVideoPipEl === dom.tasVideo) {
          state.isVideoPip = false;
          state.activeVideoPipEl = null;
          syncUi();
        }
      });
      if (typeof dom.tasVideo.webkitSupportsPresentationMode === 'function') {
        dom.tasVideo.addEventListener('webkitpresentationmodechanged', () => {
          const entering = dom.tasVideo.webkitPresentationMode === 'picture-in-picture';
          state.isVideoPip = entering;
          state.activeVideoPipEl = entering ? dom.tasVideo : null;
          syncUi();
        });
      }
    }

    // GBC emulator controls
    if (dom.gbcBotBtn) {
      dom.gbcBotBtn.addEventListener('click', () => {
        if (!gbcController) return;
        const on = gbcController.toggleBot();
        showToast(on ? 'BOT AUTÓNOMO ACTIVADO' : 'BOT EN PAUSA · CONTROL MANUAL', 1900);
        syncUi();
      });
    }
    if (dom.gbcSpeedBtn) {
      dom.gbcSpeedBtn.addEventListener('click', () => {
        if (!gbcController) return;
        gbcController.cycleSpeed();
        showToast(`VELOCIDAD GBC: ${gbcController.getSpeedLabel()}`, 1400);
        syncUi();
      });
    }
    if (dom.gbcLoadBtn) {
      dom.gbcLoadBtn.addEventListener('click', () => dom.romFileInput && dom.romFileInput.click());
    }
    if (dom.gbcAudioBtn) {
      dom.gbcAudioBtn.addEventListener('click', () => {
        if (!gbcController) return;
        gbcController.toggleMute();
        syncUi();
      });
    }
    if (dom.gbcSaveBtn) {
      dom.gbcSaveBtn.addEventListener('click', async () => {
        if (!gbcController) return;
        const ok = await gbcController.saveState();
        showToast(ok ? 'PARTIDA GUARDADA' : 'NO HAY ROM ACTIVA', 1800);
      });
    }
    if (dom.gbcLoadStateBtn) {
      dom.gbcLoadStateBtn.addEventListener('click', async () => {
        if (!gbcController) return;
        const ok = await gbcController.loadState();
        showToast(ok ? 'PARTIDA CARGADA' : 'NO HAY GUARDADO PREVIO', 1800);
      });
    }
    if (dom.gbcResetBtn) {
      dom.gbcResetBtn.addEventListener('click', () => {
        if (!gbcController) return;
        const ok = gbcController.reset();
        showToast(ok ? 'CONSOLA REINICIADA' : 'NO HAY ROM ACTIVA', 1800);
      });
    }

    // Local file pickers
    if (dom.romFileInput) {
      dom.romFileInput.addEventListener('change', () => {
        const file = dom.romFileInput.files && dom.romFileInput.files[0];
        dom.romFileInput.value = '';
        if (file) handleRomFile(file);
      });
    }
    if (dom.videoFileInput) {
      dom.videoFileInput.addEventListener('change', () => {
        const file = dom.videoFileInput.files && dom.videoFileInput.files[0];
        dom.videoFileInput.value = '';
        if (file) loadLocalVideoFile(file);
      });
    }

    // Drag & drop anywhere (.gbc/.gb -> GBC Real, .mp4/.webm -> Gameplay)
    window.addEventListener('dragenter', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
      e.preventDefault();
      state.dragDepth += 1;
      if (dom.dropOverlay) dom.dropOverlay.hidden = false;
    });
    window.addEventListener('dragover', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
      e.preventDefault();
    });
    window.addEventListener('dragleave', (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
      state.dragDepth = Math.max(0, state.dragDepth - 1);
      if (state.dragDepth === 0 && dom.dropOverlay) dom.dropOverlay.hidden = true;
    });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      state.dragDepth = 0;
      if (dom.dropOverlay) dom.dropOverlay.hidden = true;
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!file) return;
      const name = String(file.name || '').toLowerCase();
      if (name.endsWith('.gbc') || name.endsWith('.gb')) {
        handleRomFile(file);
      } else if (name.endsWith('.mp4') || name.endsWith('.webm') || name.endsWith('.mkv') || file.type.startsWith('video/')) {
        loadLocalVideoFile(file);
      } else {
        showToast('USA UN ARCHIVO .GBC, .GB, .MP4 O .WEBM', 2600);
      }
    });

    dom.timerPresets.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-minutes]');
      if (!btn) return;
      selectTimerPreset(btn.dataset.minutes);
    });

    dom.sceneSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-scene]');
      if (!btn) return;
      setScene(btn.dataset.scene, false);
    });

    // Video PiP lifecycle & user play/pause clicks inside the PiP overlay
    dom.pipVideo.addEventListener('enterpictureinpicture', () => {
      state.isVideoPip = true;
      updateEngineBadge();
      syncUi();
      showToast('PIP DE VÍDEO ACTIVO', 2000);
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

      // Real GBC emulator keyboard routing (don't flash HUD during play)
      if (state.scene === 'gbc' && gbcController) {
        if (gbcController.handleKey(key, true)) {
          e.preventDefault();
          return;
        }
      }

      // Optional live manual controls for Isla DX scene (don't flash HUD on each step)
      if (state.scene === 'island' && bgRenderer.island) {
        const dirMap = {
          arrowup: 'up',
          arrowdown: 'down',
          arrowleft: 'left',
          arrowright: 'right',
          w: 'up',
          s: 'down',
          a: 'left',
          d: 'right',
        };
        if (dirMap[key]) {
          e.preventDefault();
          const entered = bgRenderer.island.handleInput('key', dirMap[key], true);
          if (entered) {
            showToast('CONTROL MANUAL · FLECHAS/WASD + Z', 2200);
          }
          return;
        }
        if (key === 'shift') {
          const entered = bgRenderer.island.handleInput('hop');
          if (entered) {
            showToast('CONTROL MANUAL · FLECHAS/WASD + Z + SHIFT', 2200);
          }
          return;
        }
        if (key === 'z' || key === 'x' || (key === 'enter' && !(target instanceof HTMLElement && target.closest('button, a')))) {
          e.preventDefault();
          const entered = bgRenderer.island.handleInput('slash');
          if (entered) {
            showToast('CONTROL MANUAL · FLECHAS/WASD + Z + SHIFT', 2200);
          }
          return;
        }
      }

      revealHud();

      if (e.code === 'Space') {
        const isInteractive =
          target instanceof HTMLElement && Boolean(target.closest('button, a'));
        if (isInteractive) return;
        e.preventDefault();
        setAwake(!state.isAwake);
        return;
      }

      if (key === 'm') {
        e.preventDefault();
        setMapOpen(!state.isMapOpen);
      } else if (key === 'p') {
        e.preventDefault();
        togglePrimaryPip();
      } else if (key === '1') {
        e.preventDefault();
        setScene('tas', false);
      } else if (key === '2') {
        e.preventDefault();
        setScene('gbc', false);
      } else if (key === '3') {
        e.preventDefault();
        setScene('island', false);
      } else if (key === '4') {
        e.preventDefault();
        setScene('rain', false);
      } else if (key === '5') {
        e.preventDefault();
        setScene('ripples', false);
      } else if (key === '6') {
        e.preventDefault();
        setScene('window', false);
      } else if (key === '7') {
        e.preventDefault();
        setScene('nightsky', false);
      } else if (key === 't') {
        e.preventDefault();
        cycleScene();
      } else if (key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (key === 'escape') {
        if (state.isMapOpen) setMapOpen(false);
        else revealHud();
      }
    });

    document.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      if (state.scene === 'gbc' && gbcController) {
        if (gbcController.handleKey(key, false)) {
          return;
        }
      }
      if (state.scene !== 'island' || !bgRenderer.island) return;
      const dirMap = {
        arrowup: 'up',
        arrowdown: 'down',
        arrowleft: 'left',
        arrowright: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
      };
      if (dirMap[key]) {
        bgRenderer.island.handleInput('key', dirMap[key], false);
      }
    });

    window.addEventListener('blur', () => {
      if (bgRenderer.island) {
        bgRenderer.island.handleInput('clear');
      }
      if (gbcController) {
        gbcController.clearInput();
      }
    });

    window.addEventListener('beforeunload', () => {
      window.clearTimeout(state.hudHideTimer);
      stopBackgroundTicker();
      closeMiniSession();
      if (gbcController) {
        gbcController.saveSram();
      }
      if (state.tasLocalUrl) {
        URL.revokeObjectURL(state.tasLocalUrl);
      }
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

    buildMapGrid();
    setScene(state.scene, true);
    bindEvents();
    syncUi();

    drawPipHud(performance.now());
    startBackgroundTicker();
    window.requestAnimationFrame(mainLoop);

    // Attempt automatic keep-awake activation on load (silent fallback if blocked)
    setAwake(true, { silent: true });
    if (islandInit.initialMapOpen) {
      setMapOpen(true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
