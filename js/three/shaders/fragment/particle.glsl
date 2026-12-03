precision highp float;

uniform float uTravel;
uniform float uOpacity;
uniform float uRimMix;

varying vec2 vUv;
varying float vLum;
varying float vEdge;
varying float vSeed;
varying float vRadialFade;
varying float vDisplaced;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);

  // Irregular organic sand grain boundary (subtle angular asymmetry via seed)
  float angle = atan(c.y, c.x) + vSeed * 6.28318;
  float grainShape = length(c) + sin(angle * 3.0) * 0.065;
  if (grainShape > 0.48) discard;

  float grainAlpha = 1.0 - smoothstep(0.18, 0.48, grainShape);
  float activeMask = smoothstep(0.03, 0.16, vLum + vEdge * 0.4);

  vec3 charcoal = vec3(0.16, 0.17, 0.19);
  vec3 silver = vec3(0.70, 0.71, 0.74);
  vec3 boneWhite = vec3(0.95, 0.945, 0.925);
  vec3 iceBlue = vec3(0.678, 0.812, 0.890);
  vec3 signalRim = vec3(1.0, 0.388, 0.2);

  // Tactile charcoal-silver-bone sand grain tone variation
  vec3 sandColor = mix(charcoal, silver, smoothstep(0.08, 0.62, vLum));
  sandColor = mix(sandColor, boneWhite, smoothstep(0.60, 0.95, vLum) * (0.78 + vSeed * 0.22));
  sandColor = mix(sandColor, iceBlue, vDisplaced * 0.28 + uTravel * 0.32);

  // Warm Signal Orange rim highlights concentrated on outer silhouette edges
  float outerRim = smoothstep(0.22, 0.44, length(vUv - 0.5)) * vEdge;
  sandColor = mix(sandColor, signalRim, clamp(outerRim * uRimMix, 0.0, 0.72));

  float alpha = grainAlpha * activeMask * mix(0.28, 0.92, vLum * 0.78 + vEdge * 0.35 + vDisplaced * 0.35) * vRadialFade * uOpacity;
  if (alpha < 0.015) discard;

  gl_FragColor = vec4(sandColor, alpha);
}
