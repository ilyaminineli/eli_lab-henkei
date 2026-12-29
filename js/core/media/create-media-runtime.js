import { mapClipProjectFrameToSourcePosition } from "./create-media-clip.js";

function rational(value) {
  if (
    !value ||
    !Number.isSafeInteger(value.numerator) ||
    !Number.isSafeInteger(value.denominator) ||
    value.denominator <= 0
  )
    throw new TypeError("Runtime source position must be rational.");
  return value;
}
function multiply(a, b) {
  const n = BigInt(a.numerator) * BigInt(b.numerator);
  const d = BigInt(a.denominator) * BigInt(b.denominator);
  const gcd = (x, y) => (y ? gcd(y, x % y) : x || 1n);
  const g = gcd(n, d);
  const numerator = n / g,
    denominator = d / g;
  if (
    numerator > BigInt(Number.MAX_SAFE_INTEGER) ||
    denominator > BigInt(Number.MAX_SAFE_INTEGER)
  )
    throw new RangeError("Runtime source time exceeds safe rational bounds.");
  return { numerator: Number(numerator), denominator: Number(denominator) };
}
function subtractRational(a, b) {
  const n =
    BigInt(a.numerator) * BigInt(b.denominator) -
    BigInt(b.numerator) * BigInt(a.denominator);
  const d = BigInt(a.denominator) * BigInt(b.denominator);
  const gcd = (x, y) => (y ? gcd(y, x % y) : x || 1n);
  const g = gcd(n, d);
  return { numerator: Number(n / g), denominator: Number(d / g) };
}
function compareRational(a, b) {
  const left = BigInt(a.numerator) * BigInt(b.denominator);
  const right = BigInt(b.numerator) * BigInt(a.denominator);
  return left < right ? -1 : left > right ? 1 : 0;
}
function floorRational(value) {
  return Math.floor(value.numerator / value.denominator);
}
function toSeconds(position, asset) {
  const value = rational(position.position);
  if (position.unit === "seconds") return value;
  if (position.unit === "frames") {
    const rate = rational(
      asset.mediaMetadata?.frameRate ?? asset.source?.imageSequence?.frameRate,
    );
    return multiply(value, {
      numerator: rate.denominator,
      denominator: rate.numerator,
    });
  }
  throw new TypeError("Video source position must use frames or seconds.");
}
function estimateBytes(resource, kind) {
  if (
    kind === "audio" &&
    Number.isFinite(resource?.length) &&
    Number.isFinite(resource?.numberOfChannels)
  )
    return resource.length * resource.numberOfChannels * 4;
  if (Number.isFinite(resource?.width) && Number.isFinite(resource?.height))
    return resource.width * resource.height * 4;
  if (resource?.byteLength != null) return resource.byteLength;
  if (resource?.size != null) return resource.size;
  return 0;
}

export function createMediaRuntime({
  adapters = {},
  maxCacheBytes = 256 * 1024 * 1024,
  maxCacheEntries = 256,
} = {}) {
  if (
    !Number.isSafeInteger(maxCacheBytes) ||
    maxCacheBytes < 1 ||
    !Number.isSafeInteger(maxCacheEntries) ||
    maxCacheEntries < 1
  )
    throw new RangeError(
      "Media runtime cache limits must be positive safe integers.",
    );
  const sources = new Map();
  const cache = new Map();
  const inFlight = new Map();
  let cacheBytes = 0;
  let disposed = false;
  const audioPlaybackHandles = new Set();

  function assertActive() {
    if (disposed) throw new Error("Media runtime has been disposed.");
  }
  async function resolveOnce(key, factory) {
    if (inFlight.has(key)) return inFlight.get(key);
    const pending = Promise.resolve().then(factory);
    inFlight.set(key, pending);
    try {
      return await pending;
    } finally {
      if (inFlight.get(key) === pending) inFlight.delete(key);
    }
  }
  function close(value, kind) {
    if (typeof adapters.releaseDecodedResource === "function")
      adapters.releaseDecodedResource(value, kind);
    else value?.close?.();
  }
  function deleteCacheEntry(key) {
    const entry = cache.get(key);
    if (!entry) return;
    cache.delete(key);
    cacheBytes -= entry.bytes;
    if (entry.kind !== "waveform") close(entry.value, entry.kind);
  }
  function touch(key, entry) {
    cache.delete(key);
    cache.set(key, entry);
    entry.lastUsed = Date.now();
    return entry.value;
  }
  function getCached(key) {
    const entry = cache.get(key);
    return entry ? touch(key, entry) : null;
  }
  function putCache(
    key,
    value,
    kind,
    sourceId,
    bytes = estimateBytes(value, kind),
  ) {
    if (disposed) {
      close(value, kind);
      throw new Error("Media runtime was disposed during decoding.");
    }
    if (cache.has(key)) deleteCacheEntry(key);
    if (!Number.isSafeInteger(bytes) || bytes < 0) bytes = 0;
    if (bytes > maxCacheBytes) return value;
    while (
      cache.size >= maxCacheEntries ||
      cacheBytes + bytes > maxCacheBytes
    ) {
      const oldest = cache.keys().next().value;
      if (oldest == null) break;
      deleteCacheEntry(oldest);
    }
    cache.set(key, { value, kind, sourceId, bytes, lastUsed: Date.now() });
    cacheBytes += bytes;
    return value;
  }
  function getResource(asset) {
    const resource = sources.get(asset?.source?.id);
    if (resource != null) return resource;
    return null;
  }
  async function resolveSource(asset) {
    const current = getResource(asset);
    if (current != null) return current;
    if (typeof adapters.resolveSource !== "function")
      throw new Error("Media source is not available in this runtime session.");
    const resource = await adapters.resolveSource(asset);
    if (resource == null)
      throw new Error("Media source could not be resolved.");
    sources.set(asset.source.id, resource);
    return resource;
  }
  async function decodeSequenceFrame(asset, frameNumber) {
    assertActive();
    if (asset?.kind !== "image-sequence" || !asset.source?.imageSequence)
      throw new TypeError(
        "Image sequence decoding requires an image-sequence asset.",
      );
    if (!Number.isSafeInteger(frameNumber) || frameNumber < 0)
      throw new RangeError(
        "Sequence frame number must be a non-negative safe integer.",
      );
    const manifest = asset.source.imageSequence;
    const frame = manifest.frames.find(
      (item) => item.frameNumber === frameNumber,
    );
    if (!frame) {
      const gap = manifest.gaps.find(
        (item) =>
          frameNumber >= item.startFrameNumber &&
          frameNumber < item.endFrameNumberExclusive,
      );
      return Object.freeze({
        status: gap ? "missing-gap" : "outside-sequence",
        frameNumber,
        resource: null,
      });
    }
    const key = asset.source.id + ":sequence:" + frameNumber;
    const cached = getCached(key);
    if (cached)
      return Object.freeze({
        status: "available",
        frameNumber,
        resource: cached,
        cached: true,
      });
    const sessionFiles = getResource(asset);
    let source =
      sessionFiles instanceof Map ? sessionFiles.get(frame.name) : null;
    if (source == null && typeof adapters.resolveFrame === "function")
      source = await adapters.resolveFrame(frame.locator, asset, frame);
    if (source == null)
      return Object.freeze({ status: "missing", frameNumber, resource: null });
    if (typeof adapters.decodeImage !== "function")
      throw new Error("Image decoder adapter is unavailable.");
    const bitmap = await resolveOnce(key, () => adapters.decodeImage(source));
    if (!bitmap) throw new Error("Image decoder returned no frame.");
    const value = putCache(key, bitmap, "image", asset.source.id);
    return Object.freeze({
      status: "available",
      frameNumber,
      resource: value,
      cached: cache.has(key),
    });
  }
  async function decodeVideoFrame(asset, sourcePosition) {
    assertActive();
    if (asset?.kind !== "video")
      throw new TypeError("Video frame decoding requires a video asset.");
    const seconds = toSeconds(sourcePosition, asset);
    const key =
      asset.source.id +
      ":video:" +
      seconds.numerator +
      "/" +
      seconds.denominator;
    const cached = getCached(key);
    if (cached)
      return Object.freeze({
        status: "available",
        resource: cached,
        sourceTime: seconds,
        cached: true,
      });
    const source = await resolveSource(asset);
    if (typeof adapters.decodeVideoFrame !== "function")
      throw new Error("Video frame decoder adapter is unavailable.");
    const bitmap = await resolveOnce(key, () =>
      adapters.decodeVideoFrame(source, seconds, asset),
    );
    if (!bitmap) throw new Error("Video decoder returned no frame.");
    const value = putCache(key, bitmap, "image", asset.source.id);
    return Object.freeze({
      status: "available",
      resource: value,
      sourceTime: seconds,
      cached: cache.has(key),
    });
  }
  async function getClipVideoFrame({
    asset,
    clip,
    projectFrame,
    projectFrameRate,
  }) {
    const position = mapClipProjectFrameToSourcePosition({
      clip,
      projectFrame,
      projectFrameRate,
    });
    if (!position)
      return Object.freeze({ status: "outside-clip", resource: null });
    if (asset.kind === "image-sequence") {
      const frameNumber = floorRational(position.position);
      return decodeSequenceFrame(asset, frameNumber);
    }
    return decodeVideoFrame(asset, position);
  }
  async function getAudioBuffer(asset) {
    assertActive();
    if (asset?.kind !== "audio")
      throw new TypeError("Audio decoding requires an audio asset.");
    const key = asset.source.id + ":audio-buffer";
    const cached = getCached(key);
    if (cached) return cached;
    return resolveOnce(key, async () => {
      const source = await resolveSource(asset);
      if (typeof adapters.decodeAudio !== "function")
        throw new Error("Audio decoder adapter is unavailable.");
      const buffer = await adapters.decodeAudio(source, asset);
      if (
        !buffer ||
        !Number.isSafeInteger(buffer.length) ||
        !Number.isSafeInteger(buffer.numberOfChannels)
      )
        throw new Error("Audio decoder returned an invalid buffer.");
      return putCache(key, buffer, "audio", asset.source.id);
    });
  }
  async function getAudioWaveform(asset, { samplesPerBucket = 1024 } = {}) {
    assertActive();
    if (!Number.isSafeInteger(samplesPerBucket) || samplesPerBucket < 1)
      throw new RangeError(
        "Waveform samplesPerBucket must be a positive safe integer.",
      );
    const key = asset.source.id + ":waveform:" + samplesPerBucket;
    const cached = getCached(key);
    if (cached) return cached;
    const buffer = await getAudioBuffer(asset);
    const bucketCount = Math.ceil(buffer.length / samplesPerBucket);
    const peaks = new Float32Array(bucketCount * 2);
    const channels = Array.from(
      { length: buffer.numberOfChannels },
      (_, index) => buffer.getChannelData(index),
    );
    for (let bucket = 0; bucket < bucketCount; bucket += 1) {
      let minimum = 0,
        maximum = 0;
      const start = bucket * samplesPerBucket;
      const end = Math.min(buffer.length, start + samplesPerBucket);
      for (const channel of channels) {
        for (let sample = start; sample < end; sample += 1) {
          const value = channel[sample];
          if (value < minimum) minimum = value;
          if (value > maximum) maximum = value;
        }
      }
      peaks[bucket * 2] = minimum;
      peaks[bucket * 2 + 1] = maximum;
    }
    return putCache(
      key,
      Object.freeze({
        samplesPerBucket,
        sampleRate: buffer.sampleRate,
        bucketCount,
        peaks,
      }),
      "waveform",
      asset.source.id,
      peaks.byteLength,
    );
  }
  async function playAudioBuffer(
    asset,
    {
      samplePosition = { numerator: 0, denominator: 1 },
      playbackRate = { numerator: 1, denominator: 1 },
      reverse = false,
      durationSeconds = null,
    } = {},
  ) {
    assertActive();
    const buffer = await getAudioBuffer(asset);
    if (typeof adapters.playAudioBuffer !== "function")
      throw new Error("Audio playback adapter is unavailable.");
    const sample = rational(samplePosition);
    const speed = rational(playbackRate);
    const handle = await adapters.playAudioBuffer(buffer, {
      samplePosition: sample,
      sampleRate: buffer.sampleRate,
      playbackRate: speed,
      reverse: Boolean(reverse),
      durationSeconds,
    });
    if (handle) audioPlaybackHandles.add(handle);
    return handle ?? null;
  }
  function stopAudioPlayback(handle = null) {
    const targets = handle ? [handle] : [...audioPlaybackHandles];
    for (const target of targets) {
      try {
        target.stop?.();
      } catch {
        /* already stopped */
      }
      audioPlaybackHandles.delete(target);
    }
  }
  async function getClipAudioPosition({
    asset,
    clip,
    projectFrame,
    projectFrameRate,
  }) {
    const position = mapClipProjectFrameToSourcePosition({
      clip,
      projectFrame,
      projectFrameRate,
    });
    if (!position) return null;
    const buffer = await getAudioBuffer(asset);
    const sampleRate = { numerator: buffer.sampleRate, denominator: 1 };
    const samples =
      position.unit === "samples"
        ? position.position
        : multiply(position.position, sampleRate);
    const rangeIn =
      clip.sourceRange.unit === "samples"
        ? clip.sourceRange.in
        : multiply(clip.sourceRange.in, sampleRate);
    const rangeOut =
      clip.sourceRange.unit === "samples"
        ? clip.sourceRange.out
        : multiply(clip.sourceRange.out, sampleRate);
    const remainingSamples = clip.reverse
      ? subtractRational(samples, rangeIn)
      : subtractRational(rangeOut, samples);
    const sourceRemainingSeconds = multiply(remainingSamples, {
      numerator: 1,
      denominator: buffer.sampleRate,
    });
    const projectRate =
      typeof projectFrameRate === "number"
        ? { numerator: Math.round(projectFrameRate * 1000), denominator: 1000 }
        : rational(projectFrameRate);
    const remainingProjectFrames =
      clip.startFrame + clip.durationFrames - projectFrame;
    const projectRemainingSeconds = multiply(
      {
        numerator: remainingProjectFrames * projectRate.denominator,
        denominator: projectRate.numerator,
      },
      clip.playbackRate,
    );
    const durationSeconds =
      compareRational(sourceRemainingSeconds, projectRemainingSeconds) < 0
        ? sourceRemainingSeconds
        : projectRemainingSeconds;
    return Object.freeze({
      audioBuffer: buffer,
      samplePosition: samples,
      sampleIndex: floorRational(samples),
      playbackRate: clip.playbackRate,
      reverse: clip.reverse,
      durationSeconds,
    });
  }
  function unregisterSource(sourceId) {
    const resource = sources.get(sourceId);
    sources.delete(sourceId);
    for (const [key, entry] of cache)
      if (entry.sourceId === sourceId) deleteCacheEntry(key);
    adapters.releaseSource?.(sourceId, resource);
  }
  function dispose() {
    if (disposed) return;
    for (const [sourceId, resource] of sources)
      adapters.releaseSource?.(sourceId, resource);
    sources.clear();
    for (const key of [...cache.keys()]) deleteCacheEntry(key);
    inFlight.clear();
    disposed = true;
    stopAudioPlayback();
    adapters.dispose?.();
  }

  return Object.freeze({
    registerSource(sourceId, resource) {
      assertActive();
      if (typeof sourceId !== "string" || !sourceId.trim() || resource == null)
        throw new TypeError(
          "Runtime source registration requires an ID and resource.",
        );
      if (sources.has(sourceId)) unregisterSource(sourceId);
      sources.set(sourceId, resource);
      return sourceId;
    },
    unregisterSource,
    decodeSequenceFrame,
    decodeVideoFrame,
    getClipVideoFrame,
    getAudioBuffer,
    playAudioBuffer,
    stopAudioPlayback,
    getAudioWaveform,
    getClipAudioPosition,
    getCacheStats() {
      return Object.freeze({
        entries: cache.size,
        bytes: cacheBytes,
        maxBytes: maxCacheBytes,
        maxEntries: maxCacheEntries,
      });
    },
    dispose,
  });
}

/** Browser-native decoding adapters; all object URLs and contexts are session-owned. */
export function createBrowserMediaRuntimeAdapters({
  resolveSource,
  resolveFrame,
  createImageBitmapFn = globalThis.createImageBitmap,
  createObjectURL = (blob) => URL.createObjectURL(blob),
  revokeObjectURL = (url) => URL.revokeObjectURL(url),
  createVideoElement = () => document.createElement("video"),
  createAudioContext = () => new AudioContext(),
} = {}) {
  const videoStates = new Map();
  let audioContext = null;
  async function getVideoState(resource) {
    let state = videoStates.get(resource);
    if (state) return state;
    const element = createVideoElement();
    const objectUrl =
      typeof resource === "string" ? null : createObjectURL(resource);
    const url = objectUrl ?? resource;
    element.preload = "auto";
    element.muted = true;
    element.playsInline = true;
    element.src = url;
    await new Promise((resolve, reject) => {
      const cleanup = () => {
        element.removeEventListener("loadedmetadata", loaded);
        element.removeEventListener("error", failed);
      };
      const loaded = () => {
        cleanup();
        resolve();
      };
      const failed = () => {
        cleanup();
        reject(new Error("Browser could not load the video source."));
      };
      element.addEventListener("loadedmetadata", loaded, { once: true });
      element.addEventListener("error", failed, { once: true });
      if (element.readyState >= 1) loaded();
    });
    state = { element, objectUrl };
    videoStates.set(resource, state);
    return state;
  }
  return {
    resolveSource,
    resolveFrame,
    decodeImage: (resource) => {
      if (typeof createImageBitmapFn !== "function")
        throw new Error("This browser does not support createImageBitmap.");
      return createImageBitmapFn(resource);
    },
    async decodeVideoFrame(resource, seconds) {
      const state = await getVideoState(resource);
      const element = state.element;
      const target = seconds.numerator / seconds.denominator;
      if (Math.abs(element.currentTime - target) > 0.000001) {
        await new Promise((resolve, reject) => {
          const cleanup = () => {
            element.removeEventListener("seeked", seeked);
            element.removeEventListener("error", failed);
          };
          const seeked = () => {
            cleanup();
            resolve();
          };
          const failed = () => {
            cleanup();
            reject(
              new Error("Browser could not seek to the requested video time."),
            );
          };
          element.addEventListener("seeked", seeked, { once: true });
          element.addEventListener("error", failed, { once: true });
          element.currentTime = target;
        });
      }
      if (typeof createImageBitmapFn !== "function")
        throw new Error("This browser does not support video frame capture.");
      return createImageBitmapFn(element);
    },
    async decodeAudio(resource) {
      audioContext ??= createAudioContext();
      const bytes =
        resource instanceof ArrayBuffer
          ? resource
          : await resource.arrayBuffer();
      return audioContext.decodeAudioData(bytes.slice(0));
    },
    playAudioBuffer(
      buffer,
      {
        samplePosition = { numerator: 0, denominator: 1 },
        sampleRate,
        playbackRate = { numerator: 1, denominator: 1 },
        reverse = false,
        durationSeconds = null,
      },
    ) {
      audioContext ??= createAudioContext();
      const source = audioContext.createBufferSource();
      let playbackBuffer = buffer;
      const sourceSample =
        samplePosition.numerator / samplePosition.denominator;
      if (reverse) {
        playbackBuffer = audioContext.createBuffer(
          buffer.numberOfChannels,
          buffer.length,
          buffer.sampleRate,
        );
        for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
          const input = buffer.getChannelData(channel);
          const output = playbackBuffer.getChannelData(channel);
          for (let index = 0; index < buffer.length; index += 1)
            output[index] = input[buffer.length - index - 1];
        }
      }
      source.buffer = playbackBuffer;
      source.playbackRate.value =
        playbackRate.numerator / playbackRate.denominator;
      source.connect(audioContext.destination);
      const offsetSamples = reverse
        ? buffer.length - sourceSample - 1
        : sourceSample;
      const offset = Math.max(0, offsetSamples) / sampleRate;
      if (durationSeconds)
        source.start(
          0,
          offset,
          durationSeconds.numerator / durationSeconds.denominator,
        );
      else source.start(0, offset);
      let stopped = false;
      return {
        stop() {
          if (stopped) return;
          stopped = true;
          try {
            source.stop();
          } catch {
            /* source already ended */
          }
          source.disconnect?.();
        },
      };
    },
    releaseSource(sourceId, resource) {
      void sourceId;
      const state = videoStates.get(resource);
      if (!state) return;
      state.element.pause?.();
      state.element.removeAttribute?.("src");
      state.element.load?.();
      if (state.objectUrl) revokeObjectURL(state.objectUrl);
      videoStates.delete(resource);
    },
    dispose() {
      for (const [resource, state] of videoStates) {
        state.element.pause?.();
        state.element.removeAttribute?.("src");
        state.element.load?.();
        if (state.objectUrl) revokeObjectURL(state.objectUrl);
        videoStates.delete(resource);
      }
      if (audioContext) {
        audioContext.close?.();
        audioContext = null;
      }
    },
  };
}
