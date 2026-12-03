import { gsap } from 'gsap';
import { animate } from 'motion';
import { prefersReducedMotion } from '../config/site.config.js';

/**
 * Handles Hero & section typewriters, 3D Crystal Card tilt (via gsap.quickTo),
 * magnetic crystal buttons (via gsap.quickTo), spotlight reflections,
 * stat count-ups, and clipboard copy toast.
 */
export class InteractionsController {
  constructor() {
    this.copyBtn = document.getElementById('copyEmailBtn');
    this.toast = document.getElementById('copyToast');
    this._listeners = [];
    this._observers = [];
    this._timers = [];
    this._toastTimer = null;
  }

  init() {
    this.#initCopyEmail();
    if (!prefersReducedMotion()) {
      this.#initHeroTypewriter();
      this.#initSectionTypewriters();
      this.#initStatCountUps();
      this.#initCrystalCards();
      this.#initMagneticButtons();
    }
  }

  #initCopyEmail() {
    if (!this.copyBtn) return;
    const onCopy = async () => {
      const email = this.copyBtn.dataset.copy;
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        this.#showToast(`Copied: ${email}`);
      } catch {
        this.#showToast(`Email: ${email}`);
      }
    };
    this.copyBtn.addEventListener('click', onCopy);
    this._listeners.push([this.copyBtn, 'click', onCopy]);
  }

  #initHeroTypewriter() {
    const el = document.getElementById('heroTypewriter');
    if (!el) return;
    const raw = el.dataset.typewriterCycle || '';
    const phrases = raw.split('|').map((s) => s.trim()).filter(Boolean);
    if (phrases.length <= 1) return;

    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let deleting = true;

    const tick = () => {
      const current = phrases[phraseIdx];
      if (deleting) {
        charIdx -= 1;
        el.textContent = current.slice(0, Math.max(0, charIdx));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          this._timers.push(setTimeout(tick, 280));
        } else {
          this._timers.push(setTimeout(tick, 34));
        }
      } else {
        charIdx += 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx >= current.length) {
          deleting = true;
          this._timers.push(setTimeout(tick, 1800));
        } else {
          this._timers.push(setTimeout(tick, 58));
        }
      }
    };

    this._timers.push(setTimeout(tick, 1800));
  }

  #initSectionTypewriters() {
    const targets = document.querySelectorAll('[data-typewriter]');
    if (!targets.length) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          const fullText = el.dataset.typewriter || el.textContent.trim();
          let idx = 0;
          el.textContent = '';

          const step = () => {
            idx += 1;
            el.textContent = fullText.slice(0, idx);
            if (idx < fullText.length) {
              this._timers.push(setTimeout(step, 24));
            }
          };
          step();
          obs.unobserve(el);
        }
      },
      { threshold: 0.4 }
    );

    targets.forEach((t) => obs.observe(t));
    this._observers.push(obs);
  }

  #initCrystalCards() {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const cards = document.querySelectorAll('.crystal-card');

    cards.forEach((card) => {
      // Spotlight works cleanly everywhere; 3D tilt only on desktop fine pointers
      const canTilt =
        !isCoarse &&
        !card.classList.contains('hero__crystal-card') &&
        !card.classList.contains('chapter-header');

      const rotX = canTilt
        ? gsap.quickTo(card, 'rotationX', { duration: 0.55, ease: 'power3.out' })
        : null;
      const rotY = canTilt
        ? gsap.quickTo(card, 'rotationY', { duration: 0.55, ease: 'power3.out' })
        : null;

      if (canTilt) {
        gsap.set(card, { transformPerspective: 1200 });
      }

      const onMove = (e) => {
        const rect = card.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
        card.style.setProperty('--mx', `${(relX * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(relY * 100).toFixed(1)}%`);

        if (rotX && rotY) {
          rotX((0.5 - relY) * 4.5);
          rotY((relX - 0.5) * 4.5);
        }
      };

      const onLeave = () => {
        if (rotX && rotY) {
          rotX(0);
          rotY(0);
        }
      };

      card.addEventListener('pointermove', onMove, { passive: true });
      card.addEventListener('pointerleave', onLeave);
      this._listeners.push([card, 'pointermove', onMove]);
      this._listeners.push([card, 'pointerleave', onLeave]);
    });
  }

  #initMagneticButtons() {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const targets = document.querySelectorAll('.magnetic-btn, .cert-filter-btn');

    targets.forEach((btn) => {
      const label = btn.querySelector('.btn-label');

      if (!isCoarse) {
        const moveX = gsap.quickTo(btn, 'x', { duration: 0.45, ease: 'power3.out' });
        const moveY = gsap.quickTo(btn, 'y', { duration: 0.45, ease: 'power3.out' });
        const labelX = label ? gsap.quickTo(label, 'x', { duration: 0.45, ease: 'power3.out' }) : null;
        const labelY = label ? gsap.quickTo(label, 'y', { duration: 0.45, ease: 'power3.out' }) : null;

        const onMove = (e) => {
          const rect = btn.getBoundingClientRect();
          const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
          const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
          btn.style.setProperty('--bx', `${(rx * 100).toFixed(1)}%`);
          btn.style.setProperty('--by', `${(ry * 100).toFixed(1)}%`);

          const dx = (rx - 0.5) * 10;
          const dy = (ry - 0.5) * 8;
          moveX(dx);
          moveY(dy);
          labelX?.(dx * 0.45);
          labelY?.(dy * 0.45);
        };

        const onLeave = () => {
          moveX(0);
          moveY(0);
          labelX?.(0);
          labelY?.(0);
        };

        btn.addEventListener('pointermove', onMove, { passive: true });
        btn.addEventListener('pointerleave', onLeave);
        this._listeners.push([btn, 'pointermove', onMove]);
        this._listeners.push([btn, 'pointerleave', onLeave]);
      }

      const onDown = () => animate(btn, { scale: 0.97 }, { duration: 0.1 });
      const onUp = () => animate(btn, { scale: 1 }, { duration: 0.18 });
      btn.addEventListener('pointerdown', onDown);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointerleave', onUp);
      this._listeners.push([btn, 'pointerdown', onDown]);
      this._listeners.push([btn, 'pointerup', onUp]);
      this._listeners.push([btn, 'pointerleave', onUp]);
    });
  }

  #initStatCountUps() {
    const counters = document.querySelectorAll('[data-countup]');
    if (!counters.length) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          const raw = el.dataset.countup || '0';
          const target = parseInt(raw, 10);
          if (Number.isNaN(target)) continue;

          const start = performance.now();
          const duration = 700;
          const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            const val = Math.round(eased * target);
            el.textContent = val < 10 ? `0${val}` : String(val);
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = raw;
          };
          requestAnimationFrame(step);
          obs.unobserve(el);
        }
      },
      { threshold: 0.5 }
    );

    counters.forEach((c) => obs.observe(c));
    this._observers.push(obs);
  }

  #showToast(message) {
    if (!this.toast) return;
    this.toast.textContent = message;
    this.toast.classList.add('is-visible');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toast?.classList.remove('is-visible');
    }, 2600);
  }

  destroy() {
    clearTimeout(this._toastTimer);
    this._timers.forEach((t) => clearTimeout(t));
    this._timers = [];
    this._observers.forEach((o) => o.disconnect());
    this._observers = [];
    this._listeners.forEach(([el, evt, fn]) => el.removeEventListener(evt, fn));
    this._listeners = [];
  }
}
