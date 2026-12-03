import * as THREE from 'three';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../config/site.config.js';
import { buildTypographyGeometries } from './TextMeshBuilder.js';

/**
 * Unified Persistent WebGL Environment:
 *   1. Interactive Granular Sand Portrait (Hero Only, 102,400 jittered sand grains + 2.5D foundation)
 *   2. Interactive 3D Computational Mesh Typography ("Ezhaar Shariff", barycentric triangles + silver particles)
 *   3. Living 3-Layer Computational Mesh Background (terrain fabric, atmospheric particles, silhouette arcs)
 */
export class ParticleExperience {
  constructor({ container, qualityManager, smoothScroll = null }) {
    this.container = container;
    this.qualityManager = qualityManager;
    this.smoothScroll = smoothScroll;

    this.scene = null;
    this.camera = null;
    this.renderer = null;

    this.backgroundGroup = new THREE.Group();
    this.portraitGroup = new THREE.Group();
    this.textGroup = new THREE.Group();

    this.surfaceMesh = null;
    this.surfaceGeo = null;
    this.surfaceMat = null;

    this.pointsMesh = null;
    this.pointsGeo = null;
    this.pointsMat = null;

    this.textMesh = null;
    this.textMeshGeo = null;
    this.textMeshMat = null;
    this.textParticles = null;
    this.textParticlesGeo = null;
    this.textParticlesMat = null;
    this.textAspectRatio = 4.65;

    this.terrainMeshes = [];
    this.terrainGeo = null;
    this.terrainMat = null;

    this.atmosPoints = null;
    this.atmosGeo = null;
    this.atmosMat = null;

    this.connectionLines = null;
    this.connectionGeo = null;
    this.connectionMat = null;

    this.heroAnchor = null;
    this.headlineAnchor = null;
    this.heroTexture = null;

    // Viewport NDC pointer for background parallax
    this.pointer = new THREE.Vector2(99, 99);
    this.pointerTarget = new THREE.Vector2(99, 99);

    // Portrait-local UV pointer wake (4 decaying trail taps + smoothed velocity)
    this.trailUvs = [
      new THREE.Vector2(0.5, 0.5),
      new THREE.Vector2(0.5, 0.5),
      new THREE.Vector2(0.5, 0.5),
      new THREE.Vector2(0.5, 0.5)
    ];
    this.trailStrength = new THREE.Vector4(0, 0, 0, 0);
    this.prevLocalUv = new THREE.Vector2(0.5, 0.5);
    this.pointerVel = new THREE.Vector2(0, 0);
    this.isPointerOverPortrait = false;
    this._lastTrailPush = 0;

    // Typography-local UV pointer wake (3 decaying trail taps)
    this.textTrailUvs = [
      new THREE.Vector2(0.5, 0.5),
      new THREE.Vector2(0.5, 0.5),
      new THREE.Vector2(0.5, 0.5)
    ];
    this.textTrailStrength = new THREE.Vector4(0, 0, 0, 0);
    this.isPointerOverText = false;
    this._lastTextTrailPush = 0;
    this._lastTextEnergySweep = 0;

    this.targetCenter = new THREE.Vector2(0, 0);
    this.targetSize = 1.6;
    this.targetOpacity = 1.0;
    this.targetTravel = 0.0;

    this.targetTextCenter = new THREE.Vector2(0, -0.35);
    this.targetTextSize = new THREE.Vector2(3.6, 0.78);
    this.targetTextScatter = 0.0;

    this.isPaused = false;
    this.isDisposed = false;
    this._lastTime = performance.now();
    this._tickerCb = null;
    this._entranceTl = null;
    this._energyTween = null;
    this._textEnergyTween = null;
    this._listeners = [];
    this._unsubscribeQuality = null;
  }

  async init() {
    if (!this.container || !this.#supportsWebGL()) {
      return false;
    }

    this.heroAnchor = document.getElementById('heroPortraitAnchor');
    this.headlineAnchor = document.getElementById('heroHeadlineAnchor');
    if (!this.heroAnchor) return false;

    try {
      const [
        surfaceVert,
        surfaceFrag,
        particleVert,
        particleFrag,
        terrainVert,
        terrainFrag,
        atmosVert,
        atmosFrag,
        textMeshVert,
        textMeshFrag,
        textPtVert,
        textPtFrag
      ] = await Promise.all([
        this.#loadText(new URL('./shaders/vertex/portraitSurface.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/portraitSurface.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/vertex/particle.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/particle.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/vertex/terrain.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/terrain.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/vertex/atmosphere.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/atmosphere.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/vertex/textMesh.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/textMesh.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/vertex/textParticles.glsl', import.meta.url)),
        this.#loadText(new URL('./shaders/fragment/textParticles.glsl', import.meta.url))
      ]);

      await this.#loadHeroTexture();
      if (this.isDisposed) return false;

      this.#setupRenderer();
      this.#setupSceneAndCamera();
      this.scene.add(this.backgroundGroup);
      this.scene.add(this.portraitGroup);
      this.scene.add(this.textGroup);

      this.#buildAtmosphereLayer(atmosVert, atmosFrag);
      this.#buildTerrainFabricLayer(terrainVert, terrainFrag);
      this.#buildSandPortrait(surfaceVert, surfaceFrag, particleVert, particleFrag);
      this.#buildSilhouetteConnections();

      if (this.headlineAnchor) {
        await this.#buildMeshTypography(textMeshVert, textMeshFrag, textPtVert, textPtFrag);
      }

      this.#bindEvents();
      this.#applyQuality(this.qualityManager.config);
      this.#syncAnchors(true);
      this.#playCoordinatedEntrance();

      this._unsubscribeQuality = this.qualityManager.onChange(({ config }) => {
        this.#applyQuality(config);
      });

      this.#startLoop();
      document.body.classList.add('has-webgl-portrait');
      if (this.textMesh) {
        document.body.classList.add('has-webgl-text');
      }
      return true;
    } catch (err) {
      console.warn('WebGL hero environment falling back to static presentation:', err);
      this.destroy();
      return false;
    }
  }

  #supportsWebGL() {
    try {
      const canvas = document.createElement('canvas');
      return !!(
        window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
      );
    } catch {
      return false;
    }
  }

  async #loadText(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load shader: ${url}`);
    return res.text();
  }

  async #loadHeroTexture() {
    const src = this.heroAnchor?.dataset.meshSrc || './assets/portraits/portrait-particle-960.jpg';
    const loader = new THREE.TextureLoader();
    this.heroTexture = await new Promise((resolve) => {
      loader.load(
        src,
        (tex) => {
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = true;
          resolve(tex);
        },
        undefined,
        () => resolve(new THREE.Texture())
      );
    });
  }

  #setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    const dpr = Math.min(window.devicePixelRatio || 1, this.qualityManager.config.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x000000, 0);
    this.container.appendChild(this.renderer.domElement);
  }

  #setupSceneAndCamera() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      50
    );
    this.camera.position.set(0, 0, 4.4);
  }

  #buildAtmosphereLayer(vertexShader, fragmentShader) {
    const count = 3200;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const s1 = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;
      const s2 = Math.abs(Math.sin(i * 45.164 + 19.71) * 24634.6345) % 1;
      const s3 = Math.abs(Math.sin(i * 93.719 + 53.13) * 19341.217) % 1;

      positions[i * 3] = (s1 - 0.5) * 11.5;
      positions[i * 3 + 1] = (s2 - 0.5) * 7.5;
      positions[i * 3 + 2] = -1.2 - s3 * 5.6;

      sizes[i] = 1.2 + s3 * 2.2;
      seeds[i] = s1;
    }

    this.atmosGeo = new THREE.BufferGeometry();
    this.atmosGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.atmosGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.atmosGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.atmosMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uScrollProgress: { value: 0 },
        uPointer: { value: this.pointer },
        uAtmosOpacity: { value: prefersReducedMotion() ? 0.55 : 0.0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.atmosPoints = new THREE.Points(this.atmosGeo, this.atmosMat);
    this.backgroundGroup.add(this.atmosPoints);
  }

  #createBarycentricPlane(width, height, segX, segY) {
    const base = new THREE.PlaneGeometry(width, height, segX, segY);
    const nonIndexed = base.toNonIndexed();
    base.dispose();

    const posCount = nonIndexed.attributes.position.count;
    const bary = new Float32Array(posCount * 3);
    for (let i = 0; i < posCount; i += 3) {
      bary[i * 3] = 1;
      bary[(i + 1) * 3 + 1] = 1;
      bary[(i + 2) * 3 + 2] = 1;
    }
    nonIndexed.setAttribute('aBarycentric', new THREE.BufferAttribute(bary, 3));
    return nonIndexed;
  }

  #buildTerrainFabricLayer(vertexShader, fragmentShader) {
    this.terrainGeo = this.#createBarycentricPlane(11.5, 6.2, 108, 60);

    this.terrainMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: this.pointer },
        uScrollProgress: { value: 0 },
        uWaveAmplitude: { value: 0.44 },
        uWaveFrequency: { value: 0.78 },
        uNoiseStrength: { value: 0.65 },
        uMeshOpacity: { value: prefersReducedMotion() ? 0.36 : 0.0 },
        uLineThickness: { value: 1.05 },
        uEnergyProgress: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const primary = new THREE.Mesh(this.terrainGeo, this.terrainMat);
    primary.position.set(0, -0.55, -2.0);
    primary.rotation.set(-0.78, 0.08, -0.08);
    this.backgroundGroup.add(primary);

    const secondary = new THREE.Mesh(this.terrainGeo, this.terrainMat);
    secondary.position.set(0.55, 0.95, -3.5);
    secondary.rotation.set(-1.18, -0.14, 0.12);
    this.backgroundGroup.add(secondary);

    this.terrainMeshes = [primary, secondary];
  }

  #buildSandPortrait(surfaceVert, surfaceFrag, particleVert, particleFrag) {
    this.surfaceGeo = new THREE.PlaneGeometry(1, 1, 110, 110);
    this.surfaceMat = new THREE.ShaderMaterial({
      vertexShader: surfaceVert,
      fragmentShader: surfaceFrag,
      uniforms: {
        uTime: { value: 0 },
        uTravel: { value: 0.0 },
        uOpacity: { value: prefersReducedMotion() ? 1.0 : 0.0 },
        uRimMix: { value: 0.82 },
        uAnchorCenter: { value: new THREE.Vector2(0, 0) },
        uAnchorSize: { value: 1.6 },
        uTexA: { value: this.heroTexture }
      },
      transparent: true,
      depthWrite: false
    });
    this.surfaceMesh = new THREE.Mesh(this.surfaceGeo, this.surfaceMat);
    this.portraitGroup.add(this.surfaceMesh);

    const gridDim = 320;
    const total = gridDim * gridDim;

    const rowOrder = [];
    const seen = new Uint8Array(gridDim);
    for (let step = 8; step >= 1; step = Math.floor(step / 2)) {
      for (let r = 0; r < gridDim; r += step) {
        if (!seen[r]) {
          seen[r] = 1;
          rowOrder.push(r);
        }
      }
    }

    const positions = new Float32Array(total * 3);
    const gridUvs = new Float32Array(total * 2);
    const seeds = new Float32Array(total);
    const sizeVars = new Float32Array(total);

    const cell = 1.0 / gridDim;
    let idx = 0;

    for (let ri = 0; ri < rowOrder.length; ri++) {
      const row = rowOrder[ri];
      for (let col = 0; col < gridDim; col++) {
        const jx = (Math.abs(Math.sin(col * 12.9898 + row * 78.233) * 43758.5453) % 1) - 0.5;
        const jy = (Math.abs(Math.sin(col * 93.9898 + row * 41.173) * 24634.6345) % 1) - 0.5;

        const u = Math.min(0.999, Math.max(0.001, (col + 0.5) * cell + jx * cell * 0.92));
        const v = Math.min(0.999, Math.max(0.001, (row + 0.5) * cell + jy * cell * 0.92));

        positions[idx * 3] = (u - 0.5) * 2.0;
        positions[idx * 3 + 1] = (v - 0.5) * 2.0;
        positions[idx * 3 + 2] = 0;

        gridUvs[idx * 2] = u;
        gridUvs[idx * 2 + 1] = v;

        const s = Math.abs(Math.sin(idx * 12.9898 + 78.233) * 43758.5453) % 1;
        seeds[idx] = s;
        sizeVars[idx] = 0.65 + s * 0.8;
        idx += 1;
      }
    }

    this.pointsGeo = new THREE.BufferGeometry();
    this.pointsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.pointsGeo.setAttribute('aGridUv', new THREE.BufferAttribute(gridUvs, 2));
    this.pointsGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    this.pointsGeo.setAttribute('aSizeVar', new THREE.BufferAttribute(sizeVars, 1));

    this.pointsMat = new THREE.ShaderMaterial({
      vertexShader: particleVert,
      fragmentShader: particleFrag,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uPointScale: { value: 1.0 },
        uTravel: { value: 0.0 },
        uAssemblyProgress: { value: prefersReducedMotion() ? 1.0 : 0.0 },
        uOpacity: { value: prefersReducedMotion() ? 1.0 : 0.0 },
        uAnchorCenter: { value: new THREE.Vector2(0, 0) },
        uAnchorSize: { value: 1.6 },
        uTrail0: { value: this.trailUvs[0] },
        uTrail1: { value: this.trailUvs[1] },
        uTrail2: { value: this.trailUvs[2] },
        uTrail3: { value: this.trailUvs[3] },
        uTrailStrength: { value: this.trailStrength },
        uPointerVel: { value: this.pointerVel },
        uInteractionRadius: { value: 0.145 },
        uDisplacementStrength: { value: 0.052 },
        uSwirlStrength: { value: 0.036 },
        uAmbientStrength: { value: this.qualityManager.config.enableAmbientDrift ? 1.0 : 0.0 },
        uRimMix: { value: 0.82 },
        uTexA: { value: this.heroTexture }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.pointsMesh = new THREE.Points(this.pointsGeo, this.pointsMat);
    this.portraitGroup.add(this.pointsMesh);
  }

  async #buildMeshTypography(meshVert, meshFrag, ptVert, ptFrag) {
    const isLow = this.qualityManager.level === 'low';
    const isTwoLine = window.innerWidth < 640;
    const { meshGeo, particlesGeo, aspectRatio } = await buildTypographyGeometries({
      text: 'Ezhaar Shariff',
      twoLine: isTwoLine,
      cols: isLow ? 150 : 230,
      rows: isTwoLine ? (isLow ? 64 : 92) : isLow ? 36 : 54,
      particleTarget: isLow ? 6500 : 14500
    });

    this.textTwoLine = isTwoLine;
    this.textAspectRatio = aspectRatio;
    this.textMeshGeo = meshGeo;
    this.textParticlesGeo = particlesGeo;

    this.textMeshMat = new THREE.ShaderMaterial({
      vertexShader: meshVert,
      fragmentShader: meshFrag,
      uniforms: {
        uTime: { value: 0 },
        uAssemblyProgress: { value: prefersReducedMotion() ? 1.0 : 0.0 },
        uMeshOpacity: { value: prefersReducedMotion() ? 1.0 : 0.0 },
        uLineThickness: { value: 1.1 },
        uEnergyProgress: { value: 0.0 },
        uScrollScatter: { value: 0.0 },
        uTextCenter: { value: this.targetTextCenter.clone() },
        uTextSize: { value: this.targetTextSize.clone() },
        uTrail0: { value: this.textTrailUvs[0] },
        uTrail1: { value: this.textTrailUvs[1] },
        uTrail2: { value: this.textTrailUvs[2] },
        uTrailStrength: { value: this.textTrailStrength },
        uInteractionRadius: { value: 0.42 },
        uDisplacementStrength: { value: 0.14 }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.textParticlesMat = new THREE.ShaderMaterial({
      vertexShader: ptVert,
      fragmentShader: ptFrag,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uAssemblyProgress: { value: prefersReducedMotion() ? 1.0 : 0.0 },
        uParticleOpacity: { value: prefersReducedMotion() ? 0.9 : 0.0 },
        uScrollScatter: { value: 0.0 },
        uTextCenter: { value: this.targetTextCenter.clone() },
        uTextSize: { value: this.targetTextSize.clone() },
        uPortraitOrigin: { value: new THREE.Vector2(0, 0.2) },
        uTrail0: { value: this.textTrailUvs[0] },
        uTrail1: { value: this.textTrailUvs[1] },
        uTrail2: { value: this.textTrailUvs[2] },
        uTrailStrength: { value: this.textTrailStrength },
        uInteractionRadius: { value: 0.42 },
        uDisplacementStrength: { value: 0.18 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.textMesh = new THREE.Mesh(this.textMeshGeo, this.textMeshMat);
    this.textParticles = new THREE.Points(this.textParticlesGeo, this.textParticlesMat);
    this.textGroup.add(this.textMesh);
    this.textGroup.add(this.textParticles);
  }

  #buildSilhouetteConnections() {
    const segCount = 40;
    const verts = new Float32Array(segCount * 6);
    for (let i = 0; i < segCount; i++) {
      const a = (i / segCount) * Math.PI * 2 + (i % 3) * 0.14;
      const r1 = 0.56 + ((i * 29) % 10) * 0.025;
      const r2 = r1 + 0.08 + ((i * 17) % 7) * 0.02;
      const a2 = a + 0.22 + ((i * 11) % 5) * 0.04;
      verts[i * 6] = Math.cos(a) * r1;
      verts[i * 6 + 1] = Math.sin(a) * r1;
      verts[i * 6 + 2] = -0.15;

      verts[i * 6 + 3] = Math.cos(a2) * r2;
      verts[i * 6 + 4] = Math.sin(a2) * r2;
      verts[i * 6 + 5] = -0.28;
    }

    this.connectionGeo = new THREE.BufferGeometry();
    this.connectionGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    this.connectionMat = new THREE.LineBasicMaterial({
      color: 0xadcfe3,
      transparent: true,
      opacity: 0.08,
      depthWrite: false
    });

    this.connectionLines = new THREE.LineSegments(this.connectionGeo, this.connectionMat);
    this.portraitGroup.add(this.connectionLines);
  }

  #playCoordinatedEntrance() {
    if (prefersReducedMotion()) return;

    this._energyTween = gsap.to(this.terrainMat.uniforms.uEnergyProgress, {
      value: 1.0,
      duration: 6.5,
      ease: 'none',
      repeat: -1
    });

    this._entranceTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    this._entranceTl
      .addLabel('atmosphere')
      .to(this.atmosMat.uniforms.uAtmosOpacity, { value: 0.62, duration: 0.85 }, 'atmosphere')
      .to(this.terrainMat.uniforms.uMeshOpacity, { value: 0.38, duration: 1.05 }, 'atmosphere+=0.08')
      .addLabel('sandAssembly', 'atmosphere+=0.12')
      .to(this.pointsMat.uniforms.uOpacity, { value: 1.0, duration: 0.65 }, 'sandAssembly')
      .to(this.pointsMat.uniforms.uAssemblyProgress, { value: 1.0, duration: 1.3 }, 'sandAssembly')
      .addLabel('photographicFoundation', 'sandAssembly+=0.3')
      .to(this.surfaceMat.uniforms.uOpacity, { value: 1.0, duration: 0.85 }, 'photographicFoundation');

    if (this.textMeshMat && this.textParticlesMat) {
      this._entranceTl
        .addLabel('textAssembly', 'sandAssembly+=0.18')
        .to(this.textParticlesMat.uniforms.uParticleOpacity, { value: 0.92, duration: 0.5 }, 'textAssembly')
        .to(
          [
            this.textParticlesMat.uniforms.uAssemblyProgress,
            this.textMeshMat.uniforms.uAssemblyProgress
          ],
          { value: 1.0, duration: 1.15 },
          'textAssembly'
        )
        .addLabel('textMeshReveal', 'textAssembly+=0.42')
        .to(this.textMeshMat.uniforms.uMeshOpacity, { value: 1.0, duration: 0.85 }, 'textMeshReveal')
        .fromTo(
          this.textMeshMat.uniforms.uEnergyProgress,
          { value: 0.0 },
          { value: 1.0, duration: 1.15, ease: 'power2.inOut' },
          'textMeshReveal+=0.1'
        );
    }
  }

  #triggerTextEnergySweep() {
    if (!this.textMeshMat || prefersReducedMotion()) return;
    const now = performance.now();
    if (now - this._lastTextEnergySweep < 1400) return;
    this._lastTextEnergySweep = now;

    this._textEnergyTween?.kill();
    this._textEnergyTween = gsap.fromTo(
      this.textMeshMat.uniforms.uEnergyProgress,
      { value: 0.0 },
      { value: 1.0, duration: 1.1, ease: 'power2.inOut' }
    );
  }

  #rectToWorld(rect) {
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const fovRad = (45 * Math.PI) / 180;
    const camZ = this.camera.position.z;
    const visibleHeight = 2 * Math.tan(fovRad / 2) * camZ;
    const visibleWidth = visibleHeight * (vw / vh);

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const nx = (cx / vw) * 2 - 1;
    const ny = -(cy / vh) * 2 + 1;

    return {
      x: nx * (visibleWidth / 2),
      y: ny * (visibleHeight / 2),
      size: (rect.height / vh) * visibleHeight * 1.02,
      width: (rect.width / vw) * visibleWidth
    };
  }

  #syncAnchors(immediate = false) {
    if (this.heroAnchor && this.surfaceMat && this.pointsMat) {
      const rect = this.heroAnchor.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const world = this.#rectToWorld(rect);
        const visibleFraction = Math.min(1, Math.max(0, (rect.bottom + 40) / (rect.height + 80)));

        this.targetCenter.set(world.x, world.y);
        this.targetSize = world.size;
        this.targetOpacity = visibleFraction;
        this.targetTravel = (1 - visibleFraction) * 0.72;

        if (immediate) {
          this.surfaceMat.uniforms.uAnchorCenter.value.copy(this.targetCenter);
          this.surfaceMat.uniforms.uAnchorSize.value = this.targetSize;
          this.pointsMat.uniforms.uAnchorCenter.value.copy(this.targetCenter);
          this.pointsMat.uniforms.uAnchorSize.value = this.targetSize;
        }
      }
    }

    if (this.headlineAnchor && this.textMeshMat && this.textParticlesMat) {
      const tRect = this.headlineAnchor.getBoundingClientRect();
      if (tRect.width > 0 && tRect.height > 0) {
        const tWorld = this.#rectToWorld(tRect);
        const meshHeight = tWorld.width / this.textAspectRatio;
        this.targetTextCenter.set(tWorld.x, tWorld.y);
        this.targetTextSize.set(tWorld.width * 1.12, meshHeight * 1.12);

        const textVis = Math.min(1, Math.max(0, (tRect.bottom + 30) / (tRect.height + 90)));
        this.targetTextScatter = 1 - textVis;

        if (immediate) {
          this.textMeshMat.uniforms.uTextCenter.value.copy(this.targetTextCenter);
          this.textMeshMat.uniforms.uTextSize.value.copy(this.targetTextSize);
          this.textParticlesMat.uniforms.uTextCenter.value.copy(this.targetTextCenter);
          this.textParticlesMat.uniforms.uTextSize.value.copy(this.targetTextSize);
        }
      }
    }
  }

  setChapter() {
    this.#syncAnchors(false);
  }

  #applyQuality(config) {
    if (!this.renderer || !this.pointsGeo || !this.pointsMat) return;
    const dpr = Math.min(window.devicePixelRatio || 1, config.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.pointsMat.uniforms.uPixelRatio.value = dpr;
    this.pointsMat.uniforms.uPointScale.value = config.pointSizeScale;
    this.pointsMat.uniforms.uAmbientStrength.value =
      config.enableAmbientDrift && !prefersReducedMotion() ? 1 : 0;

    if (this.textParticlesMat) {
      this.textParticlesMat.uniforms.uPixelRatio.value = dpr;
    }

    const totalPoints = this.pointsGeo.attributes.position.count;
    this.pointsGeo.setDrawRange(0, Math.floor(totalPoints * config.particleRatio));

    if (this.atmosGeo) {
      this.atmosGeo.setDrawRange(
        0,
        Math.min(config.atmosCount, this.atmosGeo.attributes.position.count)
      );
    }
  }

  #bindEvents() {
    const onResize = async () => {
      if (!this.renderer || !this.camera) return;
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);

      const shouldTwoLine = w < 640;
      if (this.textMesh && this.textParticles && shouldTwoLine !== this.textTwoLine) {
        this.textTwoLine = shouldTwoLine;
        const isLow = this.qualityManager.level === 'low';
        const { meshGeo, particlesGeo, aspectRatio } = await buildTypographyGeometries({
          text: 'Ezhaar Shariff',
          twoLine: shouldTwoLine,
          cols: isLow ? 150 : 230,
          rows: shouldTwoLine ? (isLow ? 64 : 92) : isLow ? 36 : 54,
          particleTarget: isLow ? 6500 : 14500
        });
        if (!this.isDisposed && this.textMesh && this.textParticles) {
          this.textAspectRatio = aspectRatio;
          this.textMeshGeo?.dispose();
          this.textParticlesGeo?.dispose();
          this.textMeshGeo = meshGeo;
          this.textParticlesGeo = particlesGeo;
          this.textMesh.geometry = meshGeo;
          this.textParticles.geometry = particlesGeo;
        }
      }

      this.#syncAnchors(true);
    };

    const onPointerMove = (e) => {
      if (window.matchMedia('(pointer: coarse)').matches) return;

      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      this.pointerTarget.set(nx, ny);

      if (prefersReducedMotion()) return;
      const now = performance.now();

      // 1. Portrait sand pointer wake
      if (this.heroAnchor) {
        const rect = this.heroAnchor.getBoundingClientRect();
        const u = (e.clientX - rect.left) / Math.max(1, rect.width);
        const v = 1.0 - (e.clientY - rect.top) / Math.max(1, rect.height);
        const inside = u >= -0.06 && u <= 1.06 && v >= -0.06 && v <= 1.06 && rect.bottom > 0;
        this.isPointerOverPortrait = inside;

        if (inside) {
          const cu = Math.min(1, Math.max(0, u));
          const cv = Math.min(1, Math.max(0, v));
          this.pointerVel.set(
            Math.max(-0.15, Math.min(0.15, cu - this.prevLocalUv.x)),
            Math.max(-0.15, Math.min(0.15, cv - this.prevLocalUv.y))
          );
          this.prevLocalUv.set(cu, cv);

          if (now - this._lastTrailPush > 45) {
            this.trailUvs[3].copy(this.trailUvs[2]);
            this.trailUvs[2].copy(this.trailUvs[1]);
            this.trailUvs[1].copy(this.trailUvs[0]);
            this.trailStrength.w = this.trailStrength.z;
            this.trailStrength.z = this.trailStrength.y;
            this.trailStrength.y = this.trailStrength.x;
            this._lastTrailPush = now;
          }
          this.trailUvs[0].set(cu, cv);
          this.trailStrength.x = 1.0;
        }
      }

      // 2. Mesh typography pointer wake + occasional energy sweep
      if (this.headlineAnchor && this.textMeshMat) {
        const tRect = this.headlineAnchor.getBoundingClientRect();
        const tu = (e.clientX - tRect.left) / Math.max(1, tRect.width);
        const tv = 1.0 - (e.clientY - tRect.top) / Math.max(1, tRect.height);
        const insideText = tu >= -0.04 && tu <= 1.04 && tv >= -0.25 && tv <= 1.25 && tRect.bottom > 0;
        this.isPointerOverText = insideText;

        if (insideText) {
          const ctu = Math.min(1, Math.max(0, tu));
          const ctv = Math.min(1, Math.max(0, tv));
          if (now - this._lastTextTrailPush > 45) {
            this.textTrailUvs[2].copy(this.textTrailUvs[1]);
            this.textTrailUvs[1].copy(this.textTrailUvs[0]);
            this.textTrailStrength.z = this.textTrailStrength.y;
            this.textTrailStrength.y = this.textTrailStrength.x;
            this._lastTextTrailPush = now;
          }
          this.textTrailUvs[0].set(ctu, ctv);
          this.textTrailStrength.x = 1.0;
          this.#triggerTextEnergySweep();
        }
      }
    };

    const onPointerLeave = () => {
      this.pointerTarget.set(99, 99);
      this.isPointerOverPortrait = false;
      this.isPointerOverText = false;
    };

    const onVisibility = () => {
      this.isPaused = document.hidden;
      if (!this.isPaused) this._lastTime = performance.now();
    };

    const onContextLost = (e) => {
      e.preventDefault();
      this.isPaused = true;
      document.body.classList.remove('has-webgl-portrait', 'has-webgl-text');
    };

    const onContextRestored = () => {
      this.isPaused = false;
      document.body.classList.add('has-webgl-portrait');
      if (this.textMesh) document.body.classList.add('has-webgl-text');
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    this.renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    this._listeners = [
      [window, 'resize', onResize],
      [window, 'pointermove', onPointerMove],
      [window, 'pointerleave', onPointerLeave],
      [document, 'visibilitychange', onVisibility],
      [this.renderer.domElement, 'webglcontextlost', onContextLost],
      [this.renderer.domElement, 'webglcontextrestored', onContextRestored]
    ];
  }

  #startLoop() {
    this._tickerCb = () => {
      if (this.isPaused || this.isDisposed || !this.renderer) return;
      const now = performance.now();
      const deltaMs = now - this._lastTime;
      this._lastTime = now;

      this.qualityManager.recordFrameDelta(deltaMs);
      this.#syncAnchors(false);

      const dt = Math.min(deltaMs * 0.001, 0.05);
      const scrollRatio = Math.min(
        1,
        Math.max(
          0,
          window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        )
      );

      this.pointer.lerp(this.pointerTarget, 0.08);

      const decay = Math.exp(-dt * 2.8);
      this.trailStrength.x *= this.isPointerOverPortrait ? Math.exp(-dt * 1.15) : decay;
      this.trailStrength.y *= decay;
      this.trailStrength.z *= decay;
      this.trailStrength.w *= decay;
      this.pointerVel.multiplyScalar(Math.exp(-dt * 7.5));

      this.textTrailStrength.x *= this.isPointerOverText ? Math.exp(-dt * 1.4) : decay;
      this.textTrailStrength.y *= decay;
      this.textTrailStrength.z *= decay;

      // Sync portrait sand system
      this.surfaceMat.uniforms.uAnchorCenter.value.lerp(this.targetCenter, 0.3);
      this.surfaceMat.uniforms.uAnchorSize.value +=
        (this.targetSize - this.surfaceMat.uniforms.uAnchorSize.value) * 0.3;
      this.surfaceMat.uniforms.uTime.value += dt;

      this.pointsMat.uniforms.uAnchorCenter.value.copy(this.surfaceMat.uniforms.uAnchorCenter.value);
      this.pointsMat.uniforms.uAnchorSize.value = this.surfaceMat.uniforms.uAnchorSize.value;
      this.pointsMat.uniforms.uTime.value += dt;

      if (this._entranceTl && !this._entranceTl.isActive()) {
        this.surfaceMat.uniforms.uOpacity.value +=
          (this.targetOpacity - this.surfaceMat.uniforms.uOpacity.value) * 0.18;
        this.surfaceMat.uniforms.uTravel.value +=
          (this.targetTravel - this.surfaceMat.uniforms.uTravel.value) * 0.16;

        this.pointsMat.uniforms.uOpacity.value = this.surfaceMat.uniforms.uOpacity.value;
        this.pointsMat.uniforms.uTravel.value = this.surfaceMat.uniforms.uTravel.value;
      }

      // Sync 3D computational mesh typography
      if (this.textMeshMat && this.textParticlesMat) {
        this.textMeshMat.uniforms.uTextCenter.value.lerp(this.targetTextCenter, 0.3);
        this.textMeshMat.uniforms.uTextSize.value.lerp(this.targetTextSize, 0.3);
        this.textMeshMat.uniforms.uTime.value += dt;

        this.textParticlesMat.uniforms.uTextCenter.value.copy(this.textMeshMat.uniforms.uTextCenter.value);
        this.textParticlesMat.uniforms.uTextSize.value.copy(this.textMeshMat.uniforms.uTextSize.value);
        this.textParticlesMat.uniforms.uPortraitOrigin.value.set(
          this.surfaceMat.uniforms.uAnchorCenter.value.x,
          this.surfaceMat.uniforms.uAnchorCenter.value.y - this.surfaceMat.uniforms.uAnchorSize.value * 0.32
        );
        this.textParticlesMat.uniforms.uTime.value += dt;

        if (this._entranceTl && !this._entranceTl.isActive()) {
          this.textMeshMat.uniforms.uScrollScatter.value +=
            (this.targetTextScatter - this.textMeshMat.uniforms.uScrollScatter.value) * 0.16;
          this.textParticlesMat.uniforms.uScrollScatter.value =
            this.textMeshMat.uniforms.uScrollScatter.value;
        }
      }

      if (this.connectionLines) {
        this.connectionLines.position.set(
          this.surfaceMat.uniforms.uAnchorCenter.value.x,
          this.surfaceMat.uniforms.uAnchorCenter.value.y,
          0
        );
        const s = this.surfaceMat.uniforms.uAnchorSize.value * 0.92;
        this.connectionLines.scale.set(s, s, 1);
        this.connectionLines.rotation.z += dt * 0.03;
        this.connectionMat.opacity = 0.08 * this.surfaceMat.uniforms.uOpacity.value;
      }

      const scrollBoost = this.smoothScroll ? Math.abs(this.smoothScroll.smoothedVelocity) * 0.25 : 0;
      this.terrainMat.uniforms.uTime.value += dt * (1 + scrollBoost);
      this.terrainMat.uniforms.uScrollProgress.value = scrollRatio;
      this.terrainMat.uniforms.uWaveAmplitude.value = 0.44 + scrollBoost * 0.16;
      this.atmosMat.uniforms.uTime.value += dt * (1 + scrollBoost * 0.6);
      this.atmosMat.uniforms.uScrollProgress.value = scrollRatio;

      const targetCamX = this.pointer.x > 10 ? 0 : this.pointer.x * 0.12;
      const targetCamY = this.pointer.y > 10 ? 0 : this.pointer.y * 0.07;
      this.camera.position.x += (targetCamX - this.camera.position.x) * 0.05;
      this.camera.position.y += (targetCamY - this.camera.position.y) * 0.05;
      this.camera.lookAt(0, 0, 0);

      this.renderer.render(this.scene, this.camera);
    };

    gsap.ticker.add(this._tickerCb);
  }

  destroy() {
    this.isDisposed = true;
    document.body.classList.remove('has-webgl-portrait', 'has-webgl-text');

    this._entranceTl?.kill();
    this._energyTween?.kill();
    this._textEnergyTween?.kill();

    if (this._tickerCb) {
      gsap.ticker.remove(this._tickerCb);
      this._tickerCb = null;
    }

    this._unsubscribeQuality?.();
    this._listeners.forEach(([target, evt, fn]) => target.removeEventListener(evt, fn));
    this._listeners = [];

    this.heroTexture?.dispose();
    this.surfaceGeo?.dispose();
    this.surfaceMat?.dispose();
    this.pointsGeo?.dispose();
    this.pointsMat?.dispose();
    this.textMeshGeo?.dispose();
    this.textMeshMat?.dispose();
    this.textParticlesGeo?.dispose();
    this.textParticlesMat?.dispose();
    this.terrainGeo?.dispose();
    this.terrainMat?.dispose();
    this.atmosGeo?.dispose();
    this.atmosMat?.dispose();
    this.connectionGeo?.dispose();
    this.connectionMat?.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement?.remove();
    }
    this.scene = null;
    this.camera = null;
    this.renderer = null;
  }
}
