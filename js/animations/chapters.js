import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { MOTION_CONFIG } from '../config/motion.config.js';

/**
 * ScrollTrigger-driven chapter typography and editorial reveal timelines.
 */
export function createChaptersModule(onChapterChange = null) {
  const splits = [];

  const ctx = gsap.context(() => {
    // 1. Chapter titles masked word reveal
    const titles = document.querySelectorAll('[data-split="chapter"]');
    titles.forEach((title) => {
      const split = new SplitText(title, { type: 'words' });
      splits.push(split);

      gsap.from(split.words, {
        opacity: 0.85,
        y: 16,
        duration: MOTION_CONFIG.durations.fast,
        stagger: 0.03,
        ease: MOTION_CONFIG.ease.editorial,
        scrollTrigger: {
          trigger: title,
          start: 'top 90%',
          once: true
        }
      });
    });

    // 2. Editorial content blocks (keep text visible at >= 0.85 opacity so contrast & accessibility never degrade)
    const reveals = document.querySelectorAll('[data-reveal]');
    reveals.forEach((el) => {
      gsap.from(el, {
        opacity: 0.85,
        y: 20,
        duration: MOTION_CONFIG.durations.base,
        ease: MOTION_CONFIG.ease.editorial,
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          once: true
        }
      });
    });

    // 3. Synchronized chapter progress hooks for Three.js particle morphing
    const chapters = document.querySelectorAll('section[data-chapter]');
    chapters.forEach((section) => {
      const chapterIndex = Number(section.dataset.chapter || 0);
      ScrollTrigger.create({
        trigger: section,
        start: 'top 62%',
        end: 'bottom 38%',
        onEnter: () => onChapterChange?.(chapterIndex),
        onEnterBack: () => onChapterChange?.(chapterIndex)
      });
    });
  });

  return {
    cleanup: () => {
      ctx.revert();
      splits.forEach((s) => s.revert());
      splits.length = 0;
    }
  };
}
