import { animate as animeAnimate } from 'animejs';
import { SITE_CONFIG, prefersReducedMotion } from '../config/site.config.js';

/**
 * Chapter 00 non-blocking initialization loader.
 * Dismisses as soon as critical assets/fonts settle or on user click,
 * and skips automatically for reduced-motion or repeat session visits.
 */
export function runInitLoader() {
  const loader = document.getElementById('initLoader');
  if (!loader) return Promise.resolve();

  const alreadySeen = sessionStorage.getItem(SITE_CONFIG.loaderSessionKey) === '1';
  if (alreadySeen || prefersReducedMotion()) {
    loader.classList.add('is-dismissed');
    loader.setAttribute('aria-hidden', 'true');
    return Promise.resolve();
  }

  const statusEl = document.getElementById('loaderStatus');
  const skipBtn = document.getElementById('loaderSkip');
  let dismissed = false;

  // Subtle Anime.js telemetry fade on loader title
  const titleEl = loader.querySelector('.init-loader__title');
  if (titleEl) {
    animeAnimate(titleEl, {
      opacity: [0.4, 1],
      letterSpacing: ['0.14em', '-0.02em'],
      duration: 500,
      ease: 'outCubic'
    });
  }

  return new Promise((resolve) => {
    const dismiss = () => {
      if (dismissed) return;
      dismissed = true;
      sessionStorage.setItem(SITE_CONFIG.loaderSessionKey, '1');
      loader.classList.add('is-dismissed');
      loader.setAttribute('aria-hidden', 'true');
      resolve();
    };

    skipBtn?.addEventListener('click', dismiss, { once: true });

    const fontsReady = document.fonts?.ready || Promise.resolve();
    const minVisible = new Promise((r) => setTimeout(r, 380));
    const maxTimeout = new Promise((r) => setTimeout(r, 700));

    Promise.race([Promise.all([fontsReady, minVisible]), maxTimeout]).then(() => {
      if (statusEl) statusEl.textContent = 'ENVIRONMENT READY';
      setTimeout(dismiss, 140);
    });
  });
}
