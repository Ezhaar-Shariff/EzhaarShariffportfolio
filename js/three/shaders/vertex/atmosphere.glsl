uniform float uTime;
uniform float uPixelRatio;
uniform float uScrollProgress;
uniform vec2 uPointer;

attribute float aSize;
attribute float aSeed;

varying float vSeed;
varying float vDepthAlpha;

void main() {
  vec3 pos = position;

  // Slow atmospheric drift + gentle scroll depth parallax
  pos.x += sin(uTime * 0.14 + aSeed * 18.0) * 0.16;
  pos.y += cos(uTime * 0.11 + aSeed * 23.0) * 0.14 + uScrollProgress * 0.55;
  pos.z += sin(uTime * 0.09 + aSeed * 31.0) * 0.18;

  if (uPointer.x < 5.0) {
    pos.x += uPointer.x * (0.06 + aSeed * 0.08);
    pos.y += uPointer.y * (0.05 + aSeed * 0.06);
  }

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPos;

  gl_PointSize = clamp(aSize * uPixelRatio * (4.5 / max(-mvPos.z, 1.5)), 1.0, 3.2);
  vSeed = aSeed;
  vDepthAlpha = clamp(1.0 - (-mvPos.z - 2.0) * 0.12, 0.12, 0.72);
}
