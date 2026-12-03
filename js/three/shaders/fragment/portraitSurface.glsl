precision highp float;

uniform float uTravel;
uniform float uOpacity;
uniform float uRimMix;
uniform sampler2D uTexA;

varying vec2 vUv;
varying float vLum;
varying float vRadial;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec3 texCol = texture2D(uTexA, vUv).rgb;
  float lum = dot(texCol, vec3(0.299, 0.587, 0.114));

  // Local edge/contrast detection for micro-facial details & silhouette rim
  float px = 1.0 / 640.0;
  float lx = dot(texture2D(uTexA, clamp(vUv + vec2(px, 0.0), 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114));
  float ly = dot(texture2D(uTexA, clamp(vUv + vec2(0.0, px), 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114));
  float edge = clamp((abs(lum - lx) + abs(lum - ly)) * 6.5, 0.0, 1.0);

  // Fine organic sand micro-texture integrated into photographic surface (no triangular grid)
  float microSand = hash12(floor(vUv * 540.0)) * 0.14 - 0.07;
  float detailLum = clamp(pow(clamp(lum * 0.98, 0.0, 1.0), 1.02) + microSand * (0.4 + edge * 0.6), 0.0, 1.0);

  vec3 darkSand = vec3(0.031, 0.035, 0.043);
  vec3 charcoalSand = vec3(0.16, 0.17, 0.195);
  vec3 silverSand = vec3(0.66, 0.67, 0.70);
  vec3 boneSand = vec3(0.945, 0.941, 0.922);
  vec3 signalRim = vec3(1.0, 0.388, 0.2);

  vec3 monoPortrait = mix(darkSand, charcoalSand, smoothstep(0.02, 0.28, detailLum));
  monoPortrait = mix(monoPortrait, silverSand, smoothstep(0.24, 0.72, detailLum));
  monoPortrait = mix(monoPortrait, boneSand, smoothstep(0.68, 0.99, detailLum));

  // Restrained warm Signal Orange rim light along head & shoulder edges
  vec2 c = vUv - 0.5;
  float silhouetteRing = smoothstep(0.20, 0.44, length(c * vec2(1.08, 0.94)));
  float warmRim = silhouetteRing * edge * (0.42 + smoothstep(0.12, 0.55, lum));
  monoPortrait = mix(monoPortrait, signalRim, clamp(warmRim * uRimMix, 0.0, 0.68));

  // Protect eye/nose/lip micro-details at ~70% photographic foundation weight while sand swirls above
  float ovalMask = 1.0 - smoothstep(0.35, 0.52, length(c * vec2(1.04, 0.94)));
  float bottomFade = smoothstep(-0.5, -0.22, c.y);
  float alpha = ovalMask * bottomFade * smoothstep(0.02, 0.12, detailLum + edge * 0.45);
  alpha *= 0.72 * (1.0 - smoothstep(0.08, 0.62, uTravel)) * uOpacity;

  if (alpha < 0.012) discard;
  gl_FragColor = vec4(monoPortrait, alpha);
}
