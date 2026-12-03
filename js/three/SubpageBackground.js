import * as THREE from 'three';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../config/site.config.js';

/**
 * Lightweight 3D Living Computational Mesh Background for static case-study subpages.
 * Shares the exact same terrain & atmospheric GLSL shaders as the main portfolio.
 */
export class SubpageBackground {
  constructor(container) {
    this.container = container;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.terrainGeo = null;
    this.terrainMat = null;
    this.atmosGeo = null;
    this.atmosMat = null;
    this.pointer = new THREE.Vector2(99, 99);
    this.pointerTarget = new THREE.Vector2(99, 99);
    this._tickerCb = null;
    this._energyTween = null;
    this._listeners = [];
    this.isPaused = false;
    this.isDisposed = false;
  }

  async init() {
    if (!this.container || prefersReducedMotion()) return false;
    try {
      const c = document.createElement('canvas');
      if (!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))) {
        return false;
      }

      const [terrainVert, terrainFrag, atmosVert, atmosFrag] = await Promise.all([
        this.#loadText(new URL('./shaders/vertex/terrain.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/terrain.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/vertex/atmosphere.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/atmosphere.glsl', import.meta.url))
      ]);
      if (this.isDisposed) return false;

      this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setClearColor(0x000000, 0);
      this.container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 50);
      this.camera.position.set(0, 0, 4.4);

      // Terrain fabric
      const base = new THREE.PlaneGeometry(11.5, 6.2, 80, 44);
      this.terrainGeo = base.toNonIndexed();
      base.dispose();
      const count = this.terrainGeo.attributes.position.count;
      const bary = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 3) {
        bary[i * 3] = 1;
        bary[(i + 1) * 3 + 1] = 1;
        bary[(i + 2) * 3 + 2] = 1;
      }
      this.terrainGeo.setAttribute('aBarycentric', new THREE.BufferAttribute(bary, 3));

      this.terrainMat = new THREE.ShaderMaterial({
        vertexShader: terrainVert,
        fragmentShader: terrainFrag,
        uniforms: {
          uTime: { value: 0 },
          uPointer: { value: this.pointer },
          uScrollProgress: { value: 0 },
          uWaveAmplitude: { value: 0.42 },
          uWaveFrequency: { value: 0.78 },
          uNoiseStrength: { value: 0.62 },
          uMeshOpacity: { value: 0.34 },
          uLineThickness: { value: 1.05 },
          uEnergyProgress: { value: 0 }
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      const fabric = new THREE.Mesh(this.terrainGeo, this.terrainMat);
      fabric.position.set(0, -0.5, -2.1);
      fabric.rotation.set(-0.82, 0.08, -0.06);
      this.scene.add(fabric);

      // Atmospheric dust
      const aCount = 1400;
      const pos = new Float32Array(aCount * 3);
      const sizes = new Float32Array(aCount);
      const seeds = new Float32Array(aCount);
      for (let i = 0; i < aCount; i++) {
        const s1 = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;
        const s2 = Math.abs(Math.sin(i * 45.164 + 19.71) * 24634.6345) % 1;
        const s3 = Math.abs(Math.sin(i * 93.719 + 53.13) * 19341.217) % 1;
        pos[i * 3] = (s1 - 0.5) * 11;
        pos[i * 3 + 1] = (s2 - 0.5) * 7;
        pos[i * 3 + 2] = -1.3 - s3 * 5;
        sizes[i] = 1.2 + s3 * 2.0;
        seeds[i] = s1;
      }
      this.atmosGeo = new THREE.BufferGeometry();
      this.atmosGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.atmosGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      this.atmosGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

      this.atmosMat = new THREE.ShaderMaterial({
        vertexShader: atmosVert,
        fragmentShader: atmosFrag,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: this.renderer.getPixelRatio() },
          uScrollProgress: { value: 0 },
          uPointer: { value: this.pointer },
          uAtmosOpacity: { value: 0.55 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      this.scene.add(new THREE.Points(this.atmosGeo, this.atmosMat));

      this._energyTween = gsap.to(this.terrainMat.uniforms.uEnergyProgress, {
        value: 1,
        duration: 6.5,
        ease: 'none',
        repeat: -1
      });

      const onResize = () => {
        if (!this.renderer || !this.camera) return;
        this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      };
      const onPointerMove = (e) => {
        this.pointerTarget.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1);
      };
      const onVisibility = () => {
        this.isPaused = document.hidden;
      };
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);
      this._listeners = [
        [window, 'resize', onResize],
        [window, 'pointermove', onPointerMove],
        [document, 'visibilitychange', onVisibility]
      ];

      this._tickerCb = () => {
        if (this.isPaused || this.isDisposed || !this.renderer) return;
        this.pointer.lerp(this.pointerTarget, 0.08);
        const scrollRatio = Math.min(1, Math.max(0, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)));
        this.terrainMat.uniforms.uTime.value += 0.016;
        this.terrainMat.uniforms.uScrollProgress.value = scrollRatio;
        this.atmosMat.uniforms.uTime.value += 0.016;
        this.atmosMat.uniforms.uScrollProgress.value = scrollRatio;
        this.renderer.render(this.scene, this.camera);
      };
      gsap.ticker.add(this._tickerCb);
      return true;
    } catch {
      this.destroy();
      return false;
    }
  }

  async #loadText(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load shader: ${url}`);
    return res.text();
  }

  destroy() {
    this.isDisposed = true;
    this._energyTween?.kill();
    if (this._tickerCb) gsap.ticker.remove(this._tickerCb);
    this._listeners.forEach(([t, e, fn]) => t.removeEventListener(e, fn));
    this.terrainGeo?.dispose();
    this.terrainMat?.dispose();
    this.atmosGeo?.dispose();
    this.atmosMat?.dispose();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
  }
}
