uniform float uTime;
uniform float uAssemblyProgress;
uniform float uScrollScatter;
uniform vec2 uTextCenter;
uniform vec2 uTextSize;
uniform vec2 uTrail0;
uniform vec2 uTrail1;
uniform vec2 uTrail2;
uniform vec4 uTrailStrength;
uniform float uInteractionRadius;
uniform float uDisplacementStrength;

attribute vec2 aGlyphUv;
attribute vec3 aBarycentric;
attribute float aSeed;
attribute float aEdge;

varying vec3 vBarycentric;
varying vec2 vGlyphUv;
varying float vSeed;
varying float vEdge;
varying float vEnergyHeat;

vec3 computeLocalRipple(vec2 uv, vec2 trailUv, float strength, float seed) {
  if (strength <= 0.001) return vec3(0.0);
  // Aspect-corrected distance over wide text banner (~4.4 : 1)
  vec2 delta = (uv - trailUv) * vec2(4.2, 1.0);
  float dist = length(delta);
  float falloff = smoothstep(uInteractionRadius, 0.0, dist);
  if (falloff <= 0.001) return vec3(0.0);

  float f = falloff * falloff * strength;
  vec2 dir = dist > 0.0005 ? normalize(delta) : vec2(cos(seed * 6.28), sin(seed * 6.28));
  vec2 tangent = vec2(-dir.y, dir.x);
  float wave = sin(dist * 26.0 - uTime * 5.0 + seed * 12.0) * 0.45 + 0.55;

  return vec3(
    (dir.x * 0.25 + tangent.x * 0.4) * uDisplacementStrength * f,
    (dir.y + tangent.y * 0.4) * uDisplacementStrength * f,
    f * (0.14 + wave * 0.1)
  );
}

void main() {
  vBarycentric = aBarycentric;
  vGlyphUv = aGlyphUv;
  vSeed = aSeed;
  vEdge = aEdge;

  vec2 centered = aGlyphUv - 0.5;
  vec3 restPos = vec3(
    centered.x * uTextSize.x + uTextCenter.x,
    centered.y * uTextSize.y + uTextCenter.y,
    0.04 + (1.0 - aEdge) * 0.045
  );

  // Subtle organic metallic wave across letter surface
  restPos.z += sin(aGlyphUv.x * 12.0 + uTime * 0.85 + aSeed * 3.0) * 0.012;

  // Localized cursor ripple & subtle geometric stretch
  vec3 ripple = vec3(0.0);
  ripple += computeLocalRipple(aGlyphUv, uTrail0, uTrailStrength.x, aSeed);
  ripple += computeLocalRipple(aGlyphUv, uTrail1, uTrailStrength.y * 0.65, aSeed);
  ripple += computeLocalRipple(aGlyphUv, uTrail2, uTrailStrength.z * 0.35, aSeed);

  // Scroll-driven abstraction & separation
  float scrollAngle = aSeed * 6.28318 + aGlyphUv.x * 5.0;
  vec3 scrollDisp = vec3(
    cos(scrollAngle) * 0.35,
    sin(scrollAngle) * 0.25 + 0.15,
    (aSeed - 0.5) * 0.8
  ) * uScrollScatter;

  // Assembly scale/depth settle
  float assembleZ = (1.0 - uAssemblyProgress) * ((aSeed - 0.5) * 0.75);

  vec3 pos = restPos + vec3(ripple.x * uTextSize.x * 0.18, ripple.y * uTextSize.y, ripple.z) + scrollDisp;
  pos.z += assembleZ;

  vEnergyHeat = clamp(length(ripple) * 6.0, 0.0, 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
