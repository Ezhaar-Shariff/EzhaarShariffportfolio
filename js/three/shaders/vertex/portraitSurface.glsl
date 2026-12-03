uniform float uTime;
uniform float uTravel;
uniform vec2 uAnchorCenter;
uniform float uAnchorSize;
uniform sampler2D uTexA;

varying vec2 vUv;
varying float vLum;
varying float vRadial;

float sampleLum(sampler2D tex, vec2 uv) {
  vec3 c = texture2D(tex, uv).rgb;
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vUv = uv;

  float lum = sampleLum(uTexA, uv);
  vLum = lum;

  vec2 centered = uv - 0.5;
  float radial = max(0.0, 1.0 - length(centered * vec2(1.12, 0.94)) * 1.65);
  vRadial = radial;

  // Stable 2.5D sculptural surface foundation (immutable geometry during cursor hover)
  float depthZ = lum * 0.18 + radial * 0.22;

  vec3 pos = vec3(
    centered.x * uAnchorSize + uAnchorCenter.x,
    centered.y * uAnchorSize + uAnchorCenter.y,
    depthZ - uTravel * 0.22
  );

  // Subtle living breath only
  pos.z += sin(uTime * 0.55 + centered.y * 3.5) * 0.008;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
