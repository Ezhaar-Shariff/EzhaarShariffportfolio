import { gsap } from 'gsap';
import { prefersReducedMotion } from '../config/site.config.js';

/**
 * Venom-Inspired Liquid Symbiote Navigation & Crystal Mobile Menu Controller.
 * Features:
 *   - Dual-metaball SVG gooey liquid indicator (leader + viscous trailing neck + pointer droplet)
 *   - Scroll-velocity responsive navbar compression with hysteresis
 *   - Interruptible GSAP hamburger-to-X morphing + liquid clip-path mobile menu reveal
 *   - Floating Crystal Scroll-To-Top control with SVG progress ring
 */
export class NavigationController {
  constructor(smoothScroll = null) {
    this.smoothScroll = smoothScroll;
    this.header = document.getElementById('siteHeader');
    this.siteNav = document.getElementById('siteNav');
    this.navMenu = document.getElementById('navMenu');
    this.leaderBlob = document.getElementById('navLiquidLeader');
    this.tailBlob = document.getElementById('navLiquidTail');
    this.hoverBlob = document.getElementById('navLiquidHover');

    this.drawer = document.getElementById('mobileDrawer');
    this.toggleBtn = document.getElementById('navToggle');
    this.closeBtn = document.getElementById('navClose');
    this.backToTopBtn = document.getElementById('backToTop');

    this.navLinks = Array.from(document.querySelectorAll('.nav-menu a[data-nav]'));
    this.sections = Array.from(document.querySelectorAll('main section[id]'));

    this._observer = null;
    this._scrollHandler = null;
    this._resizeHandler = null;
    this._keyHandler = null;
    this._navHoverListeners = [];
    this._activeLink = null;
    this._mobileTl = null;
    this._isMenuOpen = false;
    this._unsubVelocity = null;
  }

  init() {
    this.#initMobileMenuTimeline();
    this.#bindDrawerEvents();
    this.#initLiquidSymbioteIndicator();
    this.#initSectionObserver();
    this.#initScrollAndBackToTop();
  }

  #initMobileMenuTimeline() {
    if (!this.drawer || !this.toggleBtn) return;

    const topLine = this.toggleBtn.querySelector('.ham-line--top');
    const midLine = this.toggleBtn.querySelector('.ham-line--mid');
    const botLine = this.toggleBtn.querySelector('.ham-line--bot');
    const drawerLinks = this.drawer.querySelectorAll('.mobile-drawer__links a');
    const drawerFooter = this.drawer.querySelector('.mobile-drawer__footer');

    if (prefersReducedMotion()) return;

    this._mobileTl = gsap.timeline({
      paused: true,
      onStart: () => {
        this.drawer.classList.add('is-open');
        this.drawer.setAttribute('aria-hidden', 'false');
        this.toggleBtn?.setAttribute('aria-expanded', 'true');
        this.toggleBtn?.classList.add('is-open');
      },
      onReverseComplete: () => {
        this.drawer.classList.remove('is-open');
        this.drawer.setAttribute('aria-hidden', 'true');
        this.toggleBtn?.setAttribute('aria-expanded', 'false');
        this.toggleBtn?.classList.remove('is-open');
        document.body.style.overflow = '';
        this.smoothScroll?.start();
        if (!this._skipFocusRestore) {
          this.toggleBtn?.focus();
        }
        this._skipFocusRestore = false;
      }
    });

    if (topLine && midLine && botLine) {
      this._mobileTl
        .to(midLine, { scaleX: 0, opacity: 0, duration: 0.16, ease: 'power2.in' }, 0)
        .to(topLine, { top: '50%', y: '-50%', rotation: 45, duration: 0.28, ease: 'power3.out' }, 0.05)
        .to(botLine, { bottom: 'auto', top: '50%', y: '-50%', rotation: -45, duration: 0.28, ease: 'power3.out' }, 0.05);
    }

    this._mobileTl
      .fromTo(
        this.drawer,
        { clipPath: 'circle(0% at 92% 4.5%)' },
        { clipPath: 'circle(150% at 92% 4.5%)', duration: 0.52, ease: 'power3.inOut' },
        0.04
      )
      .from(
        drawerLinks,
        { opacity: 0, y: 18, duration: 0.34, stagger: 0.045, ease: 'power3.out' },
        0.22
      );

    if (drawerFooter) {
      this._mobileTl.from(
        drawerFooter,
        { opacity: 0, y: 14, duration: 0.28, ease: 'power2.out' },
        0.35
      );
    }
  }

  #bindDrawerEvents() {
    if (this.toggleBtn && this.drawer) {
      this._onOpen = () => {
        if (this._isMenuOpen) this.closeDrawer();
        else this.openDrawer();
      };
      this.toggleBtn.addEventListener('click', this._onOpen);
    }

    if (this.closeBtn && this.drawer) {
      this._onClose = () => this.closeDrawer();
      this.closeBtn.addEventListener('click', this._onClose);
    }

    if (this.drawer) {
      this.drawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', (e) => {
          const href = link.getAttribute('href');
          if (href && href.startsWith('#') && href.length > 1) {
            const target = document.querySelector(href);
            if (target) {
              e.preventDefault();
              this.closeDrawer(true);
              requestAnimationFrame(() => {
                if (this.smoothScroll?.scrollToElement) {
                  this.smoothScroll.scrollToElement(target);
                } else {
                  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
                }
              });
              return;
            }
          }
          this.closeDrawer();
        });
      });
    }

    this._keyHandler = (e) => {
      if (e.key === 'Escape' && this._isMenuOpen) {
        this.closeDrawer();
      }
    };
    window.addEventListener('keydown', this._keyHandler);
  }

  openDrawer() {
    if (!this.drawer || this._isMenuOpen) return;
    this._isMenuOpen = true;
    document.body.style.overflow = 'hidden';
    this.drawer.style.pointerEvents = '';
    this.smoothScroll?.stop();

    if (this._mobileTl && !prefersReducedMotion()) {
      this._mobileTl.timeScale(1).play();
    } else {
      this.drawer.style.clipPath = 'none';
      this.drawer.classList.add('is-open');
      this.drawer.setAttribute('aria-hidden', 'false');
      this.toggleBtn?.setAttribute('aria-expanded', 'true');
      this.toggleBtn?.classList.add('is-open');
    }

    setTimeout(() => this.closeBtn?.focus(), 120);
  }

  closeDrawer(skipFocusRestore = false) {
    if (!this.drawer || !this._isMenuOpen) return;
    this._isMenuOpen = false;
    this._skipFocusRestore = skipFocusRestore;
    document.body.style.overflow = '';
    this.drawer.style.pointerEvents = 'none';
    this.smoothScroll?.start();

    if (this._mobileTl && !prefersReducedMotion()) {
      this._mobileTl.timeScale(1.6).reverse();
    } else {
      this.drawer.classList.remove('is-open');
      this.drawer.setAttribute('aria-hidden', 'true');
      this.toggleBtn?.setAttribute('aria-expanded', 'false');
      this.toggleBtn?.classList.remove('is-open');
      if (!skipFocusRestore) this.toggleBtn?.focus();
    }
  }

  #initLiquidSymbioteIndicator() {
    if (!this.navMenu || !this.leaderBlob || !this.tailBlob || !this.navLinks.length) return;

    this._activeLink = this.navLinks.find((l) => l.classList.contains('is-active')) || this.navLinks[0];

    const moveLiquidTo = (target, instant = false) => {
      if (!target || target.offsetWidth === 0) return;
      const x = target.offsetLeft;
      const w = target.offsetWidth;

      this.leaderBlob.classList.add('is-ready');
      this.tailBlob.classList.add('is-ready');

      if (instant || prefersReducedMotion()) {
        gsap.set([this.leaderBlob, this.tailBlob], { x, width: w, scaleX: 1 });
        return;
      }

      // Leader capsule glides fast; tail trails viscously to create organic symbiote neck via SVG goo filter
      gsap.to(this.leaderBlob, {
        x,
        width: w,
        duration: 0.44,
        ease: 'power3.out',
        overwrite: 'auto'
      });

      gsap.to(this.tailBlob, {
        x,
        width: w,
        duration: 0.66,
        ease: 'power2.out',
        overwrite: 'auto'
      });
    };

    moveLiquidTo(this._activeLink, true);
    this._moveLiquidTo = moveLiquidTo;

    this.navLinks.forEach((link) => {
      const onEnter = () => moveLiquidTo(link);
      link.addEventListener('mouseenter', onEnter);
      link.addEventListener('focus', onEnter);
      this._navHoverListeners.push([link, 'mouseenter', onEnter]);
      this._navHoverListeners.push([link, 'focus', onEnter]);
    });

    if (this.hoverBlob && !prefersReducedMotion()) {
      const hoverX = gsap.quickTo(this.hoverBlob, 'x', { duration: 0.25, ease: 'power3.out' });
      const onMoveNav = (e) => {
        const rect = this.navMenu.getBoundingClientRect();
        const relX = e.clientX - rect.left - 14;
        this.hoverBlob.style.opacity = '0.85';
        hoverX(relX);
      };
      const onLeaveNav = () => {
        this.hoverBlob.style.opacity = '0';
        if (this._activeLink) moveLiquidTo(this._activeLink);
      };
      this.navMenu.addEventListener('pointermove', onMoveNav, { passive: true });
      this.navMenu.addEventListener('mouseleave', onLeaveNav);
      this._navHoverListeners.push([this.navMenu, 'pointermove', onMoveNav]);
      this._navHoverListeners.push([this.navMenu, 'mouseleave', onLeaveNav]);
    } else {
      const onLeaveMenu = () => {
        if (this._activeLink) moveLiquidTo(this._activeLink);
      };
      this.navMenu.addEventListener('mouseleave', onLeaveMenu);
      this._navHoverListeners.push([this.navMenu, 'mouseleave', onLeaveMenu]);
    }

    this._resizeHandler = () => {
      if (this._activeLink) moveLiquidTo(this._activeLink, true);
      if (this._isMenuOpen && window.innerWidth >= 1024) {
        this.closeDrawer();
      }
    };
    window.addEventListener('resize', this._resizeHandler, { passive: true });
  }

  #initSectionObserver() {
    if (!this.sections.length || !this.navLinks.length) return;
    this._observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            this.navLinks.forEach((link) => {
              const isMatch = link.dataset.nav === id;
              link.classList.toggle('is-active', isMatch);
              if (isMatch) {
                link.setAttribute('aria-current', 'true');
                this._activeLink = link;
                this._moveLiquidTo?.(link);
              } else {
                link.removeAttribute('aria-current');
              }
            });
          }
        }
      },
      { rootMargin: '-38% 0px -45% 0px', threshold: 0 }
    );
    this.sections.forEach((sec) => this._observer.observe(sec));
  }

  #initScrollAndBackToTop() {
    const navScaleX = this.siteNav && !prefersReducedMotion()
      ? gsap.quickTo(this.siteNav, 'scaleX', { duration: 0.45, ease: 'power3.out' })
      : null;
    const navScaleY = this.siteNav && !prefersReducedMotion()
      ? gsap.quickTo(this.siteNav, 'scaleY', { duration: 0.45, ease: 'power3.out' })
      : null;

    let isCompact = false;
    const updateProgress = () => {
      const y = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      document.documentElement.style.setProperty('--scroll-progress', ratio.toFixed(4));

      // Hysteresis prevents navbar flicker on small scroll oscillations
      if (!isCompact && y > 48) {
        isCompact = true;
        this.header?.classList.add('is-scrolled');
      } else if (isCompact && y < 24) {
        isCompact = false;
        this.header?.classList.remove('is-scrolled');
      }

      this.backToTopBtn?.classList.toggle('is-visible', y > 440);
    };

    this._scrollHandler = () => {
      requestAnimationFrame(updateProgress);
    };
    window.addEventListener('scroll', this._scrollHandler, { passive: true });
    updateProgress();

    if (this.smoothScroll?.onVelocity && navScaleX && navScaleY) {
      this._unsubVelocity = this.smoothScroll.onVelocity((vel) => {
        const stretch = Math.abs(vel) * 0.014;
        navScaleX(1 + stretch * 0.65);
        navScaleY(1 - stretch);
      });
    }

    if (this.backToTopBtn) {
      this._onTopClick = () => {
        if (this.smoothScroll?.lenis) {
          this.smoothScroll.lenis.scrollTo(0);
        } else {
          window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      };
      this.backToTopBtn.addEventListener('click', this._onTopClick);
    }
  }

  destroy() {
    this._mobileTl?.kill();
    this._unsubVelocity?.();
    if (this._onOpen) this.toggleBtn?.removeEventListener('click', this._onOpen);
    if (this._onClose) this.closeBtn?.removeEventListener('click', this._onClose);
    if (this._onTopClick) this.backToTopBtn?.removeEventListener('click', this._onTopClick);
    if (this._keyHandler) window.removeEventListener('keydown', this._keyHandler);
    if (this._scrollHandler) window.removeEventListener('scroll', this._scrollHandler);
    if (this._resizeHandler) window.removeEventListener('resize', this._resizeHandler);
    this._navHoverListeners.forEach(([el, evt, fn]) => el.removeEventListener(evt, fn));
    this._navHoverListeners = [];
    this._observer?.disconnect();
  }
}
