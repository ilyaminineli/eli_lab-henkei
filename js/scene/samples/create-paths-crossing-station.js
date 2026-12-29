import { createProject } from "../../core/project/create-project.js";
import { createScene } from "../model/create-scene.js";
import { createLayer } from "../model/create-layer.js";
import { updateLayerNode } from "../model/layer-tree.js";
import {
  createSeededRandom,
  deriveSeed,
} from "../../render/core/seeded-random.js";

const WIDTH = 1920;
const HEIGHT = 1080;

function vectorLayer(id, name, x, y, width, height, elements, options = {}) {
  return {
    id,
    type: "vector",
    presetId: "sample-paths-crossing-station",
    name,
    x,
    y,
    width,
    height,
    sourceWidth: width,
    sourceHeight: height,
    rotation: options.rotation ?? 0,
    opacity: options.opacity ?? 1,
    visible: options.visible ?? true,
    locked: false,
    fill: options.fill ?? "#292a28",
    parameters: {
      sample: "paths-crossing-station",
      role: options.role ?? "illustration",
    },
    palette: {
      paper: "#d8d2c5",
      ink: "#292a28",
      mid: "#77766e",
      pale: "#eee9dd",
      accent: "#b44f43",
    },
    elements,
  };
}

function group(id, name, children, options = {}) {
  return {
    ...createLayer("group", { name }),
    id,
    x: options.x ?? 0,
    y: options.y ?? 0,
    width: options.width ?? WIDTH,
    height: options.height ?? HEIGHT,
    rotation: options.rotation ?? 0,
    opacity: options.opacity ?? 1,
    visible: options.visible ?? true,
    locked: options.locked ?? false,
    blendMode: "source-over",
    isolation: "isolated",
    children,
  };
}

function makePaper(seed) {
  const random = createSeededRandom(deriveSeed(seed, "paper-speckle"));
  const speckles = [];
  for (let index = 0; index < 190; index += 1) {
    const dark = random() > 0.43;
    speckles.push({
      type: "circle",
      cx: Math.round(random() * WIDTH),
      cy: Math.round(random() * HEIGHT),
      r: Number((0.45 + random() * 1.8).toFixed(2)),
      fill: dark ? "#3c3b37" : "#f5f0e5",
      opacity: Number((0.07 + random() * 0.17).toFixed(3)),
    });
  }
  const fibers = [];
  for (let index = 0; index < 34; index += 1) {
    const x = Math.round(random() * WIDTH);
    const y = Math.round(random() * HEIGHT);
    const length = 8 + random() * 34;
    fibers.push({
      type: "line",
      x1: x,
      y1: y,
      x2: Number((x + length).toFixed(1)),
      y2: Number((y + (random() - 0.5) * 3).toFixed(1)),
      stroke: "#5c5951",
      strokeWidth: Number((0.4 + random() * 0.5).toFixed(2)),
      opacity: Number((0.05 + random() * 0.1).toFixed(3)),
    });
  }
  return vectorLayer(
    "paper-grain",
    "PAPER / deterministic speckle",
    0,
    0,
    WIDTH,
    HEIGHT,
    [...speckles, ...fibers],
    { role: "material-study" },
  );
}

function makeTrackSleepers(seed) {
  const random = createSeededRandom(deriveSeed(seed, "rail-sleepers"));
  const elements = [];
  for (let index = 0; index < 19; index += 1) {
    const t = index / 18;
    const y = 32 + t * t * 500;
    const span = 190 + t * 1280;
    const jitter = (random() - 0.5) * (2 + t * 5);
    const strokeWidth = 5 + t * 10 + random() * 2.2;
    elements.push({
      type: "line",
      x1: 860 - span / 2 + jitter,
      y1: y,
      x2: 860 + span / 2 + jitter,
      y2: y + (random() - 0.5) * 3,
      stroke: index % 3 === 0 ? "#393a37" : "#4e4d47",
      strokeWidth: Number(strokeWidth.toFixed(2)),
      strokeLinecap: "square",
      opacity: Number((0.72 + random() * 0.2).toFixed(2)),
    });
  }
  return vectorLayer(
    "rail-sleepers",
    "TRACK / varied sleepers",
    100,
    530,
    1720,
    550,
    elements,
    { role: "railway-detail" },
  );
}

export function createPathsCrossingStationProject({ seed = 240713 } = {}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError(
      "Sample variation seed must be an unsigned 32-bit integer.",
    );

  const project = createProject({
    id: "project-paths-crossing-station",
    name: "PATHS CROSSING / STATION — Eikyotan Study",
    settings: {
      width: WIDTH,
      height: HEIGHT,
      fps: 30,
      aspectRatio: "16:9",
      colorSpace: "srgb",
    },
  });
  project.timeline.durationFrames = 300;

  const paper = group("group-paper", "01 / PAPER & FIELD", [
    vectorLayer(
      "paper-ground",
      "PAPER / warm field",
      0,
      0,
      WIDTH,
      HEIGHT,
      [
        {
          type: "rect",
          x: 0,
          y: 0,
          width: WIDTH,
          height: HEIGHT,
          fill: "#d8d2c5",
        },
        {
          type: "rect",
          x: 0,
          y: 0,
          width: WIDTH,
          height: 535,
          fill: "#b9b9b1",
        },
        {
          type: "rect",
          x: 0,
          y: 535,
          width: WIDTH,
          height: 545,
          fill: "#d0cabb",
        },
        {
          type: "path",
          d: "M 0 520 Q 420 500 810 525 T 1920 512",
          fill: "none",
          stroke: "#77766e",
          strokeWidth: 2,
          opacity: 0.55,
        },
        {
          type: "path",
          d: "M 0 548 Q 600 532 1080 548 T 1920 540",
          fill: "none",
          stroke: "#f0eadf",
          strokeWidth: 3,
          opacity: 0.48,
        },
      ],
      { role: "paper-base" },
    ),
    makePaper(seed),
    vectorLayer(
      "paper-border",
      "PAPER / frame & registration",
      0,
      0,
      WIDTH,
      HEIGHT,
      [
        {
          type: "rect",
          x: 30,
          y: 28,
          width: 1860,
          height: 1024,
          fill: "none",
          stroke: "#393a36",
          strokeWidth: 5,
          opacity: 0.82,
        },
        {
          type: "rect",
          x: 44,
          y: 42,
          width: 1832,
          height: 996,
          fill: "none",
          stroke: "#f1ecdf",
          strokeWidth: 2,
          opacity: 0.8,
        },
        {
          type: "path",
          d: "M 68 110 V 68 H 110 M 1810 68 H 1852 V 110 M 68 970 V 1012 H 110 M 1810 1012 H 1852 V 970",
          fill: "none",
          stroke: "#393a36",
          strokeWidth: 4,
        },
      ],
      { role: "print-frame" },
    ),
  ]);

  const station = group("group-station", "02 / STATION & PLATFORM", [
    vectorLayer(
      "distant-houses",
      "DISTANCE / roofline",
      0,
      0,
      WIDTH,
      HEIGHT,
      [
        {
          type: "polygon",
          points: [
            { x: 40, y: 460 },
            { x: 190, y: 390 },
            { x: 340, y: 460 },
          ],
          fill: "#77766e",
        },
        {
          type: "rect",
          x: 55,
          y: 458,
          width: 270,
          height: 124,
          fill: "#8b887e",
        },
        {
          type: "polygon",
          points: [
            { x: 1320, y: 470 },
            { x: 1460, y: 400 },
            { x: 1600, y: 470 },
          ],
          fill: "#79776f",
        },
        {
          type: "rect",
          x: 1340,
          y: 468,
          width: 244,
          height: 112,
          fill: "#89867d",
        },
        {
          type: "polygon",
          points: [
            { x: 1620, y: 475 },
            { x: 1710, y: 430 },
            { x: 1800, y: 475 },
          ],
          fill: "#77766e",
        },
        {
          type: "rect",
          x: 1634,
          y: 474,
          width: 154,
          height: 98,
          fill: "#99958a",
        },
        {
          type: "line",
          x1: 0,
          y1: 580,
          x2: 1920,
          y2: 580,
          stroke: "#4b4b46",
          strokeWidth: 3,
          opacity: 0.6,
        },
      ],
      { role: "distant-architecture" },
    ),
    vectorLayer(
      "station-building",
      "STATION / timber building",
      190,
      310,
      650,
      390,
      [
        {
          type: "polygon",
          points: [
            { x: 0, y: 95 },
            { x: 320, y: 0 },
            { x: 650, y: 95 },
            { x: 620, y: 120 },
            { x: 30, y: 120 },
          ],
          fill: "#393a36",
        },
        {
          type: "rect",
          x: 34,
          y: 116,
          width: 580,
          height: 214,
          fill: "#a7a295",
          stroke: "#393a36",
          strokeWidth: 5,
        },
        {
          type: "rect",
          x: 60,
          y: 142,
          width: 536,
          height: 18,
          fill: "#77766e",
        },
        {
          type: "rect",
          x: 84,
          y: 182,
          width: 116,
          height: 102,
          fill: "#555750",
          stroke: "#292a28",
          strokeWidth: 6,
        },
        {
          type: "rect",
          x: 224,
          y: 182,
          width: 116,
          height: 102,
          fill: "#555750",
          stroke: "#292a28",
          strokeWidth: 6,
        },
        {
          type: "rect",
          x: 364,
          y: 182,
          width: 116,
          height: 102,
          fill: "#555750",
          stroke: "#292a28",
          strokeWidth: 6,
        },
        {
          type: "rect",
          x: 504,
          y: 182,
          width: 80,
          height: 148,
          fill: "#494a45",
          stroke: "#292a28",
          strokeWidth: 5,
        },
        {
          type: "line",
          x1: 142,
          y1: 182,
          x2: 142,
          y2: 284,
          stroke: "#c7c1b4",
          strokeWidth: 3,
        },
        {
          type: "line",
          x1: 282,
          y1: 182,
          x2: 282,
          y2: 284,
          stroke: "#c7c1b4",
          strokeWidth: 3,
        },
        {
          type: "line",
          x1: 422,
          y1: 182,
          x2: 422,
          y2: 284,
          stroke: "#c7c1b4",
          strokeWidth: 3,
        },
        {
          type: "rect",
          x: 480,
          y: 58,
          width: 142,
          height: 52,
          fill: "#ded8ca",
          stroke: "#393a36",
          strokeWidth: 3,
        },
        {
          type: "text",
          x: 551,
          y: 92,
          text: "駅",
          fill: "#292a28",
          fontSize: 30,
          fontWeight: 700,
          textAnchor: "middle",
        },
        {
          type: "line",
          x1: 28,
          y1: 330,
          x2: 620,
          y2: 330,
          stroke: "#f0eadf",
          strokeWidth: 4,
        },
      ],
      { role: "station-architecture" },
    ),
    vectorLayer(
      "platform",
      "PLATFORM / edge & tactile line",
      0,
      650,
      WIDTH,
      260,
      [
        {
          type: "polygon",
          points: [
            { x: 0, y: 36 },
            { x: 1920, y: 0 },
            { x: 1920, y: 260 },
            { x: 0, y: 260 },
          ],
          fill: "#ada89c",
        },
        {
          type: "line",
          x1: 0,
          y1: 38,
          x2: 1920,
          y2: 2,
          stroke: "#393a36",
          strokeWidth: 8,
        },
        {
          type: "line",
          x1: 0,
          y1: 57,
          x2: 1920,
          y2: 21,
          stroke: "#eee9dd",
          strokeWidth: 4,
          strokeDasharray: "22 13",
        },
        {
          type: "line",
          x1: 0,
          y1: 225,
          x2: 1920,
          y2: 225,
          stroke: "#77766e",
          strokeWidth: 2,
          opacity: 0.8,
        },
      ],
      { role: "platform" },
    ),
    vectorLayer(
      "platform-posts",
      "PLATFORM / canopy supports",
      220,
      450,
      620,
      220,
      [
        { type: "rect", x: 8, y: 10, width: 18, height: 190, fill: "#494a45" },
        {
          type: "rect",
          x: 190,
          y: 10,
          width: 18,
          height: 190,
          fill: "#494a45",
        },
        {
          type: "rect",
          x: 372,
          y: 10,
          width: 18,
          height: 190,
          fill: "#494a45",
        },
        {
          type: "rect",
          x: 554,
          y: 10,
          width: 18,
          height: 190,
          fill: "#494a45",
        },
        {
          type: "polygon",
          points: [
            { x: 0, y: 12 },
            { x: 620, y: 0 },
            { x: 620, y: 22 },
            { x: 0, y: 36 },
          ],
          fill: "#393a36",
        },
      ],
      { role: "platform-detail" },
    ),
  ]);

  const railway = group("group-railway", "03 / TRACKS & CROSSING PATH", [
    vectorLayer(
      "track-bed",
      "TRACK / ballast bed",
      100,
      530,
      1720,
      550,
      [
        {
          type: "polygon",
          points: [
            { x: 760, y: 0 },
            { x: 965, y: 0 },
            { x: 1720, y: 550 },
            { x: 0, y: 550 },
          ],
          fill: "#77766e",
          opacity: 0.86,
        },
        {
          type: "polygon",
          points: [
            { x: 790, y: 0 },
            { x: 935, y: 0 },
            { x: 1570, y: 550 },
            { x: 150, y: 550 },
          ],
          fill: "#929087",
          opacity: 0.55,
        },
      ],
      { role: "rail-ballast" },
    ),
    makeTrackSleepers(seed),
    vectorLayer(
      "rails",
      "TRACK / paired steel rails",
      100,
      530,
      1720,
      550,
      [
        {
          type: "path",
          d: "M 795 0 L 430 550 M 825 0 L 460 550 M 935 0 L 1290 550 M 965 0 L 1320 550",
          fill: "none",
          stroke: "#292a28",
          strokeWidth: 12,
          strokeLinecap: "square",
        },
        {
          type: "path",
          d: "M 795 0 L 430 550 M 825 0 L 460 550 M 935 0 L 1290 550 M 965 0 L 1320 550",
          fill: "none",
          stroke: "#ded8ca",
          strokeWidth: 3,
          opacity: 0.9,
        },
      ],
      { role: "rail" },
    ),
    vectorLayer(
      "train-car",
      "TRAIN / local platform carriage",
      960,
      300,
      900,
      420,
      [
        {
          type: "ellipse",
          cx: 440,
          cy: 376,
          rx: 405,
          ry: 22,
          fill: "#3d3d38",
          opacity: 0.22,
        },
        {
          type: "polygon",
          points: [
            { x: 52, y: 110 },
            { x: 560, y: 142 },
            { x: 790, y: 205 },
            { x: 790, y: 296 },
            { x: 110, y: 255 },
          ],
          fill: "#77766e",
          stroke: "#292a28",
          strokeWidth: 9,
        },
        {
          type: "polygon",
          points: [
            { x: 62, y: 91 },
            { x: 556, y: 124 },
            { x: 780, y: 188 },
            { x: 790, y: 211 },
            { x: 548, y: 150 },
            { x: 55, y: 122 },
          ],
          fill: "#ded8ca",
          stroke: "#393a36",
          strokeWidth: 5,
        },
        {
          type: "polygon",
          points: [
            { x: 555, y: 142 },
            { x: 760, y: 165 },
            { x: 852, y: 225 },
            { x: 875, y: 280 },
            { x: 790, y: 305 },
            { x: 790, y: 205 },
          ],
          fill: "#595b56",
          stroke: "#292a28",
          strokeWidth: 9,
        },
        {
          type: "polygon",
          points: [
            { x: 610, y: 158 },
            { x: 750, y: 176 },
            { x: 820, y: 226 },
            { x: 832, y: 270 },
            { x: 790, y: 282 },
            { x: 790, y: 207 },
          ],
          fill: "#292a28",
          stroke: "#c9c2b5",
          strokeWidth: 4,
        },
        {
          type: "polygon",
          points: [
            { x: 620, y: 164 },
            { x: 748, y: 181 },
            { x: 805, y: 222 },
            { x: 812, y: 244 },
            { x: 655, y: 222 },
          ],
          fill: "#3e4444",
          opacity: 0.95,
        },
        {
          type: "path",
          d: "M 640 170 L 690 176 L 712 218 L 664 214 Z M 728 181 L 766 188 L 799 219 L 749 213 Z",
          fill: "#aeb0aa",
          opacity: 0.18,
        },
        {
          type: "polygon",
          points: [
            { x: 72, y: 102 },
            { x: 555, y: 135 },
            { x: 595, y: 149 },
            { x: 580, y: 166 },
            { x: 65, y: 133 },
          ],
          fill: "#393a36",
          opacity: 0.88,
        },
        {
          type: "rect",
          x: 118,
          y: 148,
          width: 68,
          height: 91,
          fill: "#343936",
          stroke: "#d8d2c5",
          strokeWidth: 4,
        },
        {
          type: "rect",
          x: 211,
          y: 154,
          width: 69,
          height: 91,
          fill: "#343936",
          stroke: "#d8d2c5",
          strokeWidth: 4,
        },
        {
          type: "rect",
          x: 305,
          y: 160,
          width: 68,
          height: 91,
          fill: "#343936",
          stroke: "#d8d2c5",
          strokeWidth: 4,
        },
        {
          type: "rect",
          x: 398,
          y: 165,
          width: 66,
          height: 91,
          fill: "#343936",
          stroke: "#d8d2c5",
          strokeWidth: 4,
        },
        {
          type: "rect",
          x: 487,
          y: 170,
          width: 54,
          height: 88,
          fill: "#343936",
          stroke: "#d8d2c5",
          strokeWidth: 4,
        },
        {
          type: "line",
          x1: 197,
          y1: 151,
          x2: 197,
          y2: 244,
          stroke: "#292a28",
          strokeWidth: 5,
        },
        {
          type: "line",
          x1: 290,
          y1: 158,
          x2: 290,
          y2: 251,
          stroke: "#292a28",
          strokeWidth: 5,
        },
        {
          type: "line",
          x1: 384,
          y1: 163,
          x2: 384,
          y2: 254,
          stroke: "#292a28",
          strokeWidth: 5,
        },
        {
          type: "line",
          x1: 476,
          y1: 168,
          x2: 476,
          y2: 257,
          stroke: "#292a28",
          strokeWidth: 5,
        },
        {
          type: "rect",
          x: 84,
          y: 265,
          width: 700,
          height: 30,
          fill: "#393a36",
          stroke: "#292a28",
          strokeWidth: 4,
        },
        {
          type: "polygon",
          points: [
            { x: 610, y: 290 },
            { x: 868, y: 282 },
            { x: 844, y: 320 },
            { x: 625, y: 326 },
          ],
          fill: "#292a28",
        },
        {
          type: "rect",
          x: 108,
          y: 290,
          width: 620,
          height: 17,
          fill: "#b44f43",
          opacity: 0.9,
        },
        {
          type: "circle",
          cx: 685,
          cy: 271,
          r: 16,
          fill: "#e3ddcf",
          stroke: "#292a28",
          strokeWidth: 5,
        },
        {
          type: "circle",
          cx: 836,
          cy: 278,
          r: 17,
          fill: "#e3ddcf",
          stroke: "#292a28",
          strokeWidth: 5,
        },
        { type: "circle", cx: 686, cy: 270, r: 6, fill: "#f3e8c9" },
        { type: "circle", cx: 837, cy: 277, r: 7, fill: "#f3e8c9" },
        {
          type: "rect",
          x: 155,
          y: 311,
          width: 560,
          height: 30,
          fill: "#393a36",
        },
        {
          type: "circle",
          cx: 235,
          cy: 336,
          r: 25,
          fill: "#292a28",
          stroke: "#a7a295",
          strokeWidth: 5,
        },
        {
          type: "circle",
          cx: 510,
          cy: 341,
          r: 26,
          fill: "#292a28",
          stroke: "#a7a295",
          strokeWidth: 5,
        },
        {
          type: "circle",
          cx: 740,
          cy: 334,
          r: 23,
          fill: "#292a28",
          stroke: "#a7a295",
          strokeWidth: 5,
        },
        {
          type: "line",
          x1: 85,
          y1: 126,
          x2: 565,
          y2: 158,
          stroke: "#eee9dd",
          strokeWidth: 3,
          opacity: 0.65,
        },
        {
          type: "text",
          x: 360,
          y: 290,
          text: "LOCAL",
          fill: "#e5dfd1",
          fontSize: 14,
          fontWeight: 700,
          letterSpacing: 3,
          textAnchor: "middle",
        },
      ],
      { role: "train-carriage" },
    ),
    vectorLayer(
      "crossing-road",
      "CROSSING / road surface & stripes",
      0,
      690,
      WIDTH,
      250,
      [
        {
          type: "polygon",
          points: [
            { x: 0, y: 50 },
            { x: 1920, y: 10 },
            { x: 1920, y: 152 },
            { x: 0, y: 190 },
          ],
          fill: "#8e8b81",
          opacity: 0.86,
        },
        {
          type: "path",
          d: "M 0 48 L 1920 8 M 0 190 L 1920 152",
          fill: "none",
          stroke: "#393a36",
          strokeWidth: 3,
        },
        {
          type: "polygon",
          points: [
            { x: 690, y: 40 },
            { x: 748, y: 39 },
            { x: 797, y: 157 },
            { x: 734, y: 159 },
          ],
          fill: "#e7e0d2",
          opacity: 0.9,
        },
        {
          type: "polygon",
          points: [
            { x: 815, y: 37 },
            { x: 874, y: 36 },
            { x: 916, y: 154 },
            { x: 852, y: 156 },
          ],
          fill: "#e7e0d2",
          opacity: 0.9,
        },
        {
          type: "polygon",
          points: [
            { x: 943, y: 34 },
            { x: 1000, y: 33 },
            { x: 1037, y: 151 },
            { x: 976, y: 153 },
          ],
          fill: "#e7e0d2",
          opacity: 0.9,
        },
        {
          type: "polygon",
          points: [
            { x: 1068, y: 31 },
            { x: 1124, y: 30 },
            { x: 1159, y: 149 },
            { x: 1099, y: 150 },
          ],
          fill: "#e7e0d2",
          opacity: 0.9,
        },
        {
          type: "line",
          x1: 60,
          y1: 118,
          x2: 540,
          y2: 108,
          stroke: "#393a36",
          strokeWidth: 3,
          strokeDasharray: "28 18",
          opacity: 0.65,
        },
      ],
      { role: "crossing-road" },
    ),
  ]);

  const crossing = group("group-signals", "04 / SIGNALS & OVERHEAD WIRES", [
    vectorLayer(
      "signal-pole",
      "SIGNAL / pole and lamps",
      1460,
      210,
      230,
      570,
      [
        {
          type: "line",
          x1: 150,
          y1: 0,
          x2: 150,
          y2: 570,
          stroke: "#292a28",
          strokeWidth: 15,
        },
        {
          type: "line",
          x1: 137,
          y1: 12,
          x2: 137,
          y2: 550,
          stroke: "#e3ddcf",
          strokeWidth: 3,
          opacity: 0.55,
        },
        {
          type: "rect",
          x: 75,
          y: 70,
          width: 150,
          height: 218,
          fill: "#393a36",
          stroke: "#292a28",
          strokeWidth: 7,
        },
        {
          type: "circle",
          cx: 150,
          cy: 130,
          r: 39,
          fill: "#b44f43",
          stroke: "#e1d9cb",
          strokeWidth: 5,
        },
        {
          type: "circle",
          cx: 150,
          cy: 228,
          r: 39,
          fill: "#77766e",
          stroke: "#e1d9cb",
          strokeWidth: 5,
        },
        {
          type: "circle",
          cx: 138,
          cy: 118,
          r: 8,
          fill: "#f1d8ca",
          opacity: 0.72,
        },
        {
          type: "rect",
          x: 130,
          y: 288,
          width: 40,
          height: 30,
          fill: "#292a28",
        },
      ],
      { role: "crossing-signal" },
    ),
    vectorLayer(
      "barrier",
      "BARRIER / warning arm",
      1110,
      390,
      560,
      310,
      [
        {
          type: "line",
          x1: 325,
          y1: 50,
          x2: 40,
          y2: 220,
          stroke: "#292a28",
          strokeWidth: 18,
          strokeLinecap: "square",
        },
        {
          type: "line",
          x1: 325,
          y1: 50,
          x2: 40,
          y2: 220,
          stroke: "#ded8ca",
          strokeWidth: 11,
          strokeLinecap: "square",
          strokeDasharray: "34 28",
        },
        {
          type: "rect",
          x: 290,
          y: 14,
          width: 72,
          height: 52,
          fill: "#b44f43",
          stroke: "#292a28",
          strokeWidth: 5,
        },
        {
          type: "line",
          x1: 0,
          y1: 240,
          x2: 560,
          y2: 240,
          stroke: "#292a28",
          strokeWidth: 2,
          opacity: 0.4,
        },
      ],
      { role: "crossing-barrier" },
    ),
    vectorLayer(
      "overhead-wires",
      "WIRES / crossing lines",
      0,
      120,
      WIDTH,
      430,
      [
        {
          type: "path",
          d: "M 60 42 Q 510 160 940 80 T 1880 35",
          fill: "none",
          stroke: "#393a36",
          strokeWidth: 3,
          opacity: 0.8,
        },
        {
          type: "path",
          d: "M 80 110 Q 510 215 960 135 T 1830 102",
          fill: "none",
          stroke: "#69685f",
          strokeWidth: 1.5,
          opacity: 0.85,
        },
        {
          type: "line",
          x1: 420,
          y1: 95,
          x2: 420,
          y2: 190,
          stroke: "#393a36",
          strokeWidth: 2,
        },
        {
          type: "line",
          x1: 1300,
          y1: 78,
          x2: 1300,
          y2: 171,
          stroke: "#393a36",
          strokeWidth: 2,
        },
        { type: "circle", cx: 420, cy: 193, r: 5, fill: "#393a36" },
        { type: "circle", cx: 1300, cy: 174, r: 5, fill: "#393a36" },
      ],
      { role: "overhead-wires" },
    ),
  ]);

  const figure = group("group-waiting-figure", "05 / WAITING FIGURE", [
    vectorLayer(
      "waiting-person",
      "FIGURE / waiting at the platform",
      920,
      455,
      250,
      520,
      [
        {
          type: "ellipse",
          cx: 120,
          cy: 78,
          rx: 35,
          ry: 43,
          fill: "#c3b9a8",
          stroke: "#292a28",
          strokeWidth: 4,
        },
        {
          type: "path",
          d: "M 88 76 Q 65 9 121 4 Q 173 8 159 88 L 145 62 Q 128 48 111 65 Z",
          fill: "#393a36",
        },
        {
          type: "polygon",
          points: [
            { x: 92, y: 126 },
            { x: 145, y: 126 },
            { x: 178, y: 290 },
            { x: 166, y: 355 },
            { x: 76, y: 355 },
            { x: 63, y: 290 },
          ],
          fill: "#393a36",
        },
        {
          type: "path",
          d: "M 94 150 L 54 264 L 67 275 L 126 205 M 145 150 L 190 248 L 177 264 L 134 213",
          fill: "none",
          stroke: "#393a36",
          strokeWidth: 24,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        {
          type: "path",
          d: "M 89 347 L 76 485 L 104 485 L 126 360 M 145 352 L 151 485 L 180 485 L 171 350",
          fill: "none",
          stroke: "#393a36",
          strokeWidth: 26,
          strokeLinecap: "square",
        },
        {
          type: "path",
          d: "M 74 481 L 49 493 L 106 497 L 110 485 M 150 485 L 149 498 L 205 500 L 180 484",
          fill: "#292a28",
          stroke: "#292a28",
          strokeWidth: 6,
        },
        {
          type: "line",
          x1: 120,
          y1: 144,
          x2: 120,
          y2: 335,
          stroke: "#b9b3a7",
          strokeWidth: 2,
          opacity: 0.55,
        },
        {
          type: "line",
          x1: 81,
          y1: 280,
          x2: 160,
          y2: 280,
          stroke: "#aaa397",
          strokeWidth: 2,
          opacity: 0.4,
        },
      ],
      { role: "figure" },
    ),
    vectorLayer(
      "figure-shadow",
      "FIGURE / ground shadow",
      890,
      880,
      320,
      70,
      [
        {
          type: "ellipse",
          cx: 158,
          cy: 28,
          rx: 132,
          ry: 21,
          fill: "#4a4943",
          opacity: 0.23,
        },
      ],
      { role: "shadow" },
    ),
  ]);

  const typography = group("group-typography", "06 / EDITORIAL ANNOTATION", [
    vectorLayer(
      "title-type",
      "TYPE / field title",
      78,
      62,
      760,
      205,
      [
        {
          type: "text",
          x: 0,
          y: 24,
          text: "FIELD RECORD  /  014",
          fill: "#393a36",
          fontSize: 18,
          letterSpacing: 4,
          fontWeight: 700,
        },
        {
          type: "line",
          x1: 0,
          y1: 45,
          x2: 650,
          y2: 45,
          stroke: "#77766e",
          strokeWidth: 2,
        },
        {
          type: "text",
          x: 0,
          y: 122,
          text: "PATHS CROSSING",
          fill: "#292a28",
          fontSize: 61,
          fontWeight: 700,
          letterSpacing: 2,
        },
        {
          type: "text",
          x: 3,
          y: 165,
          text: "STATION / LEVEL CROSSING STUDY",
          fill: "#55564f",
          fontSize: 19,
          letterSpacing: 3,
        },
      ],
      { role: "editorial-title" },
    ),
    vectorLayer(
      "station-sign",
      "TYPE / Japanese station marker",
      1310,
      730,
      420,
      180,
      [
        {
          type: "rect",
          x: 0,
          y: 0,
          width: 420,
          height: 122,
          fill: "#ded8ca",
          stroke: "#393a36",
          strokeWidth: 4,
        },
        {
          type: "rect",
          x: 12,
          y: 12,
          width: 396,
          height: 98,
          fill: "none",
          stroke: "#969187",
          strokeWidth: 1.5,
        },
        {
          type: "text",
          x: 210,
          y: 77,
          text: "踏切",
          fill: "#292a28",
          fontSize: 50,
          fontWeight: 700,
          textAnchor: "middle",
        },
        {
          type: "text",
          x: 210,
          y: 150,
          text: "NO. 014  /  18:42",
          fill: "#393a36",
          fontSize: 15,
          letterSpacing: 3,
          textAnchor: "middle",
        },
      ],
      { role: "station-sign" },
    ),
    vectorLayer(
      "annotation",
      "TYPE / lower archival note",
      78,
      930,
      690,
      78,
      [
        {
          type: "line",
          x1: 0,
          y1: 0,
          x2: 610,
          y2: 0,
          stroke: "#77766e",
          strokeWidth: 2,
        },
        {
          type: "text",
          x: 0,
          y: 34,
          text: "TWO ROUTES / ONE WAITING PLACE",
          fill: "#393a36",
          fontSize: 17,
          letterSpacing: 2,
        },
        {
          type: "text",
          x: 0,
          y: 62,
          text: "ELI LAB  —  VISUAL FIELD STUDY",
          fill: "#77766e",
          fontSize: 13,
          letterSpacing: 2,
        },
      ],
      { role: "editorial-caption" },
    ),
  ]);

  const master = group(
    "master-paths-crossing-station",
    "MASTER / PATHS CROSSING — STATION",
    [paper, station, railway, crossing, figure, typography],
  );
  master.masterLayer = {
    version: 1,
    role: "scene-master",
    variation: {
      version: 1,
      seed,
      slots: [
        {
          id: "paper-speckle",
          generator: "sample.paper-speckle",
          label: "PAPER / GRAIN",
          targetLayerId: "paper-grain",
          enabled: true,
          locked: false,
        },
        {
          id: "rail-sleepers",
          generator: "sample.rail-sleepers",
          label: "TRACK / SLEEPERS",
          targetLayerId: "rail-sleepers",
          enabled: true,
          locked: false,
        },
      ],
    },
  };
  const scene = createScene({
    width: WIDTH,
    height: HEIGHT,
    name: "Paths Crossing / Station",
  });
  scene.id = "scene-paths-crossing-station";
  scene.layers = [master];
  project.scenes = [scene];
  project.extensions["henkei.sample"] = {
    id: "paths-crossing-station",
    version: 1,
    source: "native-vector-only",
    variationSeed: seed,
    variations: {
      paperSpeckle: "seeded",
      railSleepers: "seeded",
      editableSeedControl: true,
    },
    purpose: "C1 nested composition debug and Eikyotan object-coverage study",
  };
  return project;
}

/**
 * Regenerate only unlocked sample variation slots. The authored composition,
 * layer IDs, transforms and all non-variation properties remain untouched.
 */
export function updatePathsCrossingStationVariation(project, { seed } = {}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError(
      "Master variation seed must be an unsigned 32-bit integer.",
    );
  if (project?.extensions?.["henkei.sample"]?.id !== "paths-crossing-station")
    throw new Error(
      "The selected project is not the Paths Crossing / Station sample.",
    );

  const sceneIndex = (project.scenes ?? []).findIndex((scene) =>
    scene.layers?.some((layer) => layer.id === "master-paths-crossing-station"),
  );
  if (sceneIndex < 0) throw new Error("The sample Master Layer is missing.");
  let scene = project.scenes[sceneIndex];
  const master = scene.layers.find(
    (layer) => layer.id === "master-paths-crossing-station",
  );
  if (
    master?.masterLayer?.version !== 1 ||
    master.masterLayer.role !== "scene-master" ||
    master.masterLayer.variation?.version !== 1
  ) {
    throw new Error(
      "The sample Master Layer variation contract is incompatible.",
    );
  }

  for (const slot of master.masterLayer.variation.slots ?? []) {
    if (!slot.enabled || slot.locked) continue;
    let elements;
    if (slot.generator === "sample.paper-speckle")
      elements = makePaper(seed).elements;
    else if (slot.generator === "sample.rail-sleepers")
      elements = makeTrackSleepers(seed).elements;
    else continue;
    scene = updateLayerNode(scene, slot.targetLayerId, { elements });
  }

  scene = updateLayerNode(scene, master.id, {
    masterLayer: {
      ...master.masterLayer,
      variation: {
        ...master.masterLayer.variation,
        seed,
      },
    },
  });
  const scenes = [...project.scenes];
  scenes[sceneIndex] = scene;
  return {
    ...project,
    scenes,
    extensions: {
      ...project.extensions,
      "henkei.sample": {
        ...project.extensions["henkei.sample"],
        variationSeed: seed,
      },
    },
  };
}

export function setPathsCrossingStationVariationLock(project, slotId, locked) {
  if (typeof locked !== "boolean")
    throw new TypeError("Variation slot lock must be boolean.");
  const master = project?.scenes?.[0]?.layers?.find(
    (layer) => layer.id === "master-paths-crossing-station",
  );
  if (master?.masterLayer?.variation?.version !== 1)
    throw new Error("The sample Master Layer variation contract is missing.");
  const slot = master.masterLayer.variation.slots.find(
    (item) => item.id === slotId,
  );
  if (!slot) throw new Error("Unknown master variation slot: " + slotId);
  const scene = updateLayerNode(project.scenes[0], master.id, {
    masterLayer: {
      ...master.masterLayer,
      variation: {
        ...master.masterLayer.variation,
        slots: master.masterLayer.variation.slots.map((item) =>
          item.id === slotId ? { ...item, locked } : item,
        ),
      },
    },
  });
  const scenes = [...project.scenes];
  scenes[0] = scene;
  return { ...project, scenes };
}
