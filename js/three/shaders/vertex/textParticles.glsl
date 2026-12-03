uniform float uTime;
uniform float uPixelRatio;
uniform float uAssemblyProgress;
uniform float uParticleOpacity;
uniform float uScrollScatter;
uniform vec2 uTextCenter;
uniform vec2 uTextSize;
uniform vec2 uPortraitOrigin;
uniform vec2 uTrail0;
uniform vec2 uTrail1;
uniform vec2 uTrail2;
uniform vec4 uTrailStrength;
uniform float uInteractionRadius;
uniform float uDisplacementStrength;

attribute vec2 aGlyphUv;
attribute float aSeed;
attribute float aEdge;

varying float vSeed;
varying float vEdge;
varying float vHeat;
varying float vIsSurname;

vec3 computeSandSpread(vec2 uv, vec2 trailUv, float strength, float seed) {
  if (strength <= 0.001) return vec3(0.0);
  vec2 delta = (uv - trailUv) * vec2(4.2, 1.0);
  float dist = length(delta);
  float falloff = smoothstep(uInteractionRadius, 0.0, dist);
  if (falloff <= 0.001) return vec3(0.0);

  float f = falloff * falloff * strength;
  vec2 dir = dist > 0.0005 ? normalize(delta) : vec2(cos(seed * 6.28), sin(seed * 6.28));
  vec2 tangent = vec2(-dir.y, dir.x) * (seed > 0.5 ? 1.0 : -1.0);

  return vec3(
    (dir.x * 0.45 + tangent.x * 0.55) * uDisplacementStrength * f,
    (dir.y * 0.75 + tangent.y * 0.55) * uDisplacementStrength * f,
    f * (0.18 + seed * 0.16)
  );
}

void main() {
  vSeed = aSeed;
  vEdge = aEdge;
  vIsSurname = smoothstep(0.45, 0.54, aGlyphUv.x);

  vec2 centered = aGlyphUv - 0.5;
  vec3 restPos = vec3(
    centered.x * uTextSize.x + uTextCenter.x,
    centered.y * uTextSize.y + uTextCenter.y,
    0.095 + aEdge * 0.03
  );

  // Subtle formation from scattered particles & lower portrait silhouette continuity
  float scatterAngle = aSeed * 6.28318 + centered.x * 7.0;
  vec3 portraitDrop = mix(
    vec3(cos(scatterAngle) * 0.55, sin(scatterAngle) * 0.35 - 0.18, (aSeed - 0.5) * 0.9),
    vec3(uPortraitOrigin.x - restPos.x, uPortraitOrigin.y - restPos.y, 0.25),
    step(0.84, aSeed)
  );
  vec3 assembled = mix(restPos + portraitDrop, restPos, uAssemblyProgress);

  // Localized cursor dispersion
  vec3 disp = vec3(0.0);
  disp += computeSandSpread(aGlyphUv, uTrail0, uTrailStrength.x, aSeed);
  disp += computeSandSpread(aGlyphUv, uTrail1, uTrailStrength.y * 0.65, aSeed);
  disp += computeSandSpread(aGlyphUv, uTrail2, uTrailStrength.z * 0.35, aSeed);

  // Scroll dispersion into background computational environment
  vec3 scrollBurst = vec3(
    cos(scatterAngle) * 0.95,
    sin(scatterAngle) * 0.65 + 0.35,
    (aSeed - 0.5) * 1.4
  ) * uScrollScatter;

  vec3 pos = assembled + vec3(disp.x * uTextSize.x * 0.22, disp.y * uTextSize.y * 1.15, disp.z) + scrollBurst;
  pos.z += sin(uTime * 0.8 + aSeed * 19.0) * 0.008;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

  vHeat = clamp(length(disp) * 5.0, 0.0, 1.0);
  float sizeScale = clamp(uTextSize.y * 1.35, 0.52, 1.0);
  float basePt = mix(0.85, 1.75, aEdge * 0.65 + aSeed * 0.35) * sizeScale;
  gl_PointSize = clamp((basePt + vHeat * 1.1) * uPixelRatio, 0.85, 3.2);
}
