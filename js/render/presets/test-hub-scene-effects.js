import { normalizeRenderEffectStack } from "../effects/normalize-render-effect-stack.js";

const definitions = [
  {
    id: "test-hub-gate-weave",
    type: "gate-weave",
    stage: "pre-composition",
    order: 10,
    parameters: { horizontalAmplitude: 2.2, verticalAmplitude: 1.3 },
  },
  {
    id: "test-hub-optical-haze",
    type: "optical-haze",
    stage: "underlay",
    order: 10,
    parameters: {
      centerX: 0.7,
      horizontalDrift: 0.05,
      centerY: 0.28,
      verticalDrift: 0.035,
      innerRadius: 5,
      radiusRatio: 0.72,
      coreOpacityHex: "28",
      midpoint: 0.55,
      midOpacityHex: "0b",
    },
  },
  {
    id: "test-hub-registration-drift",
    type: "registration-drift",
    stage: "underlay",
    order: 20,
    parameters: {
      opacity: 0.18,
      baseLineWidth: 2,
      lineCount: 13,
      startRatio: 0.08,
      stepRatio: 0.067,
      verticalDrift: 3,
      horizontalDrift: 4,
      lineOpacityHex: "18",
      lineWidth: 1,
    },
  },
  {
    id: "test-hub-dust-scratches",
    type: "dust-scratches",
    stage: "finish",
    order: 10,
    parameters: {
      dustCount: 34,
      dustBaseOpacity: 0.1,
      dustOpacityRange: 0.13,
      scratchOpacity: 0.12,
      scratchColor: "#e6dcc0",
    },
  },
  {
    id: "test-hub-light-leak",
    type: "light-leak",
    stage: "finish",
    order: 20,
    parameters: {
      color: "#d7b27a",
      opacityHex: "0b",
      widthRatio: 0.22,
      verticalReach: 0.8,
    },
  },
  {
    id: "test-hub-film-grain",
    type: "film-grain",
    stage: "finish",
    order: 30,
    parameters: {
      baseOpacity: 0.075,
      opacityAmplitude: 0.025,
      phaseMultiplier: 3,
      blendMode: "soft-light",
    },
  },
  {
    id: "test-hub-paper-veil",
    type: "paper-veil",
    stage: "finish",
    order: 40,
    parameters: {
      opacity: 0.035,
      color: "#e7dfcf",
      spacing: 6,
      lineHeight: 1,
    },
  },
  {
    id: "test-hub-vignette",
    type: "vignette",
    stage: "finish",
    order: 50,
    parameters: {
      centerX: 0.5,
      innerCenterY: 0.48,
      outerCenterY: 0.5,
      innerRadiusRatio: 0.2,
      outerRadiusRatio: 0.78,
      edgeColor: "#030403b8",
    },
  },
  {
    id: "test-hub-frame-edge",
    type: "frame-edge",
    stage: "finish",
    order: 60,
    parameters: {
      insetX: 54,
      insetY: 48,
      lineWidth: 2,
      accentOpacityHex: "55",
    },
  },
];

export function createTestHubSceneEffectStack() {
  return normalizeRenderEffectStack(definitions);
}

export const TEST_HUB_SCENE_EFFECT_STACK = createTestHubSceneEffectStack();
