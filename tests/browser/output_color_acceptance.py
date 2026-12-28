from __future__ import annotations

import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 4175
BASE_URL = f"http://127.0.0.1:{PORT}/"


def wait_for_server(process: subprocess.Popen) -> None:
    for _ in range(60):
        if process.poll() is not None:
            raise RuntimeError("Static server exited before becoming ready.")
        try:
            urllib.request.urlopen(BASE_URL, timeout=1).close()
            return
        except Exception:
            time.sleep(0.25)
    raise TimeoutError("Static server did not become ready.")


def main() -> None:
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server(server)
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            page = browser.new_page(viewport={"width": 960, "height": 720})
            errors: list[str] = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(BASE_URL, wait_until="networkidle")

            result = page.evaluate(
                """async () => {
                  const { createBrowserSvgRasterizer } =
                    await import("./js/output/create-png-frame-exporter.js");

                  const requestedContexts = [];
                  const actualContexts = [];
                  function createInstrumentedCanvas() {
                    const canvas = document.createElement("canvas");
                    const nativeGetContext = canvas.getContext.bind(canvas);
                    Object.defineProperty(canvas, "getContext", {
                      configurable: true,
                      value(type, options) {
                        const context = nativeGetContext(type, options);
                        if (type === "2d" && options) {
                          requestedContexts.push({ ...options });
                          actualContexts.push(context?.getContextAttributes?.() ?? null);
                        }
                        return context;
                      },
                    });
                    return canvas;
                  }

                  const rasterize = createBrowserSvgRasterizer({
                    createImage: () => new Image(),
                    createCanvas: createInstrumentedCanvas,
                    createObjectURL: blob => URL.createObjectURL(blob),
                    revokeObjectURL: url => URL.revokeObjectURL(url),
                  });
                  const svg = [
                    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">',
                    '<rect x="8" y="8" width="24" height="48" fill="#ff0000" fill-opacity="0.5"/>',
                    '</svg>',
                  ].join("");

                  async function pixels(blob, width = 64, height = 64) {
                    const bitmap = await createImageBitmap(blob);
                    try {
                      const canvas = document.createElement("canvas");
                      canvas.width = width;
                      canvas.height = height;
                      const context = canvas.getContext("2d", { willReadFrequently: true });
                      context.clearRect(0, 0, width, height);
                      context.drawImage(bitmap, 0, 0, width, height);
                      const pixel = (x, y) =>
                        [...context.getImageData(x, y, 1, 1).data];
                      return {
                        inside: pixel(16, 16),
                        outside: pixel(48, 16),
                      };
                    } finally {
                      bitmap.close?.();
                    }
                  }

                  const transparentPng = await rasterize(svg, {
                    width: 64, height: 64, background: null, colorSpace: "srgb",
                  });
                  const transparentPixels = await pixels(transparentPng.blob);
                  if (transparentPixels.inside[3] < 120 ||
                      transparentPixels.inside[3] > 136 ||
                      transparentPixels.outside[3] !== 0)
                    throw new Error("Transparent PNG alpha pixels are incorrect: " +
                      JSON.stringify(transparentPixels));

                  const opaquePng = await rasterize(svg, {
                    width: 64, height: 64, background: "#102030", colorSpace: "srgb",
                  });
                  const opaquePixels = await pixels(opaquePng.blob);
                  if (opaquePixels.outside[0] !== 16 ||
                      opaquePixels.outside[1] !== 32 ||
                      opaquePixels.outside[2] !== 48 ||
                      opaquePixels.outside[3] !== 255)
                    throw new Error("Opaque PNG background pixel is incorrect: " +
                      JSON.stringify(opaquePixels));

                  const p3Png = await rasterize(svg, {
                    width: 64, height: 64, background: null, colorSpace: "display-p3",
                  });
                  const p3Pixels = await pixels(p3Png.blob);
                  if (p3Pixels.outside[3] !== 0)
                    throw new Error("Display-P3 PNG export lost transparency.");

                  if (typeof MediaRecorder !== "function" ||
                      typeof HTMLCanvasElement.prototype.captureStream !== "function")
                    throw new Error("Chromium test runtime lacks MediaRecorder or Canvas captureStream.");

                  const mimeCandidates = [
                    "video/webm;codecs=vp8",
                    "video/webm;codecs=vp9",
                    "video/webm",
                  ];
                  const mimeType = mimeCandidates.find(type => MediaRecorder.isTypeSupported(type));
                  if (!mimeType)
                    throw new Error("Chromium has no supported WebM MediaRecorder codec.");

                  async function recordWebM({ alpha, backgroundColor, colorSpace }) {
                    let canvasRequest = null;
                    let canvasActual = null;
                    let delivered = null;
                    const exporter = (await import("./js/output/create-webm-video-exporter.js"))
                      .createWebMVideoExporter({
                        renderFrame: async () => ({ blob: transparentPng.blob }),
                        mediaRuntime: {},
                        createCanvas: () => {
                          const canvas = document.createElement("canvas");
                          const nativeGetContext = canvas.getContext.bind(canvas);
                          Object.defineProperty(canvas, "getContext", {
                            configurable: true,
                            value(type, options) {
                              const context = nativeGetContext(type, options);
                              if (type === "2d") {
                                canvasRequest = { ...options };
                                canvasActual = context?.getContextAttributes?.() ?? null;
                              }
                              return context;
                            },
                          });
                          return canvas;
                        },
                        createImageBitmap: blob => createImageBitmap(blob),
                        createMediaRecorder: (stream, options) => new MediaRecorder(stream, options),
                        isTypeSupported: type => MediaRecorder.isTypeSupported(type),
                        download: (blob, filename, type) => { delivered = { blob, filename, type }; },
                        waitFrame: milliseconds =>
                          new Promise(resolve => setTimeout(resolve, Math.max(1, milliseconds))),
                      });
                    const project = {
                      id: "output-color-test-project",
                      name: "OUTPUT COLOR TEST",
                      settings: { fps: 12 },
                      scenes: [{ id: "scene-color-test", name: "COLOR TEST" }],
                      assets: [],
                      timeline: { tracks: [] },
                    };
                    const profile = {
                      id: "output-color-test-profile",
                      name: "COLOR ACCEPTANCE",
                      format: "webm-video",
                      width: 64,
                      height: 64,
                      fps: 12,
                      audio: false,
                      alpha,
                      colorSpace,
                      backgroundColor,
                      frameRange: { startFrame: 0, endFrameExclusive: 6 },
                      encoder: {
                        mimeType,
                        videoBitrateBps: 700000,
                        audioBitrateBps: null,
                      },
                    };
                    const exported = await exporter({
                      project,
                      profile,
                      sceneId: "scene-color-test",
                    });
                    if (!exported.blob || exported.blob.size === 0 ||
                        !exported.blob.type.startsWith("video/webm") ||
                        !delivered || delivered.blob.size === 0 ||
                        !delivered.blob.type.startsWith("video/webm"))
                      throw new Error("WebM exporter did not deliver a non-empty video/webm blob.");

                    const url = URL.createObjectURL(exported.blob);
                    const video = document.createElement("video");
                    video.muted = true;
                    video.playsInline = true;
                    video.preload = "auto";
                    video.src = url;
                    document.body.append(video);
                    try {
                      await new Promise((resolve, reject) => {
                        const timeout = setTimeout(
                          () => reject(new Error("Recorded WebM did not decode before timeout.")),
                          8000,
                        );
                        video.addEventListener("loadeddata", () => {
                          clearTimeout(timeout);
                          resolve();
                        }, { once: true });
                        video.addEventListener("error", () => {
                          clearTimeout(timeout);
                          reject(new Error("Recorded WebM failed browser decoding."));
                        }, { once: true });
                        video.load();
                      });
                      const probe = document.createElement("canvas");
                      probe.width = 64;
                      probe.height = 64;
                      const context = probe.getContext("2d", { alpha: true, willReadFrequently: true });
                      context.drawImage(video, 0, 0, 64, 64);
                      const outside = [...context.getImageData(48, 16, 1, 1).data];
                      return {
                        mimeType: exported.mimeType,
                        filename: exported.filename,
                        byteLength: exported.blob.size,
                        frameCount: exported.frameCount,
                        requestedCanvas: canvasRequest,
                        actualCanvas: canvasActual,
                        decodedOutsidePixel: outside,
                      };
                    } finally {
                      video.remove();
                      URL.revokeObjectURL(url);
                    }
                  }

                  const opaqueWebM = await recordWebM({
                    alpha: false,
                    backgroundColor: "#102030",
                    colorSpace: "display-p3",
                  });
                  const opaquePixel = opaqueWebM.decodedOutsidePixel;
                  if (opaqueWebM.requestedCanvas?.alpha !== false ||
                      opaqueWebM.requestedCanvas?.colorSpace !== "display-p3" ||
                      opaquePixel[3] < 250 ||
                      Math.abs(opaquePixel[0] - 16) > 24 ||
                      Math.abs(opaquePixel[1] - 32) > 24 ||
                      Math.abs(opaquePixel[2] - 48) > 24)
                    throw new Error("Opaque WebM background/color-space acceptance failed: " +
                      JSON.stringify(opaqueWebM));

                  const transparentWebM = await recordWebM({
                    alpha: true,
                    backgroundColor: "transparent",
                    colorSpace: "srgb",
                  });
                  const webmPreservesAlpha =
                    transparentWebM.requestedCanvas?.alpha === true &&
                    transparentWebM.decodedOutsidePixel[3] < 32;

                  return {
                    pngTransparent: transparentPixels,
                    pngOpaque: opaquePixels,
                    pngDisplayP3ActualContext:
                      actualContexts.find(item => item?.colorSpace === "display-p3")?.colorSpace ??
                      actualContexts.at(-1)?.colorSpace ?? null,
                    pngContextRequests: requestedContexts,
                    opaqueWebM,
                    transparentWebM,
                    webmPreservesAlpha,
                  };
                }"""
            )
            assert not errors, "Browser errors: " + "; ".join(errors)
            browser.close()
            print(json.dumps(result, indent=2))
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait(timeout=5)


if __name__ == "__main__":
    main()
