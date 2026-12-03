precision highp float;

uniform float uParticleOpacity;
uniform float uEnergyProgress;
uniform float uScrollScatter;

varying float vSeed;
varying float vEdge;
varying float vHeat;
varying float vIsSurname;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float d = length(c);
  if (d > 0.5) discard;

  float soft = 1.0 - smoothstep(0.16, 0.5, d);

  vec3 silver = vec3(0.690, 0.702, 0.722);
  vec3 bone = vec3(0.945, 0.941, 0.922);
  vec3 iceBlue = vec3(0.678, 0.812, 0.890);
  vec3 signalOrange = vec3(1.000, 0.388, 0.200);

  vec3 col = mix(silver, bone, 0.35 + vEdge * 0.65);
  col = mix(col, iceBlue, vIsSurname * 0.55);
  col = mix(col, signalOrange, clamp(vHeat * 0.9, 0.0, 0.9));

  float alpha = soft * mix(0.28, 0.75, vEdge * 0.55 + vHeat * 0.6) * uParticleOpacity * (1.0 - smoothstep(0.45, 1.0, uScrollScatter));
  if (alpha < 0.015) discard;

  gl_FragColor = vec4(col, alpha);
}
