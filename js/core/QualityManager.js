import { GRAPHICS_PRESETS } from '../config/graphics.config.js';
import { prefersReducedMotion } from '../config/site.config.js';

/**
 * Manages adaptive WebGL rendering quality using hardware hints,
 * reduced-motion preferences, and rolling frame-time hysteresis.
 */
export class QualityManager {
  constructor() {
    this.mode = 'auto';
    this.level = this.#detectInitialLevel();
    this.listeners = new Set();
    this._slowFrames = 0;
    this._fastFrames = 0;
    this._lastToggleAt = 0;
  }

  #detectInitialLevel() {
    if (prefersReducedMotion()) return 'low';

    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 4;

    if (cores <= 2 || memory <= 2) {
      return 'low';
    }
    // HIGH graphics enabled by default for supported devices
    if (window.innerWidth < 640 && cores < 4) {
      return 'balanced';
    }
    return 'high';
  }

  get config() {
    return GRAPHICS_PRESETS[this.level] || GRAPHICS_PRESETS.balanced;
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  #emit() {
    const payload = { mode: this.mode, level: this.level, config: this.config };
    this.listeners.forEach((cb) => cb(payload));
  }

  setManualLevel(level) {
    if (!GRAPHICS_PRESETS[level]) return;
    this.mode = 'manual';
    this.level = level;
    this.#emit();
  }

  cycleMode() {
    const order = ['auto', 'high', 'balanced', 'low'];
    const current = this.mode === 'auto' ? 'auto' : this.level;
    const next = order[(order.indexOf(current) + 1) % order.length];
    if (next === 'auto') {
      this.mode = 'auto';
      this.level = this.#detectInitialLevel();
      this.#emit();
    } else {
      this.setManualLevel(next);
    }
  }

  /**
   * Samples delta frame time (ms) and downscales if frame budget drops below ~35 FPS.
   */
  recordFrameDelta(deltaMs) {
    if (this.mode !== 'auto') return;
    const now = performance.now();
    if (now - this._lastToggleAt < 3500) return;

    if (deltaMs > 29) {
      this._slowFrames += 1;
      this._fastFrames = 0;
      if (this._slowFrames >= 24) {
        this._slowFrames = 0;
        if (this.level === 'high') {
          this.level = 'balanced';
          this._lastToggleAt = now;
          this.#emit();
        } else if (this.level === 'balanced') {
          this.level = 'low';
          this._lastToggleAt = now;
          this.#emit();
        }
      }
    } else if (deltaMs < 18) {
      this._fastFrames += 1;
      this._slowFrames = 0;
      if (this._fastFrames >= 120 && this.level === 'balanced' && window.innerWidth >= 1024) {
        this._fastFrames = 0;
        this.level = 'high';
        this._lastToggleAt = now;
        this.#emit();
      }
    }
  }
}
