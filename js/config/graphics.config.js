export const GRAPHICS_PRESETS = {
  high: {
    label: 'High',
    particleRatio: 1.0,
    terrainSegmentsX: 128,
    terrainSegmentsY: 72,
    atmosCount: 3200,
    maxDpr: 2.0,
    pointSizeScale: 1.0,
    pointerForce: 0.22,
    enableAmbientDrift: true
  },
  balanced: {
    label: 'Balanced',
    particleRatio: 0.65,
    terrainSegmentsX: 88,
    terrainSegmentsY: 48,
    atmosCount: 1800,
    maxDpr: 1.5,
    pointSizeScale: 1.08,
    pointerForce: 0.16,
    enableAmbientDrift: true
  },
  low: {
    label: 'Minimal',
    particleRatio: 0.38,
    terrainSegmentsX: 52,
    terrainSegmentsY: 30,
    atmosCount: 800,
    maxDpr: 1.0,
    pointSizeScale: 1.15,
    pointerForce: 0.08,
    enableAmbientDrift: false
  }
};
