precision highp float;

uniform float uAtmosOpacity;

varying float vSeed;
varying float vDepthAlpha;

void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float d = length(c);
  if (d > 0.5) discard;

  float soft = 1.0 - smoothstep(0.18, 0.5, d);

  vec3 silver = vec3(0.69, 0.70, 0.72);
  vec3 iceBlue = vec3(0.678, 0.812, 0.890);
  vec3 signalOrange = vec3(1.0, 0.388, 0.2);

  vec3 col = mix(silver, iceBlue, step(0.65, vSeed));
  if (vSeed > 0.965) {
    col = signalOrange;
  }

  float alpha = soft * vDepthAlpha * uAtmosOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col, alpha);
}
