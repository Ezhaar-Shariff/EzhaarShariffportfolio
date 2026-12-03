import * as THREE from 'three';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../config/site.config.js';

const TRANSITION_STORAGE_KEY = 'ezhaar_glsl_transition_in';

/**
 * WebGL GLSL Page Transition Curtain.
 * Renders a GPU computational sand/noise dissolve curtain when navigating
 * between portfolio pages (e.g., index.html <-> projects/*.html).
 */
export class GlslPageTransition {
  constructor() {
    this.overlay = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.material = null;
    this.geometry = null;
    this.isNavigating = false;
    this._rafId = null;
    this._clickHandler = null;
    this._resizeHandler = null;
  }

  async init() {
    if (prefersReducedMotion() || !this.#supportsWebGL()) return;

    this.#createOverlayDom();
    try {
      const [vert, frag] = await Promise.all([
        this.#loadShader(new URL('../three/shaders/vertex/transition.glsl', import.meta.url)),
        this.#loadShader(new URL('../three/shaders/fragment/transition.glsl', import.meta.url))
      ]);

      this.#setupScene(vert, frag);
      this.#bindLinks();
      this.#playArrivalRevealIfNeeded();
    } catch {
      this.destroy();
    }
  }

  #supportsWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch {
      return false;
    }
  }

  async #loadShader(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Shader load failed');
    return res.text();
  }

  #createOverlayDom() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'glsl-transition-overlay';
    this.overlay.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.overlay);
  }

  #setupScene(vertexShader, fragmentShader) {
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 0);
    this.overlay.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uProgress: { value: 0.0 },
        uTime: { value: 0.0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
      },
      transparent: true,
      depthWrite: false
    });

    this.scene.add(new THREE.Mesh(this.geometry, this.material));

    this._resizeHandler = () => {
      if (!this.renderer || !this.material) return;
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.material.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', this._resizeHandler, { passive: true });
  }

  #renderFrame() {
    if (!this.renderer || !this.material) return;
    this.material.uniforms.uTime.value += 0.016;
    this.renderer.render(this.scene, this.camera);
  }

  #playArrivalRevealIfNeeded() {
    if (sessionStorage.getItem(TRANSITION_STORAGE_KEY) !== '1') return;
    sessionStorage.removeItem(TRANSITION_STORAGE_KEY);

    this.overlay.classList.add('is-active');
    this.material.uniforms.uProgress.value = 1.0;

    gsap.to(this.material.uniforms.uProgress, {
      value: 0.0,
      duration: 0.55,
      ease: 'power3.out',
      onUpdate: () => this.#renderFrame(),
      onComplete: () => {
        this.overlay?.classList.remove('is-active');
      }
    });
  }

  #bindLinks() {
    this._clickHandler = (e) => {
      if (this.isNavigating || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (
        !href ||
        href.startsWith('#') ||
        href.startsWith('mailto:') ||
        href.startsWith('tel:') ||
        anchor.hasAttribute('download') ||
        anchor.target === '_blank'
      ) {
        return;
      }

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.hash) return;
      if (!url.pathname.endsWith('.html') && !url.pathname.endsWith('/')) return;

      e.preventDefault();
      this.isNavigating = true;
      sessionStorage.setItem(TRANSITION_STORAGE_KEY, '1');

      this.overlay.classList.add('is-active');
      gsap.to(this.material.uniforms.uProgress, {
        value: 1.0,
        duration: 0.38,
        ease: 'power2.inOut',
        onUpdate: () => this.#renderFrame(),
        onComplete: () => {
          window.location.href = url.href;
        }
      });
    };

    document.addEventListener('click', this._clickHandler);
  }

  destroy() {
    if (this._clickHandler) document.removeEventListener('click', this._clickHandler);
    if (this._resizeHandler) window.removeEventListener('resize', this._resizeHandler);
    cancelAnimationFrame(this._rafId);
    this.geometry?.dispose();
    this.material?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
    this.overlay?.remove();
  }
}
