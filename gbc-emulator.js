(function (global) {
  'use strict';

  const DEFAULT_ROM_FILENAME =
    "Legend_of_Zelda,_The_-_Link's_Awakening_DX_(USA,_Europe)_(Rev_1)_(SGB_Enhanced)_(GB_Compatible).gbc";
  const DEFAULT_ROM_URL = 'roms/' + encodeURI(DEFAULT_ROM_FILENAME);

  const FB_W = 160;
  const FB_H = 144;
  const GB_FPS = 59.7275005696058;
  const FRAME_DT = 1 / GB_FPS;
  const MAX_STEPS_PER_TICK = 4;
  const GBC_SPEEDS = [1, 2, 4, 8, 16, 'max'];
  const SRAM_SAVE_INTERVAL_MS = 5000;
  const AUDIO_RING_MAX_FRAMES = 4096;
  const AUDIO_BUFFER_FRAMES = 2048;

  const DB_NAME = 'AlwaysOnRomsDB';
  const DB_VERSION = 1;
  const STORE_ROMS = 'roms';
  const STORE_STATES = 'states';
  const DEFAULT_ROM_DB_KEY = 'default';
  const SRAM_PREFIX = 'alwayson.gbc.sram.';

  // Libretro constants
  const RETRO_MEMORY_SAVE_RAM = 0;
  const RETRO_PIXEL_FORMAT_0RGB1555 = 0;
  const RETRO_PIXEL_FORMAT_XRGB8888 = 1;
  const RETRO_PIXEL_FORMAT_RGB565 = 2;
  const RETRO_DEVICE_ID_JOYPAD_MASK = 256;
  const RETRO_HW_FRAME_BUFFER_VALID = 0xffffffff;
  const RETRO_ENVIRONMENT_EXPERIMENTAL = 0x10000;

  const ENV = {
    GET_OVERSCAN: 2,
    GET_CAN_DUPE: 3,
    SET_MESSAGE: 6,
    GET_SYSTEM_DIRECTORY: 9,
    SET_PIXEL_FORMAT: 10,
    GET_VARIABLE: 15,
    SET_VARIABLES: 16,
    GET_VARIABLE_UPDATE: 17,
    GET_LOG_INTERFACE: 27,
    GET_CONTENT_DIRECTORY: 30,
    GET_SAVE_DIRECTORY: 31,
    SET_MEMORY_MAPS: 36,
    GET_LANGUAGE: 39,
    GET_INPUT_BITMASKS: 51,
    GET_CORE_OPTIONS_VERSION: 52,
    SET_CORE_OPTIONS: 53,
    SET_CORE_OPTIONS_INTL: 54,
    SET_CORE_OPTIONS_V2: 67,
    SET_CORE_OPTIONS_V2_INTL: 68,
  };

  const BUTTON_BITS = {
    b: 0,
    select: 2,
    start: 3,
    up: 4,
    down: 5,
    left: 6,
    right: 7,
    a: 8,
  };

  const KEY_TO_BUTTON = {
    arrowup: 'up',
    w: 'up',
    arrowdown: 'down',
    s: 'down',
    arrowleft: 'left',
    a: 'left',
    arrowright: 'right',
    d: 'right',
    z: 'a',
    j: 'a',
    x: 'b',
    k: 'b',
    enter: 'start',
    shift: 'select',
  };

  // ---------------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------------
  function decodeBase64ToBytes(b64) {
    if (typeof global.atob === 'function') {
      const bin = global.atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        out[i] = bin.charCodeAt(i);
      }
      return out;
    }
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(b64, 'base64'));
    }
    throw new Error('Base64 decoder unavailable');
  }

  function bytesToBase64(bytes) {
    if (typeof global.btoa === 'function') {
      let bin = '';
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      return global.btoa(bin);
    }
    return '';
  }

  function encodeUtf8CString(str) {
    const encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;
    if (encoder) {
      const raw = encoder.encode(str);
      const out = new Uint8Array(raw.length + 1);
      out.set(raw, 0);
      return out;
    }
    const out = new Uint8Array(str.length + 1);
    for (let i = 0; i < str.length; i += 1) {
      out[i] = str.charCodeAt(i) & 0x7f;
    }
    return out;
  }

  function computeRomKey(bytes, filename) {
    let hash = 2166136261 >>> 0;
    const end = Math.min(bytes.length, 0x160);
    for (let i = 0x134; i < end; i += 1) {
      hash ^= bytes[i];
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    hash ^= bytes.length >>> 0;
    hash = Math.imul(hash, 16777619) >>> 0;
    const safeName = String(filename || 'game.gbc').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 28);
    return `${safeName}_${hash.toString(16)}`;
  }

  // ---------------------------------------------------------------------------
  // IndexedDB persistence for ROM bytes and Save States
  // ---------------------------------------------------------------------------
  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof global.indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = global.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_ROMS)) {
          db.createObjectStore(STORE_ROMS);
        }
        if (!db.objectStoreNames.contains(STORE_STATES)) {
          db.createObjectStore(STORE_STATES);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
  }

  async function idbGet(storeName, key) {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error('IndexedDB get failed'));
      });
    } finally {
      db.close();
    }
  }

  async function idbPut(storeName, key, value) {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const req = tx.objectStore(storeName).put(value, key);
        req.onsuccess = () => resolve(true);
        req.onerror = () => reject(req.error || new Error('IndexedDB put failed'));
      });
    } finally {
      db.close();
    }
  }

  // ---------------------------------------------------------------------------
  // Bounded Stereo Int16 Ring Buffer for Web Audio resampling
  // ---------------------------------------------------------------------------
  class StereoRingBuffer {
    constructor(maxFrames) {
      this.maxFrames = maxFrames;
      this.left = new Int16Array(maxFrames);
      this.right = new Int16Array(maxFrames);
      this.readPos = 0;
      this.writePos = 0;
      this.available = 0;
      this.phase = 0;
      this.lastL = 0;
      this.lastR = 0;
    }

    clear() {
      this.readPos = 0;
      this.writePos = 0;
      this.available = 0;
      this.phase = 0;
      this.lastL = 0;
      this.lastR = 0;
    }

    pushInterleaved(samples, frameCount) {
      if (frameCount <= 0) return;
      if (frameCount >= this.maxFrames) {
        const start = frameCount - this.maxFrames;
        for (let i = 0; i < this.maxFrames; i += 1) {
          this.left[i] = samples[(start + i) * 2];
          this.right[i] = samples[(start + i) * 2 + 1];
        }
        this.readPos = 0;
        this.writePos = 0;
        this.available = this.maxFrames;
        return;
      }
      const overflow = this.available + frameCount - this.maxFrames;
      if (overflow > 0) {
        this.readPos = (this.readPos + overflow) % this.maxFrames;
        this.available -= overflow;
      }
      for (let i = 0; i < frameCount; i += 1) {
        this.left[this.writePos] = samples[i * 2];
        this.right[this.writePos] = samples[i * 2 + 1];
        this.writePos = (this.writePos + 1) % this.maxFrames;
      }
      this.available += frameCount;
    }

    pushFrame(l, r) {
      if (this.available >= this.maxFrames) {
        this.readPos = (this.readPos + 1) % this.maxFrames;
        this.available -= 1;
      }
      this.left[this.writePos] = l;
      this.right[this.writePos] = r;
      this.writePos = (this.writePos + 1) % this.maxFrames;
      this.available += 1;
    }

    fillResampled(outL, outR, srcRate, dstRate) {
      const len = outL.length;
      const ratio = srcRate / dstRate;
      const scale = 1 / 32768;

      if (this.available < 2) {
        for (let i = 0; i < len; i += 1) {
          this.lastL *= 0.96;
          this.lastR *= 0.96;
          outL[i] = this.lastL;
          outR[i] = this.lastR;
        }
        return;
      }

      for (let i = 0; i < len; i += 1) {
        if (this.available < 2) {
          this.lastL *= 0.96;
          this.lastR *= 0.96;
          outL[i] = this.lastL;
          outR[i] = this.lastR;
          continue;
        }
        const i0 = this.readPos;
        const i1 = (this.readPos + 1) % this.maxFrames;
        const frac = this.phase;
        const sL = (this.left[i0] + (this.left[i1] - this.left[i0]) * frac) * scale;
        const sR = (this.right[i0] + (this.right[i1] - this.right[i0]) * frac) * scale;
        this.lastL = sL;
        this.lastR = sR;
        outL[i] = sL;
        outR[i] = sR;

        this.phase += ratio;
        const advance = Math.floor(this.phase);
        if (advance > 0) {
          this.phase -= advance;
          const step = Math.min(advance, this.available - 1);
          this.readPos = (this.readPos + step) % this.maxFrames;
          this.available -= step;
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Libretro Gambatte WASM Runner
  // ---------------------------------------------------------------------------
  class GambatteRunner {
    constructor() {
      this.mod = null;
      this.initialized = false;
      this.loaded = false;
      this.romDataPtr = 0;
      this.romPathPtr = 0;
      this.romBytes = null;
      this.memMaps = { wram0Ptr: 0, wram1Ptr: 0, hramPtr: 0 };
      this.romKey = null;
      this.romName = '';
      this.pixelFormat = RETRO_PIXEL_FORMAT_0RGB1555;
      this.coreSampleRate = 32768;
      this.joypadMask = 0;
      this.frameCount = 0;
      this.fbWidth = FB_W;
      this.fbHeight = FB_H;
      this.lastRgba = new Uint8ClampedArray(FB_W * FB_H * 4);
      this.hasFrame = false;

      this.coreVars = new Map([
        ['gambatte_gb_bootloader', { value: 'disabled', options: ['disabled', 'enabled'] }],
        ['gambatte_gb_hwmode', { value: 'Auto', options: ['Auto', 'GB', 'GBC', 'GBA'] }],
        ['gambatte_gb_colorization', { value: 'auto', options: ['auto', 'disabled', 'internal', 'GBC'] }],
      ]);
      this.stringCache = new Map();
      this.logCbPtr = 0;
      this.audioEnabled = false;
      this.skipVideo = false;
      this.skipAudio = false;
      this.audioRing = new StereoRingBuffer(AUDIO_RING_MAX_FRAMES);

      this.offCanvas = null;
      this.offCtx = null;
      this.imageData = null;

      if (typeof global.document !== 'undefined' && typeof global.document.createElement === 'function') {
        this.offCanvas = global.document.createElement('canvas');
        this.offCanvas.width = FB_W;
        this.offCanvas.height = FB_H;
        this.offCtx = this.offCanvas.getContext('2d');
        this.imageData = this.offCtx.createImageData(FB_W, FB_H);
        this.lastRgba = this.imageData.data;
      }
    }

    _allocCachedString(str) {
      if (this.stringCache.has(str)) {
        return this.stringCache.get(str);
      }
      const bytes = encodeUtf8CString(str);
      const ptr = this.mod._malloc(bytes.length);
      this.mod.HEAPU8.set(bytes, ptr);
      this.stringCache.set(str, ptr);
      return ptr;
    }

    _handleEnv(rawCmd, dataPtr) {
      const mod = this.mod;
      const cmd = rawCmd & ~RETRO_ENVIRONMENT_EXPERIMENTAL;

      switch (cmd) {
        case ENV.GET_OVERSCAN:
          mod.setValue(dataPtr, 0, 'i8');
          return 1;
        case ENV.GET_CAN_DUPE:
          mod.setValue(dataPtr, 1, 'i8');
          return 1;
        case ENV.SET_MESSAGE:
          return 1;
        case ENV.GET_SYSTEM_DIRECTORY:
        case ENV.GET_CONTENT_DIRECTORY:
        case ENV.GET_SAVE_DIRECTORY:
          mod.setValue(dataPtr, this._allocCachedString('/'), 'i32');
          return 1;
        case ENV.SET_PIXEL_FORMAT: {
          const fmt = mod.getValue(dataPtr, 'i32');
          if (
            fmt === RETRO_PIXEL_FORMAT_0RGB1555 ||
            fmt === RETRO_PIXEL_FORMAT_XRGB8888 ||
            fmt === RETRO_PIXEL_FORMAT_RGB565
          ) {
            this.pixelFormat = fmt;
            return 1;
          }
          return 0;
        }
        case ENV.SET_VARIABLES: {
          let ptr = dataPtr;
          while (true) {
            const keyPtr = mod.getValue(ptr, 'i32');
            const descPtr = mod.getValue(ptr + 4, 'i32');
            if (keyPtr === 0) break;
            const key = mod.UTF8ToString(keyPtr);
            const desc = descPtr ? mod.UTF8ToString(descPtr) : '';
            const semi = desc.indexOf('; ');
            if (semi >= 0) {
              const options = desc.slice(semi + 2).split('|');
              const existing = this.coreVars.get(key);
              if (existing && options.includes(existing.value)) {
                this.coreVars.set(key, { value: existing.value, options });
              } else if (!existing) {
                this.coreVars.set(key, { value: options[0], options });
              }
            }
            ptr += 8;
          }
          return 1;
        }
        case ENV.GET_VARIABLE: {
          const keyPtr = mod.getValue(dataPtr, 'i32');
          if (keyPtr === 0) return 0;
          const key = mod.UTF8ToString(keyPtr);
          const entry = this.coreVars.get(key);
          if (!entry) {
            mod.setValue(dataPtr + 4, 0, 'i32');
            return 0;
          }
          mod.setValue(dataPtr + 4, this._allocCachedString(entry.value), 'i32');
          return 1;
        }
        case ENV.GET_VARIABLE_UPDATE:
          mod.setValue(dataPtr, 0, 'i8');
          return 1;
        case ENV.GET_LOG_INTERFACE:
          if (!this.logCbPtr) {
            this.logCbPtr = mod.addFunction(() => {}, 'viii');
          }
          mod.setValue(dataPtr, this.logCbPtr, 'i32');
          return 1;
        case ENV.SET_MEMORY_MAPS: {
          const descsPtr = mod.getValue(dataPtr, 'i32');
          const count = mod.getValue(dataPtr + 4, 'i32');
          for (let i = 0; i < count; i += 1) {
            const p = descsPtr + i * 40;
            const ptr = mod.getValue(p + 8, 'i32') >>> 0;
            const off = mod.getValue(p + 12, 'i32') >>> 0;
            const start = mod.getValue(p + 16, 'i32') >>> 0;
            if (start === 0xc000) this.memMaps.wram0Ptr = ptr + off;
            else if (start === 0xd000) this.memMaps.wram1Ptr = ptr + off;
            else if (start === 0xff80) this.memMaps.hramPtr = ptr + off;
          }
          return 1;
        }
        case ENV.GET_LANGUAGE:
          mod.setValue(dataPtr, 0, 'i32');
          return 1;
        case ENV.GET_INPUT_BITMASKS:
          return 1;
        case ENV.GET_CORE_OPTIONS_VERSION:
          mod.setValue(dataPtr, 0, 'i32');
          return 1;
        case ENV.SET_CORE_OPTIONS:
        case ENV.SET_CORE_OPTIONS_INTL:
        case ENV.SET_CORE_OPTIONS_V2:
        case ENV.SET_CORE_OPTIONS_V2_INTL:
          return 1;
        default:
          return 0;
      }
    }

    _handleVideo(dataPtr, w, h, pitch) {
      if (this.skipVideo) return;
      if (dataPtr === 0 || (dataPtr >>> 0) === RETRO_HW_FRAME_BUFFER_VALID) return;
      if (w <= 0 || h <= 0) return;

      const src = this.mod.HEAPU8;
      if (w !== this.fbWidth || h !== this.fbHeight) {
        this.fbWidth = w;
        this.fbHeight = h;
        if (this.offCanvas && this.offCtx) {
          this.offCanvas.width = w;
          this.offCanvas.height = h;
          this.imageData = this.offCtx.createImageData(w, h);
          this.lastRgba = this.imageData.data;
        } else {
          this.lastRgba = new Uint8ClampedArray(w * h * 4);
        }
      }

      const dst = this.lastRgba;
      const fmt = this.pixelFormat;

      if (fmt === RETRO_PIXEL_FORMAT_RGB565) {
        for (let y = 0; y < h; y += 1) {
          const srcRow = dataPtr + y * pitch;
          const dstRow = y * w * 4;
          for (let x = 0; x < w; x += 1) {
            const s = srcRow + x * 2;
            const pix = src[s] | (src[s + 1] << 8);
            const r = (pix >> 11) & 0x1f;
            const g = (pix >> 5) & 0x3f;
            const b = pix & 0x1f;
            const d = dstRow + x * 4;
            dst[d] = (r << 3) | (r >> 2);
            dst[d + 1] = (g << 2) | (g >> 4);
            dst[d + 2] = (b << 3) | (b >> 2);
            dst[d + 3] = 255;
          }
        }
      } else if (fmt === RETRO_PIXEL_FORMAT_XRGB8888) {
        for (let y = 0; y < h; y += 1) {
          const srcRow = dataPtr + y * pitch;
          const dstRow = y * w * 4;
          for (let x = 0; x < w; x += 1) {
            const s = srcRow + x * 4;
            const d = dstRow + x * 4;
            dst[d] = src[s + 2];
            dst[d + 1] = src[s + 1];
            dst[d + 2] = src[s];
            dst[d + 3] = 255;
          }
        }
      } else {
        for (let y = 0; y < h; y += 1) {
          const srcRow = dataPtr + y * pitch;
          const dstRow = y * w * 4;
          for (let x = 0; x < w; x += 1) {
            const s = srcRow + x * 2;
            const pix = src[s] | (src[s + 1] << 8);
            const r = (pix >> 10) & 0x1f;
            const g = (pix >> 5) & 0x1f;
            const b = pix & 0x1f;
            const d = dstRow + x * 4;
            dst[d] = (r << 3) | (r >> 2);
            dst[d + 1] = (g << 3) | (g >> 2);
            dst[d + 2] = (b << 3) | (b >> 2);
            dst[d + 3] = 255;
          }
        }
      }

      if (this.offCtx && this.imageData) {
        this.offCtx.putImageData(this.imageData, 0, 0);
      }
      this.hasFrame = true;
    }

    async init() {
      if (this.initialized) return;
      if (typeof global.create_gambatte !== 'function') {
        throw new Error('Gambatte JS glue not loaded');
      }
      if (!global.GAMBATTE_WASM_B64) {
        throw new Error('Gambatte WASM payload not loaded');
      }

      const wasmBinary = decodeBase64ToBytes(global.GAMBATTE_WASM_B64);
      this.mod = await global.create_gambatte({
        wasmBinary,
        locateFile: (p) => p,
      });
      const mod = this.mod;

      mod._retro_set_environment(
        mod.addFunction((cmd, dataPtr) => this._handleEnv(cmd, dataPtr), 'iii')
      );
      mod._retro_set_video_refresh(
        mod.addFunction((dataPtr, w, h, pitch) => this._handleVideo(dataPtr, w, h, pitch), 'viiii')
      );
      mod._retro_set_audio_sample_batch(
        mod.addFunction((dataPtr, frames) => {
          if (this.audioEnabled && !this.skipAudio && dataPtr !== 0 && frames > 0) {
            const view = new Int16Array(mod.HEAPU8.buffer, dataPtr, frames * 2);
            this.audioRing.pushInterleaved(view, frames);
          }
          return frames;
        }, 'iii')
      );
      mod._retro_set_audio_sample(
        mod.addFunction((left, right) => {
          if (this.audioEnabled && !this.skipAudio) {
            this.audioRing.pushFrame(left, right);
          }
        }, 'vii')
      );
      mod._retro_set_input_poll(mod.addFunction(() => {}, 'v'));
      mod._retro_set_input_state(
        mod.addFunction((port, _device, _idx, id) => {
          if (port !== 0) return 0;
          if (id === RETRO_DEVICE_ID_JOYPAD_MASK) return this.joypadMask;
          return this.joypadMask & (1 << id) ? 1 : 0;
        }, 'iiiii')
      );

      mod._retro_init();
      this.initialized = true;
    }

    _unloadCurrent() {
      if (!this.mod) return;
      if (this.loaded) {
        this.mod._retro_unload_game();
        this.loaded = false;
      }
      if (this.romDataPtr) {
        this.mod._free(this.romDataPtr);
        this.romDataPtr = 0;
      }
      if (this.romPathPtr) {
        this.mod._free(this.romPathPtr);
        this.romPathPtr = 0;
      }
      this.audioRing.clear();
      this.hasFrame = false;
    }

    async loadRom(romBytes, filename) {
      await this.init();
      const mod = this.mod;
      const bytes = romBytes instanceof Uint8Array ? romBytes : new Uint8Array(romBytes);
      if (!bytes.length) {
        throw new Error('Empty ROM file');
      }

      this._unloadCurrent();

      const romDataPtr = mod._malloc(bytes.length);
      mod.HEAPU8.set(bytes, romDataPtr);

      const pathBytes = encodeUtf8CString(filename || 'game.gbc');
      const romPathPtr = mod._malloc(pathBytes.length);
      mod.HEAPU8.set(pathBytes, romPathPtr);

      const infoPtr = mod._malloc(16);
      mod.setValue(infoPtr + 0, romPathPtr, 'i32');
      mod.setValue(infoPtr + 4, romDataPtr, 'i32');
      mod.setValue(infoPtr + 8, bytes.length, 'i32');
      mod.setValue(infoPtr + 12, 0, 'i32');

      let ok = 0;
      try {
        ok = mod._retro_load_game(infoPtr);
      } finally {
        mod._free(infoPtr);
      }

      if (!ok) {
        mod._free(romDataPtr);
        mod._free(romPathPtr);
        throw new Error('Gambatte rejected the ROM file');
      }

      this.romDataPtr = romDataPtr;
      this.romPathPtr = romPathPtr;
      this.romBytes = bytes.slice();
      this.romName = filename || 'game.gbc';
      this.romKey = computeRomKey(bytes, this.romName);
      this.loaded = true;
      this.frameCount = 0;

      // Read native sample rate from retro_system_av_info (double at offset 32)
      const avPtr = mod._malloc(48);
      try {
        mod._retro_get_system_av_info(avPtr);
        const dv = new DataView(mod.HEAPU8.buffer, avPtr + 32, 8);
        const sr = dv.getFloat64(0, true);
        this.coreSampleRate = Number.isFinite(sr) && sr >= 16000 && sr <= 96000 ? sr : 32768;
      } catch (_) {
        this.coreSampleRate = 32768;
      } finally {
        mod._free(avPtr);
      }

      this.restoreSram();

      // Warm up a few frames so the first image renders immediately
      for (let i = 0; i < 4; i += 1) {
        this.runFrame();
      }
      return true;
    }

    readByte(addr) {
      if (!this.loaded || !this.mod) return 0;
      const heap = this.mod.HEAPU8;
      if (addr >= 0xc000 && addr <= 0xcfff && this.memMaps.wram0Ptr) {
        return heap[this.memMaps.wram0Ptr + (addr - 0xc000)];
      }
      if (addr >= 0xd000 && addr <= 0xdfff && this.memMaps.wram1Ptr) {
        return heap[this.memMaps.wram1Ptr + (addr - 0xd000)];
      }
      if (addr >= 0xff80 && addr <= 0xffff && this.memMaps.hramPtr) {
        return heap[this.memMaps.hramPtr + (addr - 0xff80)];
      }
      return 0;
    }

    runFrame() {
      if (!this.loaded) return;
      this.mod._retro_run();
      this.frameCount += 1;
    }

    reset() {
      if (!this.loaded) return;
      this.mod._retro_reset();
      this.audioRing.clear();
      this.runFrame();
    }

    setButton(name, pressed) {
      const bit = BUTTON_BITS[name];
      if (bit === undefined) return;
      if (pressed) {
        this.joypadMask |= 1 << bit;
      } else {
        this.joypadMask &= ~(1 << bit);
      }
    }

    clearButtons() {
      this.joypadMask = 0;
    }

    getSramBytes() {
      if (!this.loaded) return null;
      const size = this.mod._retro_get_memory_size(RETRO_MEMORY_SAVE_RAM);
      if (!size || size <= 0) return null;
      const ptr = this.mod._retro_get_memory_data(RETRO_MEMORY_SAVE_RAM);
      if (!ptr) return null;
      return new Uint8Array(this.mod.HEAPU8.subarray(ptr, ptr + size));
    }

    saveSram() {
      if (!this.loaded || !this.romKey) return false;
      try {
        if (typeof global.localStorage === 'undefined') return false;
        const sram = this.getSramBytes();
        if (!sram || !sram.length) return false;
        global.localStorage.setItem(SRAM_PREFIX + this.romKey, bytesToBase64(sram));
        return true;
      } catch (_) {
        return false;
      }
    }

    restoreSram() {
      if (!this.loaded || !this.romKey) return false;
      try {
        if (typeof global.localStorage === 'undefined') return false;
        const raw = global.localStorage.getItem(SRAM_PREFIX + this.romKey);
        if (!raw) return false;
        const saved = decodeBase64ToBytes(raw);
        const size = this.mod._retro_get_memory_size(RETRO_MEMORY_SAVE_RAM);
        const ptr = this.mod._retro_get_memory_data(RETRO_MEMORY_SAVE_RAM);
        if (!size || !ptr || saved.length !== size) return false;
        this.mod.HEAPU8.set(saved, ptr);
        return true;
      } catch (_) {
        return false;
      }
    }

    serializeState() {
      if (!this.loaded) return null;
      const size = this.mod._retro_serialize_size();
      if (!size || size <= 0) return null;
      const ptr = this.mod._malloc(size);
      try {
        const ok = this.mod._retro_serialize(ptr, size);
        if (!ok) return null;
        return new Uint8Array(this.mod.HEAPU8.subarray(ptr, ptr + size));
      } finally {
        this.mod._free(ptr);
      }
    }

    unserializeState(stateBytes) {
      if (!this.loaded || !stateBytes) return false;
      const expected = this.mod._retro_serialize_size();
      if (!expected || stateBytes.length !== expected) return false;
      const ptr = this.mod._malloc(expected);
      try {
        this.mod.HEAPU8.set(stateBytes, ptr);
        const ok = Boolean(this.mod._retro_unserialize(ptr, expected));
        if (ok) this.audioRing.clear();
        return ok;
      } finally {
        this.mod._free(ptr);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // High-level Controller (Auto-discovery, Audio, Save States, Canvas Renderer)
  // ---------------------------------------------------------------------------
  class GbcController {
    constructor() {
      this.runner = new GambatteRunner();
      this.status = 'idle'; // 'idle' | 'loading' | 'running' | 'needs-rom' | 'error'
      this.errorMessage = '';
      this.bootPromise = null;
      this.accumulator = 0;
      this.fastForward = false;
      this.speedMult = 1;
      this.bot = null;
      this.botEnabled = true;
      this.onBotStateChange = null;
      this.lastSramSaveMs = 0;
      this.memoryStates = new Map();

      // Web Audio state (muted by default)
      this.muted = true;
      this.audioCtx = null;
      this.scriptNode = null;
    }

    ensureBoot() {
      if (this.status === 'running') return Promise.resolve(true);
      if (this.bootPromise) return this.bootPromise;
      this.bootPromise = this._autoDiscoverAndBoot().finally(() => {
        this.bootPromise = null;
      });
      return this.bootPromise;
    }

    _attachBot() {
      if (
        this.runner.romBytes &&
        global.AlwaysOnBot &&
        typeof global.AlwaysOnBot.createBot === 'function'
      ) {
        this.bot = global.AlwaysOnBot.createBot(this.runner.romBytes);
      } else {
        this.bot = null;
      }
      if (typeof this.onBotStateChange === 'function') {
        this.onBotStateChange(this.getBotStatus());
      }
    }

    setBotEnabled(enabled) {
      const next = Boolean(enabled);
      if (this.botEnabled === next) return this.botEnabled;
      this.botEnabled = next;
      if (!this.botEnabled) {
        this.runner.clearButtons();
      }
      if (typeof this.onBotStateChange === 'function') {
        this.onBotStateChange(this.getBotStatus());
      }
      return this.botEnabled;
    }

    toggleBot() {
      return this.setBotEnabled(!this.botEnabled);
    }

    cycleSpeed() {
      const idx = GBC_SPEEDS.indexOf(this.speedMult);
      this.speedMult = GBC_SPEEDS[(idx + 1) % GBC_SPEEDS.length];
      this.fastForward = this.speedMult !== 1;
      this.accumulator = 0;
      return this.speedMult;
    }

    setSpeed(val) {
      const normalized = String(val || '').toLowerCase() === 'max' ? 'max' : Number(val);
      if (GBC_SPEEDS.includes(normalized)) {
        this.speedMult = normalized;
        this.fastForward = this.speedMult !== 1;
        this.accumulator = 0;
      }
      return this.speedMult;
    }

    getSpeedLabel() {
      return this.speedMult === 'max' ? 'MAX' : `${this.speedMult}×`;
    }

    getBotStatus() {
      if (!this.bot) {
        return { enabled: this.botEnabled, stageId: '', stageLabel: 'LISTO', milestonesDone: 0 };
      }
      const st = this.bot.getStatus();
      return {
        enabled: this.botEnabled,
        stageId: st.stageId,
        stageLabel: st.stageLabel,
        milestonesDone: st.milestonesDone,
      };
    }

    async _autoDiscoverAndBoot() {
      this.status = 'loading';
      this.errorMessage = '';

      // 1. Try local relative ROM path (works on http://localhost & ./start.sh)
      try {
        const res = await fetch(DEFAULT_ROM_URL);
        if (res.ok) {
          const buf = await res.arrayBuffer();
          if (buf.byteLength >= 32768) {
            await this.runner.loadRom(new Uint8Array(buf), DEFAULT_ROM_FILENAME);
            this.status = 'running';
            this._attachBot();
            return true;
          }
        }
      } catch (_) {
        // Expected under file:// or when ROM is not placed in roms/
      }

      // 2. Fallback to IndexedDB previously loaded ROM
      try {
        const stored = await idbGet(STORE_ROMS, DEFAULT_ROM_DB_KEY);
        if (stored && stored.bytes) {
          const bytes =
            stored.bytes instanceof Uint8Array ? stored.bytes : new Uint8Array(stored.bytes);
          await this.runner.loadRom(bytes, stored.name || DEFAULT_ROM_FILENAME);
          this.status = 'running';
          this._attachBot();
          return true;
        }
      } catch (_) {
        // Ignore IndexedDB unavailability
      }

      this.status = 'needs-rom';
      return false;
    }

    async loadRomFromBytes(bytes, filename, persist) {
      this.status = 'loading';
      this.errorMessage = '';
      try {
        const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        await this.runner.loadRom(data, filename || 'game.gbc');
        this.status = 'running';
        this.accumulator = 0;
        this._attachBot();
        if (persist !== false) {
          idbPut(STORE_ROMS, DEFAULT_ROM_DB_KEY, {
            name: filename || 'game.gbc',
            bytes: data.slice(),
            savedAt: Date.now(),
          }).catch(() => {});
        }
        return true;
      } catch (err) {
        this.status = 'error';
        this.errorMessage = err && err.message ? err.message : 'ERROR AL CARGAR ROM';
        return false;
      }
    }

    async loadRomFromFile(file) {
      if (!file) return false;
      try {
        const buf = await file.arrayBuffer();
        return await this.loadRomFromBytes(new Uint8Array(buf), file.name || 'game.gbc', true);
      } catch (_) {
        this.status = 'error';
        this.errorMessage = 'NO SE PUDO LEER EL ARCHIVO .GBC';
        return false;
      }
    }

    step(dtSec, isPaused) {
      if (this.status !== 'running' || isPaused) return;
      const startMs =
        typeof performance !== 'undefined' && typeof performance.now === 'function'
          ? performance.now()
          : 0;

      if (this.speedMult === 'max') {
        const maxTurboSteps = 48;
        const budgetMs = 12.5;
        try {
          for (let i = 0; i < maxTurboSteps; i += 1) {
            const overBudget = startMs > 0 && performance.now() - startMs >= budgetMs;
            const isLast = i === maxTurboSteps - 1 || overBudget;
            this.runner.skipVideo = !isLast;
            this.runner.skipAudio = !isLast;
            if (this.botEnabled && this.bot) {
              this.bot.tick(this.runner);
            }
            this.runner.runFrame();
            if (isLast) break;
          }
        } finally {
          this.runner.skipVideo = false;
          this.runner.skipAudio = false;
          this.accumulator = 0;
        }
      } else {
        const clamped = Math.min(Math.max(dtSec, 0), 0.1);
        const mult = Number(this.speedMult) || 1;
        const maxSteps = Math.max(MAX_STEPS_PER_TICK, mult * 2);
        this.accumulator += clamped * mult;
        const targetSteps = Math.min(maxSteps, Math.floor(this.accumulator / FRAME_DT));
        const budgetMs = mult > 4 ? 13.5 : 16;

        try {
          for (let i = 0; i < targetSteps; i += 1) {
            const overBudget = startMs > 0 && i > 0 && performance.now() - startMs >= budgetMs;
            const isLast = i === targetSteps - 1 || overBudget;
            this.runner.skipVideo = !isLast && mult >= 4;
            this.runner.skipAudio = !isLast && mult >= 8;
            if (this.botEnabled && this.bot) {
              this.bot.tick(this.runner);
            }
            this.runner.runFrame();
            this.accumulator -= FRAME_DT;
            if (isLast) break;
          }
        } finally {
          this.runner.skipVideo = false;
          this.runner.skipAudio = false;
        }
        if (this.accumulator > FRAME_DT * 2) {
          this.accumulator = FRAME_DT;
        }
      }

      const now = Date.now();
      if (now - this.lastSramSaveMs >= SRAM_SAVE_INTERVAL_MS) {
        this.lastSramSaveMs = now;
        this.runner.saveSram();
      }
    }

    handleKey(key, pressed) {
      const btn = KEY_TO_BUTTON[String(key || '').toLowerCase()];
      if (!btn) return false;
      if (pressed && this.botEnabled) {
        this.botEnabled = false;
        this.runner.clearButtons();
        if (typeof this.onBotStateChange === 'function') {
          this.onBotStateChange({ ...this.getBotStatus(), manualTakeover: true });
        }
      }
      this.runner.setButton(btn, pressed);
      return true;
    }

    clearInput() {
      this.runner.clearButtons();
    }

    reset() {
      if (this.status !== 'running') return false;
      this.runner.reset();
      if (this.bot) {
        this.bot.reset();
      }
      return true;
    }

    saveSram() {
      return this.runner.saveSram();
    }

    async saveState() {
      if (this.status !== 'running' || !this.runner.romKey) return false;
      const bytes = this.runner.serializeState();
      if (!bytes) return false;
      this.memoryStates.set(this.runner.romKey, bytes);
      try {
        await idbPut(STORE_STATES, this.runner.romKey, bytes);
      } catch (_) {
        // Memory fallback already stored
      }
      return true;
    }

    async loadState() {
      if (this.status !== 'running' || !this.runner.romKey) return false;
      let bytes = null;
      try {
        bytes = await idbGet(STORE_STATES, this.runner.romKey);
      } catch (_) {
        // Use memory fallback
      }
      if (!bytes) {
        bytes = this.memoryStates.get(this.runner.romKey) || null;
      }
      if (!bytes) return false;
      const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      return this.runner.unserializeState(data);
    }

    _ensureAudio() {
      if (this.audioCtx) return true;
      const AudioCtor = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtor) return false;
      try {
        const ctx = new AudioCtor();
        const node = ctx.createScriptProcessor(AUDIO_BUFFER_FRAMES, 0, 2);
        node.onaudioprocess = (ev) => {
          const outL = ev.outputBuffer.getChannelData(0);
          const outR = ev.outputBuffer.getChannelData(1);
          if (this.muted || this.status !== 'running') {
            outL.fill(0);
            outR.fill(0);
            return;
          }
          this.runner.audioRing.fillResampled(
            outL,
            outR,
            this.runner.coreSampleRate,
            ctx.sampleRate
          );
        };
        node.connect(ctx.destination);
        this.audioCtx = ctx;
        this.scriptNode = node;
        return true;
      } catch (_) {
        return false;
      }
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      this.runner.audioEnabled = !this.muted;
      if (!this.muted) {
        this._ensureAudio();
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume().catch(() => {});
        }
      } else {
        this.runner.audioRing.clear();
      }
      return this.muted;
    }

    toggleMute() {
      return this.setMuted(!this.muted);
    }

    toggleFastForward() {
      this.fastForward = !this.fastForward;
      return this.fastForward;
    }

    renderTo(ctx, w, h, compact) {
      // Dark retro-cyberpunk ambient backdrop
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.08, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, '#0a1426');
      bg.addColorStop(0.55, '#050912');
      bg.addColorStop(1, '#020409');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Compute pixel-aligned 10:9 viewport centered cleanly
      const aspect = FB_W / FB_H;
      const padV = compact ? h * 0.08 : h * 0.14;
      const padH = compact ? w * 0.06 : w * 0.08;
      let targetH = Math.max(72, h - padV * 2);
      let targetW = targetH * aspect;
      if (targetW > w - padH * 2) {
        targetW = Math.max(80, w - padH * 2);
        targetH = targetW / aspect;
      }

      if (!compact && targetW >= FB_W * 2) {
        const intScale = Math.floor(Math.min(targetW / FB_W, targetH / FB_H));
        if (intScale >= 2) {
          targetW = FB_W * intScale;
          targetH = FB_H * intScale;
        }
      }

      const x = Math.round((w - targetW) * 0.5);
      const y = Math.round((h - targetH) * 0.5);
      const dw = Math.round(targetW);
      const dh = Math.round(targetH);

      // Outer GBC bezel glow
      ctx.save();
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fillRect(x - 10, y - 10, dw + 20, dh + 20);
      ctx.fillStyle = '#0a0f1a';
      ctx.fillRect(x - 5, y - 5, dw + 10, dh + 10);
      ctx.strokeStyle = this.status === 'running' ? 'rgba(57, 255, 182, 0.52)' : 'rgba(0, 240, 255, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 5, y - 5, dw + 10, dh + 10);

      // Screen surface
      ctx.fillStyle = '#020408';
      ctx.fillRect(x, y, dw, dh);

      if (this.status === 'running' && this.runner.hasFrame && this.runner.offCanvas) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.runner.offCanvas, x, y, dw, dh);
      } else {
        const mono = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const cx = x + dw * 0.5;
        const cy = y + dh * 0.5;

        if (this.status === 'loading' || this.status === 'idle') {
          ctx.fillStyle = '#00f0ff';
          ctx.font = `700 ${compact ? 11 : 15}px ${mono}`;
          ctx.fillText('INICIANDO GAMBATTE GBC...', cx, cy - 10);
          ctx.fillStyle = 'rgba(182, 212, 232, 0.72)';
          ctx.font = `500 ${compact ? 9 : 11}px ${mono}`;
          ctx.fillText('CARGANDO CARTUCHO .GBC', cx, cy + 14);
        } else if (this.status === 'needs-rom') {
          ctx.fillStyle = '#ffae42';
          ctx.font = `700 ${compact ? 11 : 15}px ${mono}`;
          ctx.fillText('CARGAR CARTUCHO .GBC', cx, cy - 18);
          ctx.fillStyle = '#e6f4ff';
          ctx.font = `500 ${compact ? 9 : 12}px ${mono}`;
          ctx.fillText('ARRASTRA TU ARCHIVO AQUÍ', cx, cy + 8);
          if (!compact) {
            ctx.fillStyle = 'rgba(182, 212, 232, 0.68)';
            ctx.font = `500 11px ${mono}`;
            ctx.fillText('O USA EL BOTÓN "CARGAR .GBC" ARRIBA', cx, cy + 32);
          }
        } else {
          ctx.fillStyle = '#ff2e93';
          ctx.font = `700 ${compact ? 10 : 14}px ${mono}`;
          ctx.fillText('ERROR EN EMULADOR GBC', cx, cy - 12);
          ctx.fillStyle = 'rgba(230, 244, 255, 0.78)';
          ctx.font = `500 ${compact ? 8 : 11}px ${mono}`;
          ctx.fillText(this.errorMessage || 'ARCHIVO INVÁLIDO', cx, cy + 14);
        }
      }

      if (!compact && this.status === 'running') {
        const mono = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        ctx.font = `600 9.5px ${mono}`;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillStyle = this.botEnabled && this.bot ? 'rgba(0, 240, 255, 0.85)' : 'rgba(57, 255, 182, 0.72)';
        const leftText =
          this.botEnabled && this.bot
            ? `BOT · ${this.bot.getStatus().stageLabel}`.slice(0, 28)
            : this.speedMult !== 1
              ? `GBC REAL · ${this.getSpeedLabel()}`
              : 'GBC REAL';
        ctx.fillText(leftText, x, y + dh + 10);
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(182, 212, 232, 0.66)';
        const rightText =
          this.botEnabled && this.bot
            ? `${this.getSpeedLabel()} · TECLA=MANUAL`
            : 'WASD/↑↓←→ · Z=A · X=B · ENTER';
        ctx.fillText(rightText, x + dw, y + dh + 10);
      }

      ctx.restore();
    }
  }

  function createController() {
    return new GbcController();
  }

  global.AlwaysOnGBC = {
    DEFAULT_ROM_FILENAME,
    DEFAULT_ROM_URL,
    FB_W,
    FB_H,
    KEY_TO_BUTTON,
    GambatteRunner,
    GbcController,
    createController,
  };
})(typeof window !== 'undefined' ? window : globalThis);
