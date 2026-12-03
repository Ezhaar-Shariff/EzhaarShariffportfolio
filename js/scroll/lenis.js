import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MOTION_CONFIG } from '../config/motion.config.js';
import { prefersReducedMotion } from '../config/site.config.js';

/**
 * Creates a single shared Lenis instance driven by GSAP's ticker
 * so ScrollTrigger and smooth scrolling share one animation loop.
 */
export class SmoothScrollController {
  constructor() {
    this.lenis = null;
    this._tickerCb = null;
    this._anchorListeners = [];
  }

  init() {
    if (prefersReducedMotion()) {
      this.#bindAnchorFallback();
      return null;
    }

    this.lenis = new Lenis({
      lerp: MOTION_CONFIG.lenis.lerp,
      smoothWheel: true,
      wheelMultiplier: MOTION_CONFIG.lenis.wheelMultiplier,
      touchMultiplier: MOTION_CONFIG.lenis.touchMultiplier,
      syncTouch: false,
      autoRaf: false
    });

    this.smoothedVelocity = 0;
    this._velocityListeners = new Set();

    this.lenis.on('scroll', (e) => {
      ScrollTrigger.update();
      const clamped = Math.max(-1, Math.min(1, (e.velocity || 0) / 35));
      this.smoothedVelocity += (clamped - this.smoothedVelocity) * 0.22;
      this._velocityListeners.forEach((cb) => cb(this.smoothedVelocity, e.direction));
    });

    this._tickerCb = (time) => {
      if (this.lenis) {
        this.lenis.raf(time * 1000);
      }
    };
    gsap.ticker.add(this._tickerCb);
    gsap.ticker.lagSmoothing(0);

    this.#bindAnchorLinks();
    return this.lenis;
  }

  #bindAnchorLinks() {
    const anchors = document.querySelectorAll('a[href^="#"]');
    anchors.forEach((anchor) => {
      // Mobile drawer handles its own close + unlock + scroll sequence
      if (anchor.closest('#mobileDrawer')) return;

      const handler = (event) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        this.scrollToElement(target);
      };
      anchor.addEventListener('click', handler);
      this._anchorListeners.push([anchor, handler]);
    });
  }

  scrollToElement(target) {
    if (!target) return;
    document.body.style.overflow = '';
    if (this.lenis) {
      this.lenis.start();
      this.lenis.scrollTo(target, { offset: -84 });
    } else {
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }
  }

  #bindAnchorFallback() {
    const anchors = document.querySelectorAll('a[href^="#"]');
    anchors.forEach((anchor) => {
      if (anchor.closest('#mobileDrawer')) return;

      const handler = (event) => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView();
      };
      anchor.addEventListener('click', handler);
      this._anchorListeners.push([anchor, handler]);
    });
  }

  onVelocity(cb) {
    this._velocityListeners?.add(cb);
    return () => this._velocityListeners?.delete(cb);
  }

  stop() {
    if (this.lenis) this.lenis.stop();
  }

  start() {
    if (this.lenis) this.lenis.start();
  }

  destroy() {
    if (this._tickerCb) {
      gsap.ticker.remove(this._tickerCb);
      this._tickerCb = null;
    }
    this._anchorListeners.forEach(([el, fn]) => el.removeEventListener('click', fn));
    this._anchorListeners = [];
    if (this.lenis) {
      this.lenis.destroy();
      this.lenis = null;
    }
  }
}
