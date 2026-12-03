import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { prefersReducedMotion } from '../config/site.config.js';
import { createHeroTimeline } from '../animations/hero.js';
import { createChaptersModule } from '../animations/chapters.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * Central GSAP & ScrollTrigger orchestration system.
 * Uses gsap.matchMedia() so desktop and mobile motion adapt cleanly without leaks.
 */
export class AnimationManager {
  constructor() {
    this.mm = null;
    this.modules = [];
    this.chapterListeners = new Set();
    this._fontRefreshBound = false;
  }

  onChapterChange(cb) {
    this.chapterListeners.add(cb);
    return () => this.chapterListeners.delete(cb);
  }

  #notifyChapter(index) {
    this.chapterListeners.forEach((cb) => cb(index));
  }

  init() {
    if (prefersReducedMotion()) {
      return;
    }

    this.mm = gsap.matchMedia();

    this.mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heroMod = createHeroTimeline();
      const chaptersMod = createChaptersModule((idx) => this.#notifyChapter(idx));
      this.modules.push(heroMod, chaptersMod);

      return () => {
        heroMod.cleanup();
        chaptersMod.cleanup();
        this.modules = [];
      };
    });

    if (!this._fontRefreshBound && document.fonts?.ready) {
      this._fontRefreshBound = true;
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }
  }

  refresh() {
    ScrollTrigger.refresh();
  }

  destroy() {
    this.modules.forEach((m) => m.cleanup?.());
    this.modules = [];
    this.mm?.revert();
    this.mm = null;
    this.chapterListeners.clear();
  }
}
