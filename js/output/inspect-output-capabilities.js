export async function inspectOutputCapabilities({
  navigatorRef = globalThis.navigator,
  windowRef = globalThis,
  createCanvas = () => globalThis.document?.createElement?.("canvas") ?? null,
} = {}) {
  let canvasCapture = false;
  let displayP3 = false;
  try {
    const canvas = createCanvas();
    canvasCapture = typeof canvas?.captureStream === "function";
    const context = canvas?.getContext?.("2d", { colorSpace: "display-p3" });
    const attributes = context?.getContextAttributes?.();
    displayP3 = attributes?.colorSpace === "display-p3";
  } catch {
    /* capability remains unavailable */
  }

  const Recorder = windowRef.MediaRecorder;
  const supportedWebmCodecs = [];
  if (typeof Recorder?.isTypeSupported === "function") {
    for (const mime of [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ]) {
      try {
        if (Recorder.isTypeSupported(mime)) supportedWebmCodecs.push(mime);
      } catch {
        /* ignore unsupported MIME probes */
      }
    }
  }
  const AudioContextConstructor =
    windowRef.AudioContext ?? windowRef.webkitAudioContext;
  const audioCapture = Boolean(
    AudioContextConstructor &&
    typeof AudioContextConstructor.prototype?.createMediaStreamDestination ===
      "function",
  );
  let storageEstimate = null;
  let storagePersisted = null;
  try {
    if (typeof navigatorRef?.storage?.estimate === "function")
      storageEstimate = await navigatorRef.storage.estimate();
  } catch {
    /* optional capability */
  }
  try {
    if (typeof navigatorRef?.storage?.persisted === "function")
      storagePersisted = await navigatorRef.storage.persisted();
  } catch {
    /* optional capability */
  }

  return Object.freeze({
    mediaRecorder: typeof Recorder === "function",
    webmCodecs: Object.freeze(supportedWebmCodecs),
    canvasCapture,
    audioCapture,
    indexedDB: Boolean(windowRef.indexedDB),
    storageEstimate: storageEstimate
      ? Object.freeze({
          usageBytes: Number.isFinite(storageEstimate.usage)
            ? storageEstimate.usage
            : null,
          quotaBytes: Number.isFinite(storageEstimate.quota)
            ? storageEstimate.quota
            : null,
        })
      : null,
    storagePersistenceGranted: storagePersisted,
    storagePersistenceRequestAvailable:
      typeof navigatorRef?.storage?.persist === "function",
    displayP3Canvas: displayP3,
  });
}
