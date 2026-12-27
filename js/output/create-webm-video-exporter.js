function abortError() {
  const error = new Error("Video render was cancelled.");
  error.name = "AbortError";
  return error;
}
function reverseAudioBuffer(context, buffer) {
  const reversed = context.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const input = buffer.getChannelData(channel);
    const output = reversed.getChannelData(channel);
    for (let index = 0; index < buffer.length; index += 1)
      output[index] = input[buffer.length - index - 1];
  }
  return reversed;
}

/** Browser-native WebM export using the canonical composed project-frame renderer. */
export function createWebMVideoExporter({
  renderFrame,
  mediaRuntime,
  createCanvas,
  createImageBitmap: decodeImageBitmap = globalThis.createImageBitmap,
  createMediaRecorder = null,
  createAudioContext = () => new AudioContext(),
  download,
  waitFrame = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
  now = () => globalThis.performance?.now?.() ?? Date.now(),
  isTypeSupported = (mimeType) => typeof globalThis.MediaRecorder === "function" &&
    typeof globalThis.MediaRecorder.isTypeSupported === "function" &&
    globalThis.MediaRecorder.isTypeSupported(mimeType),
} = {}) {
  if (typeof renderFrame !== "function" || typeof createCanvas !== "function" ||
      typeof decodeImageBitmap !== "function" ||
      (createMediaRecorder != null && typeof createMediaRecorder !== "function") ||
      typeof download !== "function")
    throw new TypeError("WebM exporter requires project-frame, canvas, recorder and download adapters.");

  const recorderFactory = createMediaRecorder ??
    ((stream, options) => new globalThis.MediaRecorder(stream, options));
  const supported = typeof globalThis.MediaRecorder === "function" ||
    typeof createMediaRecorder === "function";
  async function exportWebMVideo({
    project,
    profile,
    sceneId = project?.scenes?.[0]?.id,
    signal = null,
    onProgress = () => {},
  }) {
    if (!project || profile?.format !== "webm-video")
      throw new TypeError("WebM export requires a project and WebM output profile.");
    if (!supported) throw new Error("MediaRecorder is unavailable in this browser.");
    const range = profile.frameRange;
    const total = range.endFrameExclusive - range.startFrame;
    if (!Number.isSafeInteger(total) || total < 1)
      throw new RangeError("WebM output frame range is invalid.");
    const mimeCandidates = [
      profile.encoder.mimeType,
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ].filter((value, index, values) => value && values.indexOf(value) === index);
    const mimeType = mimeCandidates.find((value) => {
      try { return isTypeSupported(value); } catch { return false; }
    });
    if (!mimeType) throw new Error("This browser does not support a WebM MediaRecorder codec.");

    const canvas = createCanvas();
    canvas.width = profile.width;
    canvas.height = profile.height;
    const context = canvas.getContext("2d", { alpha: profile.alpha });
    if (!context) throw new Error("A 2D canvas context is unavailable for WebM export.");
    if (typeof canvas.captureStream !== "function")
      throw new Error("Canvas captureStream is unavailable for WebM export.");
    const stream = canvas.captureStream(profile.fps);
    const audioSources = [];
    const audioSchedules = [];
    let audioContext = null;
    let audioDestination = null;
    let recorder = null;
    let recorderCompletion = null;
    const chunks = [];

    try {
      if (profile.audio) {
        if (typeof mediaRuntime?.getClipAudioPosition !== "function")
          throw new Error("Audio media runtime is unavailable for audio-enabled WebM output.");
        audioContext = createAudioContext();
        audioDestination = audioContext.createMediaStreamDestination();
        const resumeAudioContext = audioContext.resume?.();
        for (const track of project.timeline?.tracks ?? []) {
          if (track?.type !== "media-track" || track.kind !== "audio" || track.hidden || track.muted)
            continue;
          for (const clip of track.clips ?? []) {
            const clipStart = Math.max(clip.startFrame, range.startFrame);
            const clipEnd = Math.min(clip.startFrame + clip.durationFrames, range.endFrameExclusive);
            if (clipStart >= clipEnd) continue;
            const asset = project.assets.find((item) =>
              item.id === clip.assetId && item.source?.id === clip.sourceId);
            if (!asset) continue;
            const position = await mediaRuntime.getClipAudioPosition({
              asset, clip, projectFrame: clipStart, projectFrameRate: project.settings.fps,
            });
            if (!position) continue;
            const buffer = position.audioBuffer;
            const source = audioContext.createBufferSource();
            const playbackBuffer = position.reverse
              ? reverseAudioBuffer(audioContext, buffer) : buffer;
            source.buffer = playbackBuffer;
            const projectRate = project.settings.fps;
            const clipRate = position.playbackRate.numerator / position.playbackRate.denominator;
            const outputRate = clipRate * profile.fps / projectRate;
            source.playbackRate.value = outputRate;
            source.connect(audioDestination);
            const sample = position.samplePosition.numerator / position.samplePosition.denominator;
            const offsetSample = position.reverse ? buffer.length - sample - 1 : sample;
            const offsetSeconds = Math.max(0, offsetSample) / buffer.sampleRate;
            const outputSeconds = (clipEnd - clipStart) / profile.fps;
            const sourceDuration = Math.min(
              position.durationSeconds.numerator / position.durationSeconds.denominator,
              outputSeconds * outputRate,
            );
            audioSources.push(source);
            audioSchedules.push({
              source,
              outputOffset: (clipStart - range.startFrame) / profile.fps,
              offsetSeconds,
              sourceDuration,
            });
          }
        }
        await resumeAudioContext;
        const audioBaseTime = audioContext.currentTime + 0.05;
        for (const schedule of audioSchedules)
          schedule.source.start(
            audioBaseTime + schedule.outputOffset,
            schedule.offsetSeconds,
            schedule.sourceDuration,
          );
        const audioTracks = audioDestination.stream.getAudioTracks();
        for (const track of audioTracks) stream.addTrack(track);
      }

      const options = {
        mimeType,
        videoBitsPerSecond: profile.encoder.videoBitrateBps ?? 8000000,
        ...(profile.audio && profile.encoder.audioBitrateBps
          ? { audioBitsPerSecond: profile.encoder.audioBitrateBps } : {}),
      };
      recorder = recorderFactory(stream, options);
      recorderCompletion = new Promise((resolve, reject) => {
        recorder.ondataavailable = (event) => {
          if (event.data?.size) chunks.push(event.data);
        };
        recorder.onerror = (event) => reject(event.error ?? new Error("WebM recorder failed."));
        recorder.onstop = resolve;
      });
      recorder.start(1000);
      const videoTrack = stream.getVideoTracks()[0];
      const startedAt = now();
      const frameInterval = 1000 / profile.fps;
      for (let index = 0; index < total; index += 1) {
        if (signal?.aborted) throw abortError();
        const frame = range.startFrame + index;
        const rendered = await renderFrame({
          project, sceneId, frame, profile, scale: 1, deliver: false,
        });
        const bitmap = await decodeImageBitmap(rendered.blob);
        try {
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        } finally {
          bitmap.close?.();
        }
        videoTrack?.requestFrame?.();
        onProgress({ status: "rendering", completed: index + 1, total, frame });
        const targetTime = startedAt + (index + 1) * frameInterval;
        await waitFrame(Math.max(0, targetTime - now()));
      }
      if (signal?.aborted) throw abortError();
      recorder.stop();
      await recorderCompletion;
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType });
      if (!blob.size) throw new Error("WebM recorder produced an empty file.");
      const filename = String(project.name ?? "henkei").replace(/[^\p{Letter}\p{Number}._-]+/gu, "-") +
        "-" + String(profile.name ?? "video").replace(/[^\p{Letter}\p{Number}._-]+/gu, "-") +
        ".webm";
      download(blob, filename, "video/webm");
      onProgress({ status: "completed", completed: total, total, filename });
      return Object.freeze({ blob, filename, mimeType: blob.type, frameCount: total });
    } catch (error) {
      if (recorder && recorder.state !== "inactive") {
        try { recorder.stop(); } catch { /* recorder already stopped */ }
        await recorderCompletion?.catch?.(() => {});
      }
      onProgress({
        status: error.name === "AbortError" ? "cancelled" : "failed",
        error: error.message,
      });
      throw error;
    } finally {
      for (const source of audioSources) {
        try { source.stop(); } catch { /* source already ended */ }
        source.disconnect?.();
      }
      for (const track of stream.getTracks()) track.stop();
      await audioContext?.close?.();
    }
  }
  exportWebMVideo.supported = supported;
  return exportWebMVideo;
}
