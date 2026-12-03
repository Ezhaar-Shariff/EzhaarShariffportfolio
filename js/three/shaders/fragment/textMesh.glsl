precision highp float;

uniform float uTime;
uniform float uMeshOpacity;
uniform float uLineThickness;
uniform float uEnergyProgress;
uniform float uScrollScatter;

varying vec3 vBarycentric;
varying vec2 vGlyphUv;
varying float vSeed;
varying float vEdge;
varying float vEnergyHeat;

void main() {
  // Anti-aliased barycentric wireframe edges via screen-space derivatives
  vec3 d = fwidth(vBarycentric);
  vec3 a3 = smoothstep(vec3(0.0), d * uLineThickness, vBarycentric);
  float wire = 1.0 - min(min(a3.x, a3.y), a3.z);

  vec3 carbonGrey = vec3(0.161, 0.173, 0.196);
  vec3 titaniumSilver = vec3(0.690, 0.702, 0.722);
  vec3 boneWhite = vec3(0.945, 0.941, 0.922);
  vec3 iceBlue = vec3(0.678, 0.812, 0.890);
  vec3 signalOrange = vec3(1.000, 0.388, 0.200);

  // Subtle directional silver highlight across letters ("Shariff" carries cool Ice Blue tint)
  float isSurname = smoothstep(0.45, 0.54, vGlyphUv.x);
  vec3 baseFill = mix(carbonGrey * 1.15, titaniumSilver * 0.52, 0.55 + 0.45 * sin(vGlyphUv.y * 3.14159));
  baseFill = mix(baseFill, iceBlue * 0.48, isSurname * 0.52);

  // Crisp illuminated computational mesh lines & vertices
  vec3 wireColor = mix(titaniumSilver, boneWhite, 0.45 + vEdge * 0.55);
  wireColor = mix(wireColor, iceBlue, isSurname * 0.45);

  // Restrained traveling energy pulse across the typography
  float wavePos = fract(uEnergyProgress);
  float waveDist = abs(vGlyphUv.x - wavePos);
  float energyWave = smoothstep(0.12, 0.0, waveDist) * smoothstep(0.0, 0.1, uEnergyProgress) * smoothstep(1.0, 0.88, uEnergyProgress);

  float accentMix = clamp(vEnergyHeat * 0.85 + energyWave * 0.7, 0.0, 1.0);
  wireColor = mix(wireColor, signalOrange, accentMix * 0.85);

  vec3 finalColor = mix(baseFill, wireColor, clamp(wire * 0.9 + vEdge * 0.35 + accentMix * 0.45, 0.0, 1.0));
  float alpha = mix(0.76, 0.98, wire + vEdge * 0.4) * uMeshOpacity * (1.0 - smoothstep(0.25, 0.95, uScrollScatter));

  if (alpha < 0.015) discard;
  gl_FragColor = vec4(finalColor, alpha);
}
