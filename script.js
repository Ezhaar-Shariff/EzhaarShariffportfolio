document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 1. Immediate Hero Entrance & Telemetry Boot Skeleton */
  const telemetryBody = document.getElementById('telemetryBody');

  if (reducedMotion) {
    document.body.classList.add('hero-ready');
  } else {
    if (telemetryBody) {
      telemetryBody.classList.add('is-skeleton');
      window.setTimeout(() => {
        telemetryBody.classList.remove('is-skeleton');
      }, 480);
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.add('hero-ready');
      });
    });
  }

  /* 2. Custom Desktop Cursor Follower & Glass Specular Spotlight */
  if (finePointer && !reducedMotion) {
    const cursorDot = document.getElementById('cursorDot');
    const cursorRing = document.getElementById('cursorRing');

    if (cursorDot && cursorRing) {
      let targetX = -100;
      let targetY = -100;
      let ringX = -100;
      let ringY = -100;
      let rafId = null;

      const tickCursor = () => {
        ringX += (targetX - ringX) * 0.22;
        ringY += (targetY - ringY) * 0.22;

        cursorDot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
        cursorRing.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;

        if (Math.abs(targetX - ringX) > 0.2 || Math.abs(targetY - ringY) > 0.2) {
          rafId = requestAnimationFrame(tickCursor);
        } else {
          rafId = null;
        }
      };

      document.addEventListener(
        'mousemove',
        (e) => {
          targetX = e.clientX;
          targetY = e.clientY;
          document.body.classList.add('cursor-visible');
          if (!rafId) rafId = requestAnimationFrame(tickCursor);
        },
        { passive: true }
      );

      document.addEventListener('mouseleave', () => {
        document.body.classList.remove('cursor-visible', 'cursor-hover', 'cursor-down');
      });

      document.addEventListener('mousedown', () => {
        document.body.classList.add('cursor-down');
      });

      document.addEventListener('mouseup', () => {
        document.body.classList.remove('cursor-down');
      });

      const hoverSelector = 'a, button, .tab-btn, .filter-btn, .skill-tile, .contact-row, .details-toggle';
      document.addEventListener('mouseover', (e) => {
        if (e.target.closest(hoverSelector)) {
          document.body.classList.add('cursor-hover');
        }
      });
      document.addEventListener('mouseout', (e) => {
        if (e.target.closest(hoverSelector)) {
          document.body.classList.remove('cursor-hover');
        }
      });
    }

    /* Glass Specular Cursor Spotlight on Smoked Glass Cards */
    document.querySelectorAll('.surface-card, .editorial-row').forEach((card) => {
      card.addEventListener(
        'mousemove',
        (e) => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          card.style.setProperty('--mx', `${x.toFixed(0)}px`);
          card.style.setProperty('--my', `${y.toFixed(0)}px`);
        },
        { passive: true }
      );
    });
  }

  /* 3. Mobile Drawer Navigation with Background Scroll Lock */
  const navToggle = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const navBackdrop = document.getElementById('navBackdrop');

  if (navToggle && navMenu) {
    const setDrawerState = (open) => {
      navMenu.classList.toggle('open', open);
      if (navBackdrop) navBackdrop.classList.toggle('open', open);
      document.body.classList.toggle('nav-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
    };

    navToggle.addEventListener('click', () => {
      const nextOpen = !navMenu.classList.contains('open');
      setDrawerState(nextOpen);
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerState(false));
    });

    if (navBackdrop) {
      navBackdrop.addEventListener('click', () => setDrawerState(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('open')) {
        setDrawerState(false);
        navToggle.focus();
      }
    });

    window.addEventListener(
      'resize',
      () => {
        if (window.innerWidth > 860 && navMenu.classList.contains('open')) {
          setDrawerState(false);
        }
      },
      { passive: true }
    );
  }

  /* 4. Scrollytelling Active Section, Chapter Rail & Anchor Transition Pulse */
  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const railDots = Array.from(document.querySelectorAll('#storyRail .rail-dot'));
  const allChapters = Array.from(document.querySelectorAll('main > section[id]'));

  if (allChapters.length > 0 && 'IntersectionObserver' in window) {
    const storyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const secId = entry.target.id;
          entry.target.classList.toggle('is-in-story', entry.isIntersecting);

          if (!entry.isIntersecting) return;
          const href = `#${secId}`;

          navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === href);
          });

          railDots.forEach((dot) => {
            dot.classList.toggle('active', dot.dataset.section === secId);
          });
        });
      },
      { rootMargin: '-28% 0px -55% 0px', threshold: 0 }
    );

    allChapters.forEach((sec) => storyObserver.observe(sec));
  }

  /* Smooth Section Arrival Transition on Anchor Navigation */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', () => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#' || targetId === '#top') return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl || reducedMotion) return;

      targetEl.classList.remove('section-arrived');
      void targetEl.offsetWidth;
      targetEl.classList.add('section-arrived');
      window.setTimeout(() => targetEl.classList.remove('section-arrived'), 950);
    });
  });

  /* 5. Unified Scroll Listener: Progress Bar, Header Depth, Back-to-Top Ring, Desktop Parallax */
  const siteHeader = document.getElementById('top');
  const scrollProgress = document.getElementById('scrollProgress');
  const backToTop = document.getElementById('backToTop');
  const backRingFg = document.getElementById('backRingFg');
  const heroRules = document.querySelector('.hero-paper-rules');
  const parallaxTargets = Array.from(document.querySelectorAll('[data-parallax]'));
  const ringCircumference = 119.38;

  let scrollTicking = false;

  const updateScrollUI = () => {
    const scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, scrollY / maxScroll));

    if (scrollProgress) {
      scrollProgress.style.transform = `scaleX(${progress})`;
    }

    if (siteHeader) {
      siteHeader.classList.toggle('scrolled', scrollY > 24);
    }

    if (backToTop) {
      backToTop.classList.toggle('show', scrollY > 440);
    }

    if (backRingFg) {
      backRingFg.style.strokeDashoffset = String(ringCircumference * (1 - progress));
    }

    if (!reducedMotion && finePointer && window.innerWidth >= 1025) {
      if (heroRules && scrollY < 900) {
        heroRules.style.transform = `translate3d(0, ${(scrollY * 0.14).toFixed(1)}px, 0)`;
      }
      parallaxTargets.forEach((el) => {
        const factor = parseFloat(el.dataset.parallax || '0.05');
        const offset = Math.min(14, Math.max(0, scrollY * factor));
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    } else {
      if (heroRules && heroRules.style.transform) heroRules.style.transform = '';
      parallaxTargets.forEach((el) => {
        if (el.style.transform) el.style.transform = '';
      });
    }

    scrollTicking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        requestAnimationFrame(updateScrollUI);
        scrollTicking = true;
      }
    },
    { passive: true }
  );

  updateScrollUI();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  }

  /* 6. Hero Telemetry Snapshot Switcher with Crossfade & Skeleton Sweep */
  const previewData = {
    crm: {
      title: 'CRM Donor Analytics Dashboard',
      meta: 'Power BI · May 2026',
      metrics: [
        { label: 'Total donated', value: '61.75M' },
        { label: 'Donor base', value: '5,000' },
        { label: 'Event share', value: '64.2%', accent: true }
      ],
      footerNote: 'Top states: ME, NJ, TX',
      href: '#project-crm',
      linkText: 'Inspect project'
    },
    chef: {
      title: 'ChefBot AI Recommendation System',
      meta: 'Flask · Scikit-learn · 2026',
      metrics: [
        { label: 'Ranking', value: 'TF-IDF' },
        { label: 'Similarity', value: 'Cosine' },
        { label: 'Filters', value: 'Allergy', accent: true }
      ],
      footerNote: 'Backend: Flask + MySQL schema',
      href: '#projects',
      linkText: 'View in projects'
    },
    ml: {
      title: 'Diamond Price Prediction',
      meta: 'Prinston ML Internship · 2024',
      metrics: [
        { label: 'Algorithm', value: 'Linear' },
        { label: 'Eval metrics', value: 'MSE / R²' },
        { label: 'Certificate', value: 'PSEML3083', accent: true }
      ],
      footerNote: 'Pipeline: Pandas, NumPy, scikit-learn',
      href: '#internship',
      linkText: 'Read case summary'
    }
  };

  const workbench = document.getElementById('heroWorkbench');

  if (workbench && telemetryBody) {
    const tabBtns = Array.from(workbench.querySelectorAll('.tab-btn'));
    let switchTimer = null;

    const renderTelemetry = (key) => {
      const item = previewData[key];
      if (!item) return;

      tabBtns.forEach((btn) => {
        const isActive = btn.dataset.preview === key;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });

      const applyContent = () => {
        const metricsMarkup = item.metrics
          .map(
            (m) => `
            <div class="metric-cell">
              <span class="metric-label">${m.label}</span>
              <span class="metric-val${m.accent ? ' accent-val' : ''}">${m.value}</span>
            </div>`
          )
          .join('');

        telemetryBody.innerHTML = `
          <div class="telemetry-title-row">
            <span class="telemetry-name">${item.title}</span>
            <span class="mono-meta">${item.meta}</span>
          </div>
          <div class="telemetry-metrics">${metricsMarkup}</div>
          <div class="telemetry-footer">
            <span class="mono-meta">${item.footerNote}</span>
            <a href="${item.href}" class="quiet-link icon-link">
              <span>${item.linkText}</span>
              <svg class="icon-nudge" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </a>
          </div>
        `;
        telemetryBody.classList.remove('is-switching');
        if (!reducedMotion) {
          telemetryBody.classList.add('is-skeleton');
          window.setTimeout(() => telemetryBody.classList.remove('is-skeleton'), 420);
        }
      };

      if (reducedMotion) {
        applyContent();
        return;
      }

      if (switchTimer) window.clearTimeout(switchTimer);
      telemetryBody.classList.add('is-switching');
      switchTimer = window.setTimeout(applyContent, 140);
    };

    tabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => renderTelemetry(btn.dataset.preview));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const nextIdx =
          e.key === 'ArrowRight'
            ? (idx + 1) % tabBtns.length
            : (idx - 1 + tabBtns.length) % tabBtns.length;
        tabBtns[nextIdx].focus();
        renderTelemetry(tabBtns[nextIdx].dataset.preview);
      });
    });
  }

  /* 7. Project Domain Filter */
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const showcaseGrid = document.getElementById('showcaseGrid');
  const filterableProjects = Array.from(
    document.querySelectorAll('.showcase-card[data-domain], .editorial-row[data-domain]')
  );

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const domain = btn.dataset.filter;

      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      let visibleShowcaseCount = 0;

      filterableProjects.forEach((item) => {
        const match = domain === 'all' || item.dataset.domain === domain;
        item.classList.toggle('is-filtered-out', !match);
        if (match) {
          item.classList.add('visible');
          if (item.classList.contains('showcase-card')) {
            visibleShowcaseCount += 1;
          }
        }
      });

      if (showcaseGrid) {
        showcaseGrid.classList.toggle('is-empty', visibleShowcaseCount === 0);
      }
    });
  });

  /* 8. Implementation Notes: Hover + Tap Toggle */
  document.querySelectorAll('.toggle-hint').forEach((hint) => {
    hint.textContent = finePointer ? 'Hover or click' : 'Tap to view';
  });

  document.querySelectorAll('.details-toggle').forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const targetId = toggle.getAttribute('aria-controls');
      const panel = targetId ? document.getElementById(targetId) : null;
      if (!panel) return;

      const nextExpanded = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(nextExpanded));
      panel.classList.toggle('is-open', nextExpanded);
      panel.setAttribute('aria-hidden', String(!nextExpanded));
    });
  });

  /* 9. One-Shot Reusable Scroll Reveal Observers */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const staggerContainers = Array.from(document.querySelectorAll('.reveal-stagger'));
  const timelineShell = document.getElementById('educationTimeline');
  const crmChartMoment = document.getElementById('crmChartMoment');

  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('visible'));
    document.querySelectorAll('.reveal-item').forEach((el) => el.classList.add('visible'));
    if (timelineShell) timelineShell.classList.add('visible');
    if (crmChartMoment) crmChartMoment.classList.add('in-view');
  } else {
    const singleObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('visible');
          singleObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    revealEls.forEach((el) => singleObserver.observe(el));

    const staggerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const items = entry.target.querySelectorAll('.reveal-item');
          const stepDelay = window.innerWidth < 768 ? 30 : 45;
          items.forEach((item, index) => {
            const delay = Math.min(index, 8) * stepDelay;
            item.style.setProperty('--delay', `${delay}ms`);
            item.classList.add('visible');
          });
          staggerObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    staggerContainers.forEach((container) => staggerObserver.observe(container));

    if (timelineShell) {
      const timelineObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('visible');
            timelineObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.15 }
      );
      timelineObserver.observe(timelineShell);
    }

    if (crmChartMoment) {
      const chartObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in-view');
            chartObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.2 }
      );
      chartObserver.observe(crmChartMoment);
    }
  }

  /* 10. Subtle Desktop-Only Magnetic Pull on Primary Hero CTA */
  if (finePointer && !reducedMotion) {
    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const maxShift = 5;

      el.addEventListener('mousemove', (e) => {
        if (window.innerWidth < 1025) return;
        const rect = el.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        const dx = Math.max(-maxShift, Math.min(maxShift, relX * maxShift));
        const dy = Math.max(-maxShift, Math.min(maxShift, relY * maxShift));
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });

      const resetMagnet = () => {
        el.style.transform = '';
      };

      el.addEventListener('mouseleave', resetMagnet);
      el.addEventListener('blur', resetMagnet);
    });
  }
});
