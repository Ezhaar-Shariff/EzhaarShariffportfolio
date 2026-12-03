precision highp float;

uniform float uProgress;
uniform float uTime;
uniform vec2 uResolution;

varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.12);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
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
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 aspectUv = vUv;
  aspectUv.x *= uResolution.x / max(uResolution.y, 1.0);

  // Organic computational sand-dissolve field across page navigation
  float n = fbm(aspectUv * 3.4 + vec2(uTime * 0.15, -uTime * 0.1));
  float sweep = vUv.y * 0.45 + n * 0.55;

  float threshold = uProgress * 1.18 - 0.08;
  float curtainMask = smoothstep(threshold - 0.08, threshold + 0.02, sweep);
  float fill = 1.0 - curtainMask;

  // Leading glowing mesh edge in Signal Orange & Ice Blue
  float edgeBand = smoothstep(0.0, 0.06, abs(sweep - threshold));
  float rim = (1.0 - edgeBand) * step(0.02, uProgress) * step(uProgress, 0.98);

  vec3 voidBlack = vec3(0.031, 0.035, 0.043);
  vec3 signalOrange = vec3(1.0, 0.388, 0.2);
  vec3 iceBlue = vec3(0.678, 0.812, 0.890);

  // Subtle computational wireframe grid inside transition curtain
  vec2 grid = abs(fract(aspectUv * 22.0) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.045, min(grid.x, grid.y));

  vec3 color = mix(voidBlack, iceBlue * 0.25, line * 0.45);
  color = mix(color, signalOrange, rim * 0.9);

  float alpha = clamp(fill + rim * 0.65, 0.0, 1.0);
  if (alpha < 0.01) discard;

  gl_FragColor = vec4(color, alpha);
}
