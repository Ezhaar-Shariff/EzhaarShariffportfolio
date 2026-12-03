import { QualityManager } from './core/QualityManager.js';
import { AnimationManager } from './core/AnimationManager.js';
import { SmoothScrollController } from './scroll/lenis.js';
import { NavigationController } from './components/navigation.js';
import { CertificationGridFilter } from './components/certFilter.js';
import { InteractionsController } from './components/interactions.js';
import { GlslPageTransition } from './components/pageTransition.js';
import { runInitLoader } from './animations/loader.js';

class PortfolioApplication {
  constructor() {
    this.qualityManager = new QualityManager();
    this.smoothScroll = new SmoothScrollController();
    this.animationManager = new AnimationManager();
    this.navigation = new NavigationController(this.smoothScroll);
    this.certFilter = new CertificationGridFilter();
    this.interactions = new InteractionsController();
    this.pageTransition = new GlslPageTransition();
    this.webgl = null;
  }

  async init() {
    // 1. Initialize core interactive DOM features immediately
    this.navigation.init();
    this.certFilter.init();
    this.interactions.init();
    this.#bindQualityToggle();

    // 2. Initialize smooth scrolling, GLSL transitions & GSAP orchestration
    this.smoothScroll.init();
    this.animationManager.init();
    this.pageTransition.init();

    // 3. Dismiss non-blocking Chapter 00 loader quickly
    await runInitLoader();

    // 4. Lazy-load Three.js granular sand portrait & computational background off critical path
    this.#scheduleWebGLInit();
  }

  #bindQualityToggle() {
    const btn = document.getElementById('qualityToggle');
    if (!btn) return;

    const updateLabel = () => {
      const modeText = this.qualityManager.mode === 'auto' ? 'Auto' : this.qualityManager.config.label;
      btn.textContent = `Mesh: ${modeText}`;
    };
    updateLabel();

    this.qualityManager.onChange(updateLabel);
    btn.addEventListener('click', () => this.qualityManager.cycleMode());
  }

  #scheduleWebGLInit() {
    const startWebGL = async () => {
      const stage = document.getElementById('webglStage');
      if (!stage) return;

      const { ParticleExperience } = await import('./three/Experience.js');
      this.webgl = new ParticleExperience({
        container: stage,
        qualityManager: this.qualityManager,
        smoothScroll: this.smoothScroll
      });

      const ok = await this.webgl.init();
      if (ok) {
        this.animationManager.onChapterChange((chapterIdx) => {
          this.webgl?.setChapter(chapterIdx);
        });
      }
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => startWebGL(), { timeout: 900 });
    } else {
      setTimeout(startWebGL, 120);
    }
  }

  destroy() {
    this.webgl?.destroy();
    this.pageTransition.destroy();
    this.animationManager.destroy();
    this.smoothScroll.destroy();
    this.navigation.destroy();
    this.certFilter.destroy();
    this.interactions.destroy();
  }
}

const app = new PortfolioApplication();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => app.init());
} else {
  app.init();
}

window.addEventListener('pagehide', () => app.destroy(), { once: true });
