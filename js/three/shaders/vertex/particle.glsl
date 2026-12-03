uniform float uTime;
uniform float uPixelRatio;
uniform float uPointScale;
uniform float uTravel;
uniform float uAssemblyProgress;
uniform float uOpacity;
uniform vec2 uAnchorCenter;
uniform float uAnchorSize;

// Multi-tap pointer wake in portrait UV space [0..1] for localized sand physics
uniform vec2 uTrail0;
uniform vec2 uTrail1;
uniform vec2 uTrail2;
uniform vec2 uTrail3;
uniform vec4 uTrailStrength;
uniform vec2 uPointerVel;
uniform float uInteractionRadius;
uniform float uDisplacementStrength;
uniform float uSwirlStrength;
uniform float uAmbientStrength;
uniform sampler2D uTexA;

attribute vec2 aGridUv;
attribute float aSeed;
attribute float aSizeVar;

varying vec2 vUv;
varying float vLum;
varying float vEdge;
varying float vSeed;
varying float vRadialFade;
varying float vDisplaced;

float sampleLum(sampler2D tex, vec2 uv) {
  vec3 c = texture2D(tex, uv).rgb;
  return dot(c, vec3(0.299, 0.587, 0.114));
}

vec3 computeTrailDisplacement(vec2 uv, vec2 trailUv, float strength, float seed, float protection) {
  if (strength <= 0.001) return vec3(0.0);

  vec2 delta = uv - trailUv;
  float dist = length(delta);
  float falloff = smoothstep(uInteractionRadius, 0.0, dist);
  if (falloff <= 0.001) return vec3(0.0);

  float force = falloff * falloff * strength * protection;
  vec2 dir = dist > 0.0005 ? delta / dist : vec2(cos(seed * 6.28318), sin(seed * 6.28318));

  // Tangential swirl perpendicular to radial vector + subtle curl turbulence
  vec2 tangent = vec2(-dir.y, dir.x) * (seed > 0.5 ? 1.0 : -1.0);
  float swirlWave = sin(uTime * 3.5 + seed * 18.0);
  vec2 flow = dir * uDisplacementStrength * (0.7 + seed * 0.65)
            + tangent * uSwirlStrength * (0.6 + swirlWave * 0.4)
            + uPointerVel * 0.14;

  float liftZ = force * (0.24 + seed * 0.22);
  return vec3(flow * force, liftZ);
}

void main() {
  vUv = aGridUv;

  float lum = sampleLum(uTexA, aGridUv);

  float stepUv = 0.004;
  float lx = sampleLum(uTexA, clamp(aGridUv + vec2(stepUv, 0.0), 0.0, 1.0));
  float ly = sampleLum(uTexA, clamp(aGridUv + vec2(0.0, stepUv), 0.0, 1.0));
  float edge = clamp((abs(lum - lx) + abs(lum - ly)) * 6.0, 0.0, 1.0);

  vec2 centered = aGridUv - 0.5;
  float radial = max(0.0, 1.0 - length(centered * vec2(1.12, 0.94)) * 1.65);
  float depthZ = lum * 0.18 + radial * 0.22 + 0.012;

  // Immutable rest position in scene space
  vec3 restPos = vec3(
    centered.x * uAnchorSize + uAnchorCenter.x,
    centered.y * uAnchorSize + uAnchorCenter.y,
    depthZ
  );

  // Subtle facial structure protection over eyes/nose bridge so anatomy never tears
  float eyeZone = length((aGridUv - vec2(0.5, 0.56)) * vec2(1.15, 1.65));
  float protection = mix(0.28, 1.0, smoothstep(0.06, 0.26, eyeZone));

  // Localized granular sand displacement across trailing pointer wake
  vec3 sandDisp = vec3(0.0);
  sandDisp += computeTrailDisplacement(aGridUv, uTrail0, uTrailStrength.x, aSeed, protection);
  sandDisp += computeTrailDisplacement(aGridUv, uTrail1, uTrailStrength.y * 0.72, aSeed, protection);
  sandDisp += computeTrailDisplacement(aGridUv, uTrail2, uTrailStrength.z * 0.48, aSeed, protection);
  sandDisp += computeTrailDisplacement(aGridUv, uTrail3, uTrailStrength.w * 0.28, aSeed, protection);

  vec3 pos = restPos + vec3(sandDisp.xy * uAnchorSize, sandDisp.z);

  // Entrance assembly scatter -> rest position
  float scatterAngle = aSeed * 6.28318 + centered.x * 4.0;
  vec3 scatterOffset = vec3(
    cos(scatterAngle) * (0.45 + aSeed * 0.45),
    sin(scatterAngle) * (0.35 + aSeed * 0.35),
    (aSeed - 0.5) * 0.9
  ) * (1.0 - uAssemblyProgress);
  pos += scatterOffset;

  // Outer silhouette atmospheric sand drift + scroll dispersion
  float outerBand = smoothstep(0.27, 0.48, length(centered));
  float disperse = outerBand * (0.032 + uTravel * 0.55);
  pos.x += cos(aSeed * 6.28318 + uTime * 0.35) * disperse;
  pos.y += sin(aSeed * 6.28318 + uTime * 0.32) * disperse;
  pos.z += sin(aSeed * 19.0 + uTime * 0.6) * uTravel * 0.75;

  // Extremely restrained ambient shimmer
  pos.z += sin(uTime * 0.65 + aSeed * 21.0) * 0.008 * uAmbientStrength;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

  // Microscopic irregular sand grain sizes
  float liftedLum = pow(clamp(lum, 0.0, 1.0), 0.85);
  float dispBoost = clamp(length(sandDisp) * 4.5, 0.0, 1.0);
  float baseGrain = mix(0.85, 2.05, liftedLum * 0.72 + edge * 0.28) * aSizeVar;
  float sizeScale = clamp(uAnchorSize * 0.55, 0.65, 0.95);
  gl_PointSize = clamp((baseGrain + dispBoost * 1.1) * sizeScale * uPointScale * uPixelRatio, 0.9, 4.2);

  vLum = liftedLum;
  vEdge = edge;
  vSeed = aSeed;
  vDisplaced = dispBoost;

  float rDist = length(centered * vec2(1.05, 0.94));
  vRadialFade = (1.0 - smoothstep(0.36, 0.53, rDist)) * smoothstep(-0.5, -0.22, centered.y);
}
