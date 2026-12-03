import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { MOTION_CONFIG } from '../config/motion.config.js';

/**
 * Hero entrance timeline using GSAP + SplitText.
 * Preserves full accessibility (text stays in HTML; aria-label protects screen readers).
 */
export function createHeroTimeline() {
  const hero = document.getElementById('identity');
  if (!hero) return { cleanup: () => {} };

  const headline = hero.querySelector('[data-split="hero"]');
  const metaRow = hero.querySelector('.hero__meta-row');
  const rails = hero.querySelectorAll('.hero__rail-left, .hero__rail-right');
  const statement = hero.querySelector('.hero__statement');
  const ctas = hero.querySelector('.hero__ctas');

  let splitInstance = null;
  const ctx = gsap.context(() => {
    const tl = gsap.timeline({
      defaults: { ease: MOTION_CONFIG.ease.editorial }
    });

    tl.addLabel('heroStart');

    if (metaRow) {
      tl.from(metaRow, { opacity: 0, y: -12, duration: MOTION_CONFIG.durations.fast }, 'heroStart');
    }

    if (headline) {
      splitInstance = new SplitText(headline, {
        type: 'words',
        wordsClass: 'split-word'
      });
      tl.from(
        splitInstance.words,
        {
          opacity: 0,
          y: 28,
          duration: MOTION_CONFIG.durations.heroReveal,
          stagger: MOTION_CONFIG.stagger.lines
        },
        'heroStart+=0.08'
      );
    }

    if (rails.length) {
      tl.from(rails, { opacity: 0, y: 16, duration: MOTION_CONFIG.durations.base, stagger: 0.08 }, 'heroStart+=0.15');
    }

    if (statement) {
      tl.from(statement, { opacity: 0, y: 18, duration: MOTION_CONFIG.durations.base }, 'heroStart+=0.25');
    }

    if (ctas) {
      tl.from(ctas, { opacity: 0, y: 14, duration: MOTION_CONFIG.durations.fast }, 'heroStart+=0.34');
    }
  }, hero);

  return {
    cleanup: () => {
      ctx.revert();
      if (splitInstance) {
        splitInstance.revert();
        splitInstance = null;
      }
    }
  };
}
