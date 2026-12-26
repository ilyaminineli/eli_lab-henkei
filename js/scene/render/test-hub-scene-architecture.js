// Test Hub scene architecture extraction.
// Source: ilyaminineli/eli_lab-test-hub/index.html, main, scene renderer
// (drawArchitecture; original source lines 4037–5910 on 2026-12-26).
// The caller owns the canvas/context, background, frame clock and effects.
// No DOM, wall-clock, export or application state is accessed here.
import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";

const sceneKinds = new Set(testHubScenePresets.map((scene) => scene.kind));
        const TAU = Math.PI * 2;
        function polygon(ctx, points, fill, stroke, lineWidth = 2) {
          ctx.beginPath();
          ctx.moveTo(points[0][0], points[0][1]);
          for (let i = 1; i < points.length; i++)
            ctx.lineTo(points[i][0], points[i][1]);
          ctx.closePath();
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lineWidth;
            ctx.stroke();
          }
        }
        function line(ctx, points, color, width = 2) {
          ctx.beginPath();
          ctx.moveTo(points[0][0], points[0][1]);
          for (let i = 1; i < points.length; i++)
            ctx.lineTo(points[i][0], points[i][1]);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke();
        }
        function circle(ctx, x, y, r, fill, stroke, width = 2) {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, TAU);
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.stroke();
          }
        }
        function rect(ctx, x, y, w, h, fill, stroke, width = 2) {
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fillRect(x, y, w, h);
          }
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.strokeRect(x, y, w, h);
          }
        }

/**
 * Draw one original Test Hub scene architecture onto the supplied 2D context.
 * Coordinates are evaluated against the explicit document dimensions. The
 * function does not clear/fill the canvas or add titles, labels or film effects.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ kind: string, accent: string }} descriptor
 * @param {{ width: number, height: number }} dimensions
 * @param {{ timeSeconds?: number, progress?: number, gate?: number }} options
 */
export function renderTestHubSceneArchitecture(
  ctx,
  descriptor,
  dimensions,
  { timeSeconds = 0, progress = 0, gate = 0 } = {},
) {
  if (!ctx || typeof ctx.save !== "function") {
    throw new TypeError("A Canvas 2D rendering context is required");
  }
  if (!descriptor || !sceneKinds.has(descriptor.kind)) {
    throw new RangeError("Unknown Test Hub scene kind: " + descriptor?.kind);
  }
  if (!descriptor.accent || typeof descriptor.accent !== "string") {
    throw new TypeError("Scene descriptor must provide an accent color");
  }
  const width = Number(dimensions?.width);
  const height = Number(dimensions?.height);
  if (!(Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0)) {
    throw new RangeError("Scene dimensions must be positive finite numbers");
  }
  if (![timeSeconds, progress, gate].every(Number.isFinite)) {
    throw new TypeError("Scene time, progress and gate must be finite numbers");
  }
  const W = width;
  const H = height;
  const s = descriptor;
  const t = timeSeconds;
  const TAU = Math.PI * 2;

          const a = s.accent,
            ink = "#090c0b",
            soft = a + "55",
            linec = a + "88";
          ctx.save();
          ctx.translate(gate, 0);
          switch (s.kind) {
            case "archive": {
              // A deep archive room: paper drawers, a hanging lamp, and slowly turning reels.
              rect(ctx, W * 0.08, H * 0.2, W * 0.47, H * 0.44, "#111512", soft, 4);
              for (let r = 0; r < 3; r++)
                for (let c = 0; c < 4; c++) {
                  const x = W * (0.115 + c * 0.105),
                    y = H * (0.25 + r * 0.115);
                  rect(ctx, 
                    x,
                    y,
                    W * 0.075,
                    H * 0.075,
                    r % 2 ? "#a99b7a18" : "#d0c6a218",
                    a + "55",
                    3,
                  );
                  line(ctx, 
                    [
                      [x + 18, y + 22],
                      [x + W * 0.065, y + 22],
                    ],
                    a + "55",
                    2,
                  );
                  circle(ctx, x + W * 0.055, y + H * 0.055, 4, a + "88");
                }
              rect(ctx, 
                W * 0.07,
                H * 0.73,
                W * 0.74,
                H * 0.045,
                "#0d100e",
                a + "44",
                2,
              );
              const ang = t * 2;
              [W * 0.69, W * 0.82].forEach((x, i) => {
                circle(ctx, x, H * 0.38, 82, "#101411", a + "88", 5);
                circle(ctx, x, H * 0.38, 18, a + "33", a + "99", 4);
                for (let k = 0; k < 8; k++) {
                  const q = ang + (k * TAU) / 8;
                  line(ctx, 
                    [
                      [x + Math.cos(q) * 22, H * 0.38 + Math.sin(q) * 22],
                      [x + Math.cos(q) * 70, H * 0.38 + Math.sin(q) * 70],
                    ],
                    a + "66",
                    3,
                  );
                }
              });
              const lampX = W * (0.34 + Math.sin(t) * 0.012);
              line(ctx, 
                [
                  [lampX, H * 0.02],
                  [lampX, H * 0.22],
                ],
                a + "77",
                4,
              );
              polygon(ctx, 
                [
                  [lampX - 70, H * 0.22],
                  [lampX + 70, H * 0.22],
                  [lampX + 35, H * 0.29],
                  [lampX - 35, H * 0.29],
                ],
                "#bca77b22",
                a + "88",
                3,
              );
              const beam = ctx.createLinearGradient(
                lampX,
                H * 0.28,
                lampX,
                H * 0.68,
              );
              beam.addColorStop(0, a + "22");
              beam.addColorStop(1, a + "00");
              polygon(ctx, 
                [
                  [lampX - 34, H * 0.29],
                  [lampX + 34, H * 0.29],
                  [lampX + 210, H * 0.7],
                  [lampX - 210, H * 0.7],
                ],
                beam,
                null,
              );
              break;
            }
            case "atelier": {
              // A multi-disciplinary workroom with stretched canvas, ceramic forms and a cutting table.
              rect(ctx, 
                W * 0.09,
                H * 0.16,
                W * 0.26,
                H * 0.43,
                "#111512",
                a + "66",
                4,
              );
              line(ctx, 
                [
                  [W * 0.22, H * 0.16],
                  [W * 0.22, H * 0.59],
                ],
                a + "44",
                3,
              );
              polygon(ctx, 
                [
                  [W * 0.12, H * 0.51],
                  [W * 0.19, H * 0.24],
                  [W * 0.31, H * 0.34],
                  [W * 0.29, H * 0.59],
                ],
                "#b6a58b18",
                a + "77",
                3,
              );
              circle(ctx, W * 0.52, H * 0.48, 94, "#121613", a + "88", 4);
              circle(ctx, W * 0.52, H * 0.48, 62, "#b4a78a12", a + "55", 3);
              polygon(ctx, 
                [
                  [W * 0.68, H * 0.22],
                  [W * 0.84, H * 0.19],
                  [W * 0.89, H * 0.58],
                  [W * 0.73, H * 0.62],
                ],
                "#c0b69b18",
                a + "77",
                3,
              );
              rect(ctx, 
                W * 0.08,
                H * 0.72,
                W * 0.82,
                H * 0.06,
                "#101411",
                a + "66",
                3,
              );
              for (let k = 0; k < 8; k++) {
                const x = W * (0.15 + k * 0.085);
                line(ctx, 
                  [
                    [x, H * 0.69],
                    [x + 18, H * 0.61 - (k % 3) * 16],
                  ],
                  a + "77",
                  4,
                );
              }
              const swing = Math.sin(t * 2) * 16;
              line(ctx, 
                [
                  [W * 0.77, H * 0.02],
                  [W * 0.77 + swing, H * 0.24],
                ],
                a + "77",
                3,
              );
              polygon(ctx, 
                [
                  [W * 0.7 + swing, H * 0.24],
                  [W * 0.84 + swing, H * 0.24],
                  [W * 0.81 + swing, H * 0.31],
                  [W * 0.73 + swing, H * 0.31],
                ],
                "#c7b58d33",
                a + "88",
                3,
              );
              break;
            }
            case "station": {
              // A quiet station concourse: arched roof, vanishing platform and rail lines.
              for (let k = 0; k < 5; k++) {
                const x = W * (0.12 + k * 0.19);
                ctx.beginPath();
                ctx.moveTo(x, H * 0.62);
                ctx.quadraticCurveTo(
                  W * 0.5,
                  H * (-0.18 + k * 0.055),
                  W - x,
                  H * 0.62,
                );
                ctx.strokeStyle = a + "55";
                ctx.lineWidth = 8 - k;
                ctx.stroke();
              }
              polygon(ctx, 
                [
                  [0, H * 0.67],
                  [W * 0.39, H * 0.52],
                  [W * 0.61, H * 0.52],
                  [W, H * 0.67],
                  [W, H],
                  [0, H],
                ],
                "#0a0e0e",
                null,
              );
              line(ctx, 
                [
                  [W * 0.18, H],
                  [W * 0.45, H * 0.54],
                  [W * 0.55, H * 0.54],
                  [W * 0.82, H],
                ],
                a + "88",
                5,
              );
              line(ctx, 
                [
                  [W * 0.3, H],
                  [W * 0.48, H * 0.54],
                ],
                a + "55",
                3,
              );
              line(ctx, 
                [
                  [W * 0.7, H],
                  [W * 0.52, H * 0.54],
                ],
                a + "55",
                3,
              );
              circle(ctx, W * 0.5, H * 0.28, 78, "#111716", a + "77", 5);
              circle(ctx, W * 0.5, H * 0.28, 61, null, a + "44", 2);
              for (let k = 0; k < 12; k++) {
                const q = (k * TAU) / 12 - Math.PI / 2;
                line(ctx, 
                  [
                    [W * 0.5 + Math.cos(q) * 64, H * 0.28 + Math.sin(q) * 64],
                    [W * 0.5 + Math.cos(q) * 70, H * 0.28 + Math.sin(q) * 70],
                  ],
                  a + "99",
                  3,
                );
              }
              const trainX = W * (0.23 + Math.sin(t) * 0.12);
              rect(ctx, 
                W * trainX,
                H * 0.48,
                W * 0.22,
                H * 0.14,
                "#1a211f",
                a + "55",
                3,
              );
              for (let k = 0; k < 3; k++)
                rect(ctx, 
                  W * (trainX + 0.025 + k * 0.065),
                  H * 0.505,
                  W * 0.045,
                  H * 0.045,
                  a + "22",
                  a + "66",
                  2,
                );
              break;
            }
            case "city": {
              // Layered city blocks, window grids and a slow aerial searchlight.
              for (let k = 0; k < 11; k++) {
                const x = W * (0.025 + k * 0.09),
                  h = H * (0.25 + ((k * 13) % 7) * 0.055);
                rect(ctx, 
                  x,
                  H * 0.72 - h,
                  W * 0.075,
                  h,
                  k % 2 ? "#11161a" : "#15191a",
                  a + "33",
                  2,
                );
                for (let y = 0; y < 5; y++)
                  for (let z = 0; z < 3; z++)
                    if ((k + y + z) % 3 === 0)
                      rect(ctx, 
                        x + W * 0.012 + z * W * 0.018,
                        H * 0.72 - h + 22 + y * 35,
                        10,
                        14,
                        a + "66",
                      );
              }
              ctx.save();
              ctx.translate(W * 0.76, H * 0.31);
              ctx.rotate(Math.sin(t) * 0.18);
              polygon(ctx, 
                [
                  [0, 0],
                  [-W * 0.34, H * 0.45],
                  [W * 0.05, H * 0.45],
                ],
                a + "0c",
                null,
              );
              circle(ctx, 0, 0, 16, a + "99");
              ctx.restore();
              break;
            }
            case "dawn": {
              // A broad river horizon with a pale sun emerging behind layered paper hills.
              const sy = H * (0.44 - Math.sin(t) * 0.018);
              circle(ctx, W * 0.72, sy, H * 0.13, a + "20", a + "77", 3);
              for (let k = 0; k < 8; k++)
                line(ctx, 
                  [
                    [W * 0.72 - H * 0.11 + k * 4, sy],
                    [W * 0.72 + H * 0.11 - k * 4, sy],
                  ],
                  a + "55",
                  2,
                );
              polygon(ctx, 
                [
                  [0, H * 0.65],
                  [W * 0.2, H * 0.58],
                  [W * 0.38, H * 0.64],
                  [W * 0.57, H * 0.55],
                  [W * 0.78, H * 0.63],
                  [W, H * 0.57],
                  [W, H],
                  [0, H],
                ],
                "#111614",
                a + "33",
                2,
              );
              polygon(ctx, 
                [
                  [0, H * 0.76],
                  [W * 0.2, H * 0.69],
                  [W * 0.43, H * 0.73],
                  [W * 0.64, H * 0.68],
                  [W, H * 0.74],
                  [W, H],
                  [0, H],
                ],
                "#0c1110",
                a + "44",
                2,
              );
              for (let k = 0; k < 7; k++)
                line(ctx, 
                  [
                    [W * 0.46 + k * 38, H * (0.78 + k * 0.012)],
                    [W * 0.87 - k * 24, H * (0.78 + k * 0.012)],
                  ],
                  a + "44",
                  2,
                );
              break;
            }
            case "tram": {
              // Snowy tram street with overhead wires, old facades and a moving tram.
              for (let k = 0; k < 6; k++) {
                const x = W * (0.03 + k * 0.18);
                rect(ctx, x, H * 0.27, W * 0.14, H * 0.39, "#131714", a + "55", 3);
                for (let j = 0; j < 4; j++)
                  rect(ctx, 
                    x + 14 + j * W * 0.027,
                    H * 0.32,
                    W * 0.014,
                    H * 0.075,
                    a + "30",
                    a + "44",
                    1,
                  );
              }
              line(ctx, 
                [
                  [W * 0.15, H * 0.08],
                  [W * 0.84, H * 0.08],
                ],
                a + "66",
                3,
              );
              line(ctx, 
                [
                  [W * 0.5, H * 0.08],
                  [W * 0.5, H * 0.36],
                ],
                a + "66",
                3,
              );
              const x = W * (0.23 + Math.sin(t) * 0.12);
              rect(ctx, x, H * 0.48, W * 0.31, H * 0.19, "#171c19", a + "99", 4);
              for (let k = 0; k < 4; k++)
                rect(ctx, 
                  x + W * (0.025 + k * 0.07),
                  H * 0.51,
                  W * 0.055,
                  H * 0.075,
                  a + "33",
                  a + "77",
                  2,
                );
              circle(ctx, x + W * 0.08, H * 0.68, 20, ink, a + "77", 4);
              circle(ctx, x + W * 0.25, H * 0.68, 20, ink, a + "77", 4);
              line(ctx, 
                [
                  [W * 0.48, H * 0.48],
                  [W * 0.5, H * 0.11],
                ],
                a + "99",
                3,
              );
              break;
            }
            case "coast": {
              // Winter sea in long analogue bands, a distant breakwater and moving tide.
              const tide = Math.sin(t * 2) * 18;
              polygon(ctx, 
                [
                  [0, H * 0.48],
                  [W * 0.18, H * 0.43],
                  [W * 0.38, H * 0.47],
                  [W * 0.58, H * 0.41],
                  [W * 0.8, H * 0.46],
                  [W, H * 0.4],
                  [W, H],
                  [0, H],
                ],
                "#1a2527",
                a + "44",
                2,
              );
              for (let k = 0; k < 9; k++) {
                const y =
                  H * (0.53 + k * 0.045) + Math.sin(t * 2 + k) * tide * 0.25;
                line(ctx, 
                  [
                    [W * 0.05, y],
                    [W * (0.38 + 0.055 * Math.sin(k)), y + Math.sin(t + k) * 9],
                    [W * 0.94, y],
                  ],
                  a + "55",
                  3,
                );
              }
              polygon(ctx, 
                [
                  [W * 0.65, H * 0.49],
                  [W * 0.78, H * 0.37],
                  [W * 0.9, H * 0.48],
                  [W, H * 0.46],
                  [W, H * 0.65],
                  [W * 0.65, H * 0.65],
                ],
                "#0c1112",
                a + "66",
                3,
              );
              circle(ctx, W * 0.19, H * 0.26, H * 0.08, "#c1b18d18", a + "55", 2);
              break;
            }
            case "mountain": {
              // Mountain railway and a small train moving through layered cut-paper ridges.
              polygon(ctx, 
                [
                  [0, H * 0.66],
                  [W * 0.18, H * 0.22],
                  [W * 0.32, H * 0.58],
                  [W * 0.52, H * 0.12],
                  [W * 0.76, H * 0.65],
                  [W, H * 0.28],
                  [W, H],
                  [0, H],
                ],
                "#141a18",
                a + "44",
                3,
              );
              polygon(ctx, 
                [
                  [0, H * 0.73],
                  [W * 0.23, H * 0.52],
                  [W * 0.43, H * 0.7],
                  [W * 0.69, H * 0.48],
                  [W, H * 0.71],
                  [W, H],
                  [0, H],
                ],
                "#0c1110",
                a + "55",
                2,
              );
              line(ctx, 
                [
                  [W * 0.05, H * 0.79],
                  [W * 0.3, H * 0.69],
                  [W * 0.55, H * 0.74],
                  [W * 0.95, H * 0.58],
                ],
                a + "88",
                4,
              );
              const x = W * (0.14 + Math.sin(t) * 0.3);
              rect(ctx, x, H * 0.57, W * 0.13, H * 0.075, "#202725", a + "99", 3);
              for (let k = 0; k < 3; k++)
                rect(ctx, 
                  x + W * (0.012 + k * 0.039),
                  H * 0.585,
                  W * 0.03,
                  H * 0.032,
                  a + "55",
                  a + "55",
                  1,
                );
              break;
            }
            case "workbench": {
              // A shared experimental bench, modular storage and a slowly moving task lamp.
              rect(ctx, 
                W * 0.08,
                H * 0.19,
                W * 0.48,
                H * 0.32,
                "#101511",
                a + "66",
                4,
              );
              for (let k = 0; k < 5; k++) {
                const x = W * (0.12 + k * 0.085);
                rect(ctx, 
                  x,
                  H * 0.24,
                  100,
                  145,
                  k % 2 ? "#c0b58a10" : "#9ea68b12",
                  a + "55",
                  3,
                );
                line(ctx, 
                  [
                    [x + 12, H * 0.42],
                    [x + 88, H * 0.42],
                  ],
                  a + "55",
                  2,
                );
              }
              rect(ctx, 
                W * 0.06,
                H * 0.7,
                W * 0.73,
                H * 0.06,
                "#101411",
                a + "66",
                3,
              );
              const swing = Math.sin(t * 2) * 24;
              line(ctx, 
                [
                  [W * 0.72, H * 0.03],
                  [W * 0.72 + swing, H * 0.31],
                ],
                a + "77",
                4,
              );
              polygon(ctx, 
                [
                  [W * 0.65 + swing, H * 0.31],
                  [W * 0.8 + swing, H * 0.31],
                  [W * 0.77 + swing, H * 0.39],
                  [W * 0.68 + swing, H * 0.39],
                ],
                "#c5bd8c33",
                a + "88",
                3,
              );
              circle(ctx, W * 0.78, H * 0.59, 38, "#0c100e", a + "77", 3);
              break;
            }
            case "home": {
              // Warm interior with a large window, curtain folds and a table set for company.
              rect(ctx, 
                W * 0.16,
                H * 0.16,
                W * 0.52,
                H * 0.45,
                "#17130f",
                a + "88",
                7,
              );
              rect(ctx, 
                W * 0.19,
                H * 0.19,
                W * 0.46,
                H * 0.39,
                "#c49b6b18",
                a + "22",
                1,
              );
              line(ctx, 
                [
                  [W * 0.42, H * 0.16],
                  [W * 0.42, H * 0.61],
                ],
                a + "77",
                6,
              );
              line(ctx, 
                [
                  [W * 0.16, H * 0.39],
                  [W * 0.68, H * 0.39],
                ],
                a + "77",
                6,
              );
              for (let k = 0; k < 7; k++)
                line(ctx, 
                  [
                    [W * (0.12 + k * 0.025), H * 0.13],
                    [W * (0.12 + k * 0.025), H * 0.66],
                  ],
                  a + "22",
                  3,
                );
              rect(ctx, 
                W * 0.08,
                H * 0.74,
                W * 0.72,
                H * 0.055,
                "#0c100e",
                a + "55",
                3,
              );
              for (let k = 0; k < 4; k++)
                circle(ctx, 
                  W * (0.2 + k * 0.13),
                  H * 0.7,
                  17,
                  a + "22",
                  a + "77",
                  3,
                );
              break;
            }
            case "boiler": {
              // Northern boiler house: pressure vessels, insulated pipes and a softly breathing vent.
              for (let k = 0; k < 4; k++) {
                const x = W * (0.13 + k * 0.18);
                rect(ctx, x, H * 0.32, 112, H * 0.39, "#11191d", a + "88", 5);
                line(ctx, 
                  [
                    [x + 56, H * 0.32],
                    [x + 56, H * 0.2],
                    [x + 118, H * 0.2],
                  ],
                  a + "77",
                  5,
                );
                circle(ctx, x + 56, H * 0.43, 18, "#0a0f11", a + "66", 3);
              }
              line(ctx, 
                [
                  [W * 0.08, H * 0.26],
                  [W * 0.88, H * 0.26],
                  [W * 0.88, H * 0.57],
                ],
                "#b6c0bd88",
                11,
              );
              const steam = Math.sin(t * 2) * 22;
              for (let k = 0; k < 4; k++) {
                ctx.globalAlpha = 0.16;
                circle(ctx, 
                  W * 0.88 + Math.sin(t + k) * 15,
                  H * (0.17 - k * 0.045) - steam * 0.12,
                  22 + k * 8,
                  "#d5d5cb",
                );
              }
              ctx.globalAlpha = 1;
              break;
            }
            case "japan": {
              // Japanese mountain path: a torii gate, distant ridge, stone lantern and slow falling snow.
              polygon(ctx, 
                [
                  [W * 0.05, H * 0.65],
                  [W * 0.28, H * 0.26],
                  [W * 0.5, H * 0.65],
                ],
                "#0a0e0e",
                a + "55",
                3,
              );
              line(ctx, 
                [
                  [W * 0.63, H * 0.37],
                  [W * 0.63, H * 0.68],
                  [W * 0.82, H * 0.68],
                  [W * 0.82, H * 0.37],
                ],
                a + "99",
                12,
              );
              line(ctx, 
                [
                  [W * 0.59, H * 0.37],
                  [W * 0.86, H * 0.37],
                ],
                a + "99",
                14,
              );
              line(ctx, 
                [
                  [W * 0.61, H * 0.3],
                  [W * 0.84, H * 0.3],
                ],
                a + "77",
                7,
              );
              rect(ctx, 
                W * 0.2,
                H * 0.69,
                W * 0.12,
                H * 0.16,
                "#111513",
                a + "66",
                3,
              );
              polygon(ctx, 
                [
                  [W * 0.17, H * 0.69],
                  [W * 0.35, H * 0.69],
                  [W * 0.31, H * 0.65],
                  [W * 0.21, H * 0.65],
                ],
                a + "55",
                a + "77",
                2,
              );
              line(ctx, 
                [
                  [W * 0.12, H],
                  [W * 0.44, H * 0.7],
                  [W * 0.6, H * 0.7],
                  [W * 0.9, H],
                ],
                a + "55",
                4,
              );
              break;
            }
            case "signal": {
              // A quiet room with a single window and a pulse of light held across distance.
              rect(ctx, 
                W * 0.17,
                H * 0.17,
                W * 0.35,
                H * 0.45,
                "#0b0d12",
                a + "66",
                7,
              );
              rect(ctx, W * 0.2, H * 0.2, W * 0.29, H * 0.39, a + "14", a + "22", 1);
              const pulse = 0.55 + 0.35 * Math.sin(t * 2);
              ctx.globalAlpha = pulse;
              ctx.shadowColor = a;
              ctx.shadowBlur = 65;
              circle(ctx, W * 0.79, H * 0.52, 15, a);
              ctx.shadowBlur = 0;
              ctx.globalAlpha = 1;
              for (let k = 0; k < 4; k++) {
                ctx.globalAlpha = 0.12;
                circle(ctx, W * 0.79, H * 0.52, 45 + k * 32, null, a, 2);
              }
              ctx.globalAlpha = 1;
              break;
            }
            case "newyork": {
              // New York at night: deep blocks, lit windows, and a river of reflected light.
              for (let k = 0; k < 10; k++) {
                const x = W * (0.035 + k * 0.096),
                  h = H * (0.28 + ((k * 17) % 6) * 0.055);
                rect(ctx, x, H * 0.71 - h, W * 0.075, h, "#0b1014", a + "44", 2);
                for (let y = 0; y < 5; y++)
                  for (let z = 0; z < 3; z++)
                    if ((k + y + z) % 3 === 0)
                      rect(ctx, 
                        x + 12 + z * 22,
                        H * 0.71 - h + 18 + y * 31,
                        8,
                        12,
                        a + "77",
                      );
              }
              for (let k = 0; k < 8; k++)
                line(ctx, 
                  [
                    [W * 0.5 - k * 42, H * 0.73 + k * 13],
                    [W * 0.5 + k * 55, H * 0.73 + k * 13],
                  ],
                  a + "33",
                  2,
                );
              break;
            }
            case "materials": {
              // Hanging textiles, ceramic slabs and paper studies, with a soft cloth-like sway.
              for (let k = 0; k < 6; k++) {
                const x = W * (0.1 + k * 0.13),
                  sway = Math.sin(t * 2 + k * 0.7) * 14;
                polygon(ctx, 
                  [
                    [x, H * 0.2],
                    [x + 105, H * 0.2],
                    [x + 120 + sway, H * 0.62],
                    [x - 12 + sway, H * 0.62],
                  ],
                  k % 2 ? "#c5b79a17" : "#8d938018",
                  a + "66",
                  3,
                );
                line(ctx, 
                  [
                    [x + 15, H * 0.24],
                    [x + 80 + sway, H * 0.57],
                  ],
                  a + "55",
                  2,
                );
              }
              rect(ctx, 
                W * 0.07,
                H * 0.72,
                W * 0.8,
                H * 0.06,
                "#0b0e0c",
                a + "66",
                3,
              );
              circle(ctx, W * 0.78, H * 0.52, 56, "#b8a68a18", a + "77", 4);
              break;
            }
            case "theatre": {
              // Small projection room, a floating beam and receding rows of seats.
              rect(ctx, 
                W * 0.25,
                H * 0.17,
                W * 0.5,
                H * 0.36,
                "#11110e",
                a + "88",
                5,
              );
              const beam = ctx.createLinearGradient(
                W * 0.12,
                H * 0.45,
                W * 0.5,
                H * 0.32,
              );
              beam.addColorStop(0, a + "00");
              beam.addColorStop(1, a + "28");
              polygon(ctx, 
                [
                  [W * 0.1, H * 0.41],
                  [W * 0.52, H * 0.27],
                  [W * 0.52, H * 0.58],
                ],
                beam,
                null,
              );
              for (let row = 0; row < 4; row++)
                rect(ctx, 
                  W * (0.08 - row * 0.025),
                  H * (0.65 + row * 0.07),
                  W * (0.84 + row * 0.05),
                  20,
                  "#090b0a",
                  a + "33",
                  2,
                );
              const reel = t * 2;
              circle(ctx, W * 0.16, H * 0.3, 42, "#101310", a + "77", 4);
              circle(ctx, W * 0.16, H * 0.3, 12, a + "44", a + "77", 3);
              line(ctx, 
                [
                  [W * 0.16, H * 0.3],
                  [
                    W * 0.16 + Math.cos(reel) * 35,
                    H * 0.3 + Math.sin(reel) * 35,
                  ],
                ],
                a + "77",
                3,
              );
              break;
            }
            case "road": {
              // Empty winter road to a low horizon, roadside reflectors passing at a crawl.
              polygon(ctx, 
                [
                  [W * 0.36, H * 0.57],
                  [W * 0.64, H * 0.57],
                  [W * 0.98, H],
                  [W * 0.02, H],
                ],
                "#080d11",
                a + "33",
                2,
              );
              line(ctx, 
                [
                  [W * 0.49, H * 0.59],
                  [W * 0.43, H],
                ],
                a + "88",
                5,
              );
              line(ctx, 
                [
                  [W * 0.51, H * 0.59],
                  [W * 0.57, H],
                ],
                a + "88",
                5,
              );
              for (let k = 0; k < 9; k++) {
                const y = H * (0.61 + k * 0.045);
                rect(ctx, W * (0.27 - k * 0.024), y, 10, 8, a + "99");
                rect(ctx, W * (0.73 + k * 0.024), y, 10, 8, a + "99");
              }
              const head = Math.sin(t) * 0.18;
              circle(ctx, W * 0.5, H * 0.53, 24, a + "22", a + "77", 3);
              line(ctx, 
                [
                  [W * 0.5, H * 0.53],
                  [W * (0.5 + head), H * 0.53 - H * 0.05],
                ],
                a + "99",
                3,
              );
              break;
            }
            case "morning": {
              const rise = Math.sin(t) * 0.012;
              circle(ctx, 
                W * 0.72,
                H * (0.42 - rise),
                H * 0.12,
                a + "55",
                a + "77",
                3,
              );
              polygon(ctx, 
                [
                  [0, H * 0.65],
                  [W * 0.16, H * 0.59],
                  [W * 0.33, H * 0.66],
                  [W * 0.51, H * 0.58],
                  [W * 0.72, H * 0.65],
                  [W, H * 0.57],
                  [W, H],
                  [0, H],
                ],
                "#111512",
                a + "33",
                2,
              );
              polygon(ctx, 
                [
                  [0, H * 0.77],
                  [W * 0.23, H * 0.69],
                  [W * 0.45, H * 0.76],
                  [W * 0.71, H * 0.68],
                  [W, H * 0.75],
                  [W, H],
                  [0, H],
                ],
                "#0a0e0c",
                a + "44",
                2,
              );
              for (let k = 0; k < 8; k++) {
                const x = W * (0.08 + k * 0.115),
                  y = H * (0.57 + Math.sin(k * 2) * 0.035);
                line(ctx, 
                  [
                    [x, y + 95],
                    [x, y],
                    [x - 24, y + 24],
                    [x, y],
                    [x + 24, y + 18],
                  ],
                  "#090c0a",
                  8,
                );
              }
              break;
            }
            case "glasshouse": {
              for (let k = 0; k < 7; k++) {
                const x = W * (0.12 + k * 0.12);
                line(ctx, 
                  [
                    [x, H * 0.1],
                    [x, H * 0.78],
                  ],
                  a + "66",
                  4,
                );
                line(ctx, 
                  [
                    [x - W * 0.055, H * 0.78],
                    [x, H * 0.1],
                    [x + W * 0.055, H * 0.78],
                  ],
                  a + "33",
                  2,
                );
              }
              line(ctx, 
                [
                  [W * 0.1, H * 0.78],
                  [W * 0.9, H * 0.78],
                ],
                a + "88",
                5,
              );
              for (let k = 0; k < 9; k++) {
                const x = W * (0.17 + k * 0.085),
                  sway = Math.sin(t * 2 + k) * 18;
                line(ctx, 
                  [
                    [x, H * 0.78],
                    [x + sway, H * (0.47 + (k % 3) * 0.045)],
                  ],
                  a + "77",
                  4,
                );
                circle(ctx, 
                  x + sway,
                  H * (0.48 + (k % 3) * 0.045),
                  24,
                  a + "20",
                  a + "66",
                  2,
                );
              }
              break;
            }
            case "canal": {
              for (let k = 0; k < 5; k++) {
                const x = W * (0.02 + k * 0.2);
                rect(ctx, 
                  x,
                  H * (0.22 + (k % 2) * 0.04),
                  W * 0.16,
                  H * 0.42,
                  "#111719",
                  a + "55",
                  3,
                );
                for (let q = 0; q < 3; q++)
                  rect(ctx, 
                    x + W * (0.025 + q * 0.045),
                    H * 0.29,
                    W * 0.022,
                    H * 0.07,
                    a + "33",
                    a + "44",
                    1,
                  );
              }
              ctx.beginPath();
              ctx.moveTo(W * 0.28, H * 0.56);
              ctx.quadraticCurveTo(W * 0.5, H * 0.28, W * 0.72, H * 0.56);
              ctx.strokeStyle = a + "88";
              ctx.lineWidth = 12;
              ctx.stroke();
              polygon(ctx, 
                [
                  [W * 0.3, H * 0.58],
                  [W * 0.7, H * 0.58],
                  [W * 0.96, H],
                  [W * 0.04, H],
                ],
                "#0b1214",
                a + "55",
                3,
              );
              for (let k = 0; k < 11; k++) {
                const y = H * (0.64 + k * 0.032),
                  shift = Math.sin(t * 2 + k) * 12;
                line(ctx, 
                  [
                    [W * 0.12, y],
                    [W * 0.5 + shift, y + 5],
                    [W * 0.88, y],
                  ],
                  a + "55",
                  2,
                );
              }
              break;
            }
            case "observatory": {
              rect(ctx, 
                W * 0.16,
                H * 0.57,
                W * 0.68,
                H * 0.27,
                "#111319",
                a + "55",
                3,
              );
              ctx.beginPath();
              ctx.arc(W * 0.5, H * 0.58, W * 0.3, Math.PI, TAU);
              ctx.strokeStyle = a + "88";
              ctx.lineWidth = 8;
              ctx.stroke();
              ctx.save();
              ctx.translate(W * 0.5, H * 0.58);
              ctx.rotate(Math.sin(t) * 0.16);
              line(ctx, 
                [
                  [0, 0],
                  [W * 0.2, -H * 0.23],
                ],
                a + "bb",
                13,
              );
              circle(ctx, W * 0.2, -H * 0.23, 20, a + "33", a + "99", 3);
              ctx.restore();
              for (let k = 0; k < 4; k++)
                circle(ctx, 
                  W * 0.5,
                  H * 0.39,
                  H * (0.1 + k * 0.055),
                  null,
                  a + "22",
                  2,
                );
              for (let k = 0; k < 24; k++) {
                const q = (k * TAU) / 24;
                circle(ctx, 
                  W * (0.5 + Math.cos(q) * 0.39),
                  H * (0.39 + Math.sin(q) * 0.39),
                  3,
                  a + "88",
                );
              }
              break;
            }
            case "corridor": {
              polygon(ctx, 
                [
                  [W * 0.18, H * 0.18],
                  [W * 0.82, H * 0.18],
                  [W, H],
                  [0, H],
                ],
                "#121512",
                a + "33",
                3,
              );
              line(ctx, 
                [
                  [W * 0.18, H * 0.18],
                  [0, H],
                ],
                a + "88",
                5,
              );
              line(ctx, 
                [
                  [W * 0.82, H * 0.18],
                  [W, H],
                ],
                a + "88",
                5,
              );
              for (let k = 0; k < 5; k++) {
                const x = W * (0.27 + k * 0.115),
                  y = H * (0.28 + k * 0.018),
                  w = W * (0.085 - k * 0.009),
                  h = H * (0.23 - k * 0.018);
                rect(ctx, x, y, w, h, "#171a16", a + "88", 3);
                rect(ctx, x + 10, y + 10, w - 20, h - 20, a + "12", a + "44", 1);
                circle(ctx, x + w * 0.5, y + h * 0.5, Math.max(4, 12 - k), a + "55");
              }
              for (let k = 0; k < 4; k++)
                circle(ctx, 
                  W * (0.3 + k * 0.13),
                  H * 0.12,
                  12,
                  a + "66",
                  a + "88",
                  2,
                );
              break;
            }
            case "lantern": {
              for (let k = 0; k < 6; k++) {
                const x = W * (0.08 + k * 0.17),
                  h = H * (0.26 + (k % 3) * 0.08);
                rect(ctx, x, H * 0.68 - h, W * 0.12, h, "#111411", a + "55", 3);
                line(ctx, 
                  [
                    [x + W * 0.06, H * 0.68 - h],
                    [x + W * 0.06, H * 0.16],
                  ],
                  a + "33",
                  2,
                );
              }
              for (let k = 0; k < 5; k++) {
                const x = W * (0.18 + k * 0.16),
                  y = H * (0.25 + (k % 2) * 0.06),
                  glow = 0.7 + 0.3 * Math.sin(t * 2 + k);
                ctx.globalAlpha = glow;
                rect(ctx, x, y, W * 0.045, H * 0.09, "#c18c5a33", a + "99", 3);
                circle(ctx, x + W * 0.022, y + H * 0.045, 30, null, a + "55", 2);
                ctx.globalAlpha = 1;
              }
              break;
            }
            case "harbour": {
              polygon(ctx, 
                [
                  [0, H * 0.56],
                  [W * 0.2, H * 0.49],
                  [W * 0.35, H * 0.55],
                  [W * 0.52, H * 0.48],
                  [W * 0.7, H * 0.54],
                  [W, H * 0.5],
                  [W, H],
                  [0, H],
                ],
                "#121b1e",
                a + "44",
                2,
              );
              line(ctx, 
                [
                  [W * 0.08, H * 0.5],
                  [W * 0.92, H * 0.5],
                ],
                a + "66",
                3,
              );
              const ferryX = W * (0.33 + Math.sin(t) * 0.15);
              polygon(ctx, 
                [
                  [ferryX, H * 0.48],
                  [ferryX + W * 0.2, H * 0.48],
                  [ferryX + W * 0.17, H * 0.57],
                  [ferryX + W * 0.04, H * 0.57],
                ],
                "#161d1e",
                a + "99",
                3,
              );
              rect(ctx, 
                ferryX + W * 0.055,
                H * 0.42,
                W * 0.09,
                H * 0.06,
                a + "22",
                a + "77",
                2,
              );
              for (let k = 0; k < 9; k++) {
                const y = H * (0.63 + k * 0.034);
                line(ctx, 
                  [
                    [W * 0.2, y],
                    [W * 0.48 + Math.sin(t * 2 + k) * 24, y + 4],
                    [W * 0.78, y],
                  ],
                  a + "44",
                  2,
                );
              }
              break;
            }
            case "underpass": {
              polygon(ctx, 
                [
                  [W * 0.18, H * 0.12],
                  [W * 0.82, H * 0.12],
                  [W, H],
                  [0, H],
                ],
                "#111512",
                a + "55",
                3,
              );
              for (let k = 0; k < 8; k++) {
                const x = W * (0.2 + k * 0.085),
                  top = H * (0.14 + k * 0.035);
                line(ctx, 
                  [
                    [x, top],
                    [W * (0.08 + k * 0.015), H],
                    [W * (0.92 - k * 0.015), H],
                    [W - x, top],
                  ],
                  a + "33",
                  3,
                );
              }
              const beamX = W * (0.5 + 0.42 * Math.sin(t)),
                beam = ctx.createLinearGradient(beamX - 100, 0, beamX + 100, 0);
              beam.addColorStop(0, a + "00");
              beam.addColorStop(0.5, a + "20");
              beam.addColorStop(1, a + "00");
              rect(ctx, 0, H * 0.2, W, H * 0.68, beam);
              line(ctx, 
                [
                  [W * 0.5, H * 0.28],
                  [W * 0.5, H],
                ],
                a + "66",
                3,
              );
              break;
            }
            case "field": {
              polygon(ctx, 
                [
                  [0, H * 0.58],
                  [W * 0.18, H * 0.52],
                  [W * 0.38, H * 0.57],
                  [W * 0.62, H * 0.5],
                  [W * 0.82, H * 0.56],
                  [W, H * 0.52],
                  [W, H],
                  [0, H],
                ],
                "#111612",
                a + "44",
                2,
              );
              line(ctx, 
                [
                  [W * 0.27, H * 0.58],
                  [W * 0.31, H * 0.17],
                  [W * 0.35, H * 0.58],
                ],
                a + "88",
                4,
              );
              line(ctx, 
                [
                  [W * 0.22, H * 0.34],
                  [W * 0.4, H * 0.34],
                ],
                a + "66",
                3,
              );
              const pulse = 0.55 + 0.35 * Math.sin(t * 2);
              ctx.globalAlpha = pulse;
              circle(ctx, W * (0.68 + Math.sin(t) * 0.18), H * 0.48, 13, a);
              ctx.globalAlpha = 1;
              for (let k = 0; k < 5; k++) {
                ctx.globalAlpha = 0.1;
                circle(ctx, 
                  W * (0.68 + Math.sin(t) * 0.18),
                  H * 0.48,
                  42 + k * 26,
                  null,
                  a,
                  2,
                );
              }
              ctx.globalAlpha = 1;
              break;
            }
            case "kiln": {
              rect(ctx, 
                W * 0.18,
                H * 0.16,
                W * 0.64,
                H * 0.66,
                "#100f0d",
                a + "88",
                5,
              );
              ctx.beginPath();
              ctx.arc(W * 0.5, H * 0.48, W * 0.24, Math.PI, TAU);
              ctx.lineTo(W * 0.74, H * 0.78);
              ctx.lineTo(W * 0.26, H * 0.78);
              ctx.closePath();
              ctx.fillStyle = "#17110d";
              ctx.fill();
              ctx.strokeStyle = a + "88";
              ctx.lineWidth = 6;
              ctx.stroke();
              const heat = 0.5 + 0.5 * Math.sin(t * 1.5);
              for (let k = 0; k < 5; k++) {
                const r = H * (0.045 + k * 0.045);
                ctx.globalAlpha = 0.1 + heat * 0.08;
                circle(ctx, W * 0.5, H * 0.55, r, null, a, 3);
              }
              ctx.globalAlpha = 1;
              for (let k = 0; k < 4; k++) {
                const x = W * (0.34 + k * 0.105),
                  y = H * (0.58 + (k % 2) * 0.035);
                polygon(ctx, 
                  [
                    [x, y],
                    [x + W * 0.055, y - 22],
                    [x + W * 0.09, y + 8],
                    [x + W * 0.035, y + 28],
                  ],
                  "#c5a17a18",
                  a + "77",
                  3,
                );
              }
              line(ctx, 
                [
                  [W * 0.28, H * 0.78],
                  [W * 0.72, H * 0.78],
                ],
                a + "99",
                4,
              );
              break;
            }
            case "gallery": {
              rect(ctx, 0, H * 0.12, W, H * 0.72, "#171814", a + "44", 3);
              for (let k = 0; k < 5; k++) {
                const x = W * (0.11 + k * 0.17),
                  y = H * (0.28 + Math.sin(t + k * 0.45) * 0.012),
                  w = W * 0.115,
                  h = H * 0.34;
                rect(ctx, x, y, w, h, "#0d100e", a + "66", 3);
                polygon(ctx, 
                  [
                    [x + 18, y + h * 0.18],
                    [x + w * 0.72, y + 12],
                    [x + w - 14, y + h * 0.7],
                    [x + w * 0.26, y + h - 12],
                  ],
                  "#b9ad9218",
                  a + "88",
                  3,
                );
                line(ctx, 
                  [
                    [x + w * 0.16, y + h * 0.82],
                    [x + w * 0.84, y + h * 0.82],
                  ],
                  a + "55",
                  2,
                );
              }
              break;
            }
            case "edit": {
              rect(ctx, 
                W * 0.08,
                H * 0.17,
                W * 0.84,
                H * 0.66,
                "#0d1210",
                a + "66",
                3,
              );
              for (let k = 0; k < 8; k++) {
                const y = H * (0.25 + k * 0.067);
                line(ctx, 
                  [
                    [W * 0.11, y],
                    [W * 0.88, y],
                  ],
                  a + "33",
                  2,
                );
                for (let j = 0; j < 4; j++) {
                  const x = W * (0.16 + j * 0.18 + ((k + j) % 2) * 0.035),
                    ww = W * (0.08 + ((k * 3 + j) % 3) * 0.025);
                  rect(ctx, 
                    x,
                    y - 18,
                    ww,
                    26,
                    k % 2 ? "#a8b9a51a" : "#d4b98b18",
                    a + "55",
                    2,
                  );
                }
              }
              const px = W * (0.2 + 0.62 * ((t / TAU) % 1));
              line(ctx, 
                [
                  [px, H * 0.19],
                  [px, H * 0.81],
                ],
                a + "cc",
                3,
              );
              circle(ctx, px, H * 0.19, 7, a);
              break;
            }
            case "bus": {
              rect(ctx, 
                W * 0.07,
                H * 0.1,
                W * 0.86,
                H * 0.72,
                "#111315",
                a + "66",
                5,
              );
              for (let k = 0; k < 4; k++) {
                const x = W * (0.12 + k * 0.19);
                rect(ctx, x, H * 0.2, W * 0.16, H * 0.42, "#111a1d", a + "88", 3);
                for (let j = 0; j < 6; j++) {
                  const bx = x + W * (0.015 + j * 0.023),
                    shift = Math.sin(t * 2 + j + k) * H * 0.025;
                  line(ctx, 
                    [
                      [bx, H * 0.24 + shift],
                      [bx + W * 0.045, H * 0.55 + shift],
                    ],
                    a + "33",
                    2,
                  );
                }
              }
              line(ctx, 
                [
                  [W * 0.1, H * 0.68],
                  [W * 0.9, H * 0.68],
                ],
                a + "77",
                4,
              );
              circle(ctx, W * 0.19, H * 0.72, 20, null, a + "66", 3);
              circle(ctx, W * 0.81, H * 0.72, 20, null, a + "66", 3);
              const streak = W * (0.18 + 0.64 * ((t / TAU) % 1));
              ctx.globalAlpha = 0.22;
              line(ctx, 
                [
                  [streak, H * 0.16],
                  [streak + W * 0.08, H * 0.62],
                ],
                a,
                5,
              );
              ctx.globalAlpha = 1;
              break;
            }
            case "rooftop": {
              polygon(ctx, 
                [
                  [0, H * 0.55],
                  [W * 0.16, H * 0.49],
                  [W * 0.31, H * 0.56],
                  [W * 0.48, H * 0.45],
                  [W * 0.68, H * 0.53],
                  [W * 0.84, H * 0.47],
                  [W, H * 0.52],
                  [W, H],
                  [0, H],
                ],
                "#11171a",
                a + "55",
                3,
              );
              for (let k = 0; k < 9; k++) {
                const x = W * (0.04 + k * 0.105),
                  h = H * (0.18 + ((k * 7) % 5) * 0.045);
                rect(ctx, x, H * 0.72 - h, W * 0.075, h, "#101619", a + "55", 2);
                for (let j = 0; j < 3; j++)
                  rect(ctx, 
                    x + W * (0.012 + j * 0.022),
                    H * 0.72 - h + H * 0.05,
                    W * 0.012,
                    H * 0.025,
                    a + "66",
                  );
              }
              for (let k = 0; k < 4; k++) {
                const x = W * (0.2 + k * 0.2);
                line(ctx, 
                  [
                    [x, H * 0.5],
                    [x, H * 0.2],
                  ],
                  a + "88",
                  3,
                );
                circle(ctx, x, H * 0.2, 5, a);
              }
              const sweep = W * (0.5 + 0.42 * Math.sin(t * 0.5));
              ctx.globalAlpha = 0.08;
              polygon(ctx, 
                [
                  [sweep, H * 0.1],
                  [sweep - W * 0.22, H * 0.58],
                  [sweep + W * 0.22, H * 0.58],
                ],
                a,
                null,
              );
              ctx.globalAlpha = 1;
              break;
            }
            case "printroom": {
              rect(ctx, 
                W * 0.12,
                H * 0.19,
                W * 0.76,
                H * 0.6,
                "#111310",
                a + "66",
                4,
              );
              for (let k = 0; k < 4; k++) {
                const y = H * (0.28 + k * 0.12);
                rect(ctx, 
                  W * 0.19,
                  y,
                  W * 0.62,
                  H * 0.075,
                  k % 2 ? "#d2c3a318" : "#b7b5a018",
                  a + "55",
                  2,
                );
                circle(ctx, W * 0.22, y + H * 0.037, 6, a + "99");
                circle(ctx, W * 0.78, y + H * 0.037, 6, a + "99");
              }
              circle(ctx, W * 0.5, H * 0.52, H * 0.16, "#0c0f0d", a + "99", 4);
              circle(ctx, W * 0.5, H * 0.52, H * 0.11, null, a + "55", 2);
              for (let k = 0; k < 8; k++) {
                const q = t + (k * TAU) / 8;
                line(ctx, 
                  [
                    [
                      W * 0.5 + Math.cos(q) * H * 0.12,
                      H * 0.52 + Math.sin(q) * H * 0.12,
                    ],
                    [
                      W * 0.5 + Math.cos(q) * H * 0.16,
                      H * 0.52 + Math.sin(q) * H * 0.16,
                    ],
                  ],
                  a + "77",
                  3,
                );
              }
              break;
            }
            case "table": {
              polygon(ctx, 
                [
                  [W * 0.1, H * 0.5],
                  [W * 0.9, H * 0.5],
                  [W * 0.98, H * 0.78],
                  [W * 0.02, H * 0.78],
                ],
                "#141916",
                a + "77",
                4,
              );
              rect(ctx, 
                W * 0.19,
                H * 0.26,
                W * 0.62,
                H * 0.23,
                "#0c100e",
                a + "88",
                4,
              );
              for (let k = 0; k < 9; k++) {
                const x = W * (0.25 + k * 0.062);
                circle(ctx, 
                  x,
                  H * 0.36,
                  9,
                  k % 3 === 0 ? a + "77" : "#111614",
                  a + "88",
                  2,
                );
              }
              for (let k = 0; k < 4; k++) {
                const x = W * (0.28 + k * 0.15),
                  bend = Math.sin(t * 1.5 + k) * 28;
                ctx.beginPath();
                ctx.moveTo(x, H * 0.48);
                ctx.bezierCurveTo(
                  x - 80,
                  H * 0.62 + bend,
                  x + 100,
                  H * 0.7 - bend,
                  x + W * 0.03,
                  H * 0.88,
                );
                ctx.strokeStyle = a + "66";
                ctx.lineWidth = 4;
                ctx.stroke();
              }
              for (let k = 0; k < 3; k++)
                circle(ctx, W * (0.35 + k * 0.15), H * 0.17, 5, a);
              break;
            }
            case "winterroad": {
              polygon(ctx, 
                [
                  [0, H * 0.54],
                  [W * 0.25, H * 0.48],
                  [W * 0.5, H * 0.52],
                  [W * 0.75, H * 0.48],
                  [W, H * 0.54],
                  [W, H],
                  [0, H],
                ],
                "#101619",
                a + "44",
                2,
              );
              for (let k = 0; k < 7; k++) {
                const y = H * (0.6 + k * 0.045);
                line(ctx, 
                  [
                    [W * 0.5, y],
                    [W * (0.05 + k * 0.02), H * 0.96],
                  ],
                  a + "33",
                  2,
                );
                line(ctx, 
                  [
                    [W * 0.5, y],
                    [W * (0.95 - k * 0.02), H * 0.96],
                  ],
                  a + "33",
                  2,
                );
              }
              for (let k = 0; k < 5; k++) {
                const x = W * (0.1 + (((t / TAU) * 1.4 + k * 0.23) % 1) * 0.8),
                  y = H * (0.46 + (k % 2) * 0.04);
                ctx.globalAlpha = 0.18;
                line(ctx, 
                  [
                    [x - W * 0.07, y],
                    [x + W * 0.07, y],
                  ],
                  a,
                  5,
                );
                circle(ctx, x, y, 5, a + "bb");
              }
              ctx.globalAlpha = 1;
              break;
            }
            case "deck": {
              line(ctx, 
                [
                  [0, H * 0.42],
                  [W, H * 0.42],
                ],
                a + "88",
                3,
              );
              polygon(ctx, 
                [
                  [0, H * 0.46],
                  [W * 0.22, H * 0.43],
                  [W * 0.5, H * 0.47],
                  [W * 0.78, H * 0.43],
                  [W, H * 0.46],
                  [W, H],
                  [0, H],
                ],
                "#10191b",
                a + "44",
                2,
              );
              for (let k = 0; k < 10; k++) {
                const y = H * (0.53 + k * 0.04),
                  wave = Math.sin(t * 1.6 + k) * 18;
                line(ctx, 
                  [
                    [W * 0.04, y],
                    [W * 0.32, y + wave],
                    [W * 0.68, y - wave * 0.5],
                    [W * 0.96, y],
                  ],
                  a + "44",
                  2,
                );
              }
              for (let k = 0; k < 5; k++) {
                const x = W * (0.08 + k * 0.21);
                line(ctx, 
                  [
                    [x, H * 0.2],
                    [x, H * 0.42],
                  ],
                  a + "66",
                  4,
                );
                line(ctx, 
                  [
                    [x, H * 0.24],
                    [x + W * 0.21, H * 0.24],
                  ],
                  a + "44",
                  2,
                );
              }
              break;
            }
            case "trainwindow": {
              rect(ctx, 
                W * 0.06,
                H * 0.1,
                W * 0.88,
                H * 0.7,
                "#0d1110",
                a + "99",
                6,
              );
              for (let k = 0; k < 7; k++) {
                const shift = ((t / TAU) * W * 0.28 + k * W * 0.17) % W,
                  base = H * (0.45 + (k % 3) * 0.07);
                polygon(ctx, 
                  [
                    [shift - W * 0.13, base],
                    [shift, base - H * (0.14 + (k % 2) * 0.08)],
                    [shift + W * 0.13, base],
                    [shift + W * 0.13, H * 0.75],
                    [shift - W * 0.13, H * 0.75],
                  ],
                  k % 2 ? "#171e1a" : "#1b2424",
                  a + "44",
                  2,
                );
              }
              line(ctx, 
                [
                  [W * 0.08, H * 0.22],
                  [W * 0.92, H * 0.22],
                ],
                a + "66",
                3,
              );
              line(ctx, 
                [
                  [W * 0.08, H * 0.77],
                  [W * 0.92, H * 0.77],
                ],
                a + "66",
                3,
              );
              const glint = W * (0.18 + 0.64 * ((t / TAU) % 1));
              ctx.globalAlpha = 0.22;
              line(ctx, 
                [
                  [glint, H * 0.12],
                  [glint + W * 0.08, H * 0.76],
                ],
                a,
                4,
              );
              ctx.globalAlpha = 1;
              break;
            }
          }
          ctx.restore();
}
