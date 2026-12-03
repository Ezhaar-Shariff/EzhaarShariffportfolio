precision highp float;

uniform float uTime;
uniform float uMeshOpacity;
uniform float uLineThickness;
uniform float uEnergyProgress;
uniform float uScrollProgress;

varying vec3 vBarycentric;
varying vec2 vUv;
varying float vElevation;
varying float vWorldDist;

void main() {
  // Anti-aliased barycentric wireframe lines via screen-space derivatives
  vec3 d = fwidth(vBarycentric);
  vec3 a3 = smoothstep(vec3(0.0), d * uLineThickness, vBarycentric);
  float edgeFactor = 1.0 - min(min(a3.x, a3.y), a3.z);

  if (edgeFactor < 0.02) discard;

  // Keep central portrait & headline zone darker/quieter; intensify subtly toward edges & lower folds
  vec2 c = vUv - 0.5;
  float edgeMask = smoothstep(0.14, 0.52, length(c * vec2(0.95, 1.15)));
  float outerFade = 1.0 - smoothstep(0.42, 0.56, max(abs(c.x), abs(c.y)));

  // Restrained computational energy propagation travelling along mesh ridges
  float waveBand = sin(vUv.x * 7.5 - uEnergyProgress * 6.28318 + vUv.y * 2.4);
  float pulse = smoothstep(0.86, 0.995, waveBand) * (0.5 + 0.5 * sin(uTime * 0.5 + vUv.y * 4.0));

  vec3 graphite = vec3(0.22, 0.24, 0.28);
  vec3 iceBlue = vec3(0.678, 0.812, 0.890);
  vec3 signalOrange = vec3(1.0, 0.388, 0.2);

  vec3 lineColor = mix(graphite, iceBlue, smoothstep(-0.2, 0.45, vElevation) * 0.55);
  lineColor = mix(lineColor, signalOrange, pulse * 0.72);

  float depthFade = clamp(1.0 - (vWorldDist - 3.0) * 0.14, 0.18, 1.0);
  float alpha = edgeFactor * outerFade * mix(0.28, 1.0, edgeMask) * (uMeshOpacity + pulse * 0.18) * depthFade;

  if (alpha < 0.01) discard;
  gl_FragColor = vec4(lineColor, alpha);
}
