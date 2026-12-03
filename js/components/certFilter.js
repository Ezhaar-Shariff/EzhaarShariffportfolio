import { animate } from 'motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../config/site.config.js';

/**
 * Shared filter controller for Certifications Grid & Skills Crystal Grid.
 */
export class CertificationGridFilter {
  constructor() {
    this.groups = [
      {
        btnAttr: 'data-cert-filter',
        itemAttr: 'data-cert-category',
        buttons: Array.from(document.querySelectorAll('[data-cert-filter]')),
        items: Array.from(document.querySelectorAll('[data-cert-category]'))
      },
      {
        btnAttr: 'data-skill-filter',
        itemAttr: 'data-skill-category',
        buttons: Array.from(document.querySelectorAll('[data-skill-filter]')),
        items: Array.from(document.querySelectorAll('[data-skill-category]'))
      }
    ];
    this._listeners = [];
  }

  init() {
    this.groups.forEach((group) => {
      if (!group.buttons.length || !group.items.length) return;
      group.buttons.forEach((btn) => {
        const onClick = () => {
          const category = btn.getAttribute(group.btnAttr);
          this.#applyFilter(group, category);
        };
        btn.addEventListener('click', onClick);
        this._listeners.push([btn, onClick]);
      });
    });
  }

  #applyFilter(group, category) {
    group.buttons.forEach((btn) => {
      const active = btn.getAttribute(group.btnAttr) === category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const visibleItems = [];
    group.items.forEach((item) => {
      const match = category === 'all' || item.getAttribute(group.itemAttr) === category;
      item.classList.toggle('is-hidden', !match);
      if (match) visibleItems.push(item);
    });

    if (!prefersReducedMotion() && visibleItems.length) {
      visibleItems.forEach((el, index) => {
        animate(
          el,
          { opacity: [0.85, 1], transform: ['translateY(8px)', 'translateY(0px)'] },
          { duration: 0.22, delay: Math.min(index * 0.015, 0.14) }
        );
      });
    }

    ScrollTrigger.refresh();
  }

  destroy() {
    this._listeners.forEach(([el, fn]) => el.removeEventListener('click', fn));
    this._listeners = [];
  }
}
