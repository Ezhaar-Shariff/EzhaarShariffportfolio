uniform float uTime;
uniform vec2 uPointer;
uniform float uScrollProgress;
uniform float uWaveAmplitude;
uniform float uWaveFrequency;
uniform float uNoiseStrength;

attribute vec3 aBarycentric;

varying vec3 vBarycentric;
varying vec2 vUv;
varying float vElevation;
varying float vWorldDist;

// Compact 2D hash & smooth value noise for organic mathematical fabric
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vBarycentric = aBarycentric;
  vUv = uv;

  vec3 pos = position;

  // Sculptural layered wave topology + FBM organic curvature
  float wave1 = sin(pos.x * uWaveFrequency + uTime * 0.28 + uScrollProgress * 3.1) * cos(pos.y * uWaveFrequency * 0.85 - uTime * 0.22);
  float wave2 = sin((pos.x + pos.y) * uWaveFrequency * 0.65 - uTime * 0.19);
  float noiseDisp = (fbm(pos.xy * 0.55 + vec2(uTime * 0.06, uScrollProgress * 0.8)) - 0.5) * uNoiseStrength;

  float elevation = (wave1 * 0.65 + wave2 * 0.35) * uWaveAmplitude + noiseDisp;

  // Subtle pointer-responsive distortion on background mesh
  if (uPointer.x < 5.0) {
    float pDist = distance(uv * 2.0 - 1.0, uPointer);
    elevation += smoothstep(0.65, 0.0, pDist) * 0.28;
  }

  pos.z += elevation;
  vElevation = elevation;

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  vWorldDist = -mvPos.z;
  gl_Position = projectionMatrix * mvPos;
}
