const MEDIA_KINDS = new Set([
  "image",
  "vector",
  "image-sequence",
  "video",
  "audio",
  "font",
  "document",
  "generated",
  "unknown",
]);
const record = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

function normalizeDescriptor(descriptor) {
  if (
    !record(descriptor) ||
    !descriptor.id ||
    !descriptor.kind ||
    !MEDIA_KINDS.has(descriptor.kind)
  )
    throw new TypeError(
      "Media descriptor requires a stable id and supported kind.",
    );
  if (
    !Array.isArray(descriptor.mimeTypes) ||
    descriptor.mimeTypes.length === 0 ||
    descriptor.mimeTypes.some(
      (mime) => typeof mime !== "string" || !/^[\w.+-]+\/[\w.+*-]+$/.test(mime),
    )
  )
    throw new TypeError("Media descriptor requires valid MIME types.");
  const extensions = [
    ...new Set(
      (descriptor.extensions ?? [])
        .map((value) => String(value).replace(/^\./, "").toLowerCase())
        .filter(Boolean),
    ),
  ];
  const capabilities = [
    ...new Set((descriptor.capabilities ?? []).map(String)),
  ];
  return Object.freeze({
    id: String(descriptor.id),
    kind: descriptor.kind,
    label: String(descriptor.label ?? descriptor.id),
    mimeTypes: Object.freeze([
      ...new Set(descriptor.mimeTypes.map((mime) => mime.toLowerCase())),
    ]),
    extensions: Object.freeze(extensions),
    capabilities: Object.freeze(capabilities),
    metadata: Object.freeze({
      ...(record(descriptor.metadata) ? descriptor.metadata : {}),
    }),
  });
}

export function createMediaRegistry({ includeBuiltins = true } = {}) {
  const descriptors = new Map();
  const builtins = [
    {
      id: "raster-image",
      kind: "image",
      label: "Raster image",
      mimeTypes: [
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "image/avif",
        "image/bmp",
      ],
      extensions: ["png", "jpg", "jpeg", "webp", "gif", "avif", "bmp"],
      capabilities: ["preview", "transform", "alpha"],
    },
    {
      id: "svg-vector",
      kind: "vector",
      label: "SVG vector",
      mimeTypes: ["image/svg+xml"],
      extensions: ["svg"],
      capabilities: ["preview", "transform", "source-edit"],
    },
    {
      id: "image-sequence",
      kind: "image-sequence",
      label: "Image sequence",
      mimeTypes: ["application/x-image-sequence"],
      extensions: ["sequence"],
      capabilities: ["time-based", "numbered-frames", "gaps"],
    },
    {
      id: "video",
      kind: "video",
      label: "Video",
      mimeTypes: ["video/mp4", "video/webm", "video/ogg", "video/quicktime"],
      extensions: ["mp4", "webm", "ogv", "mov"],
      capabilities: ["preview", "time-based", "audio-track"],
    },
    {
      id: "audio",
      kind: "audio",
      label: "Audio",
      mimeTypes: [
        "audio/mpeg",
        "audio/wav",
        "audio/ogg",
        "audio/flac",
        "audio/aac",
        "audio/mp4",
        "audio/webm",
      ],
      extensions: ["mp3", "wav", "ogg", "flac", "aac", "m4a"],
      capabilities: ["time-based", "waveform"],
    },
    {
      id: "font",
      kind: "font",
      label: "Font",
      mimeTypes: [
        "font/woff",
        "font/woff2",
        "font/ttf",
        "font/otf",
        "application/font-woff",
        "application/vnd.ms-fontobject",
        "application/vnd.ms-opentype",
      ],
      extensions: ["woff", "woff2", "ttf", "otf", "eot"],
      capabilities: ["typography"],
    },
  ];
  if (includeBuiltins)
    for (const descriptor of builtins)
      descriptors.set(descriptor.id, normalizeDescriptor(descriptor));
  return Object.freeze({
    register(descriptor) {
      const normalized = normalizeDescriptor(descriptor);
      if (descriptors.has(normalized.id))
        throw new RangeError(
          "Media descriptor already registered: " + normalized.id,
        );
      descriptors.set(normalized.id, normalized);
      return () => descriptors.delete(normalized.id);
    },
    resolve({ mimeType, extension, kind } = {}) {
      const mime = String(mimeType ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const ext = String(extension ?? "")
        .replace(/^.*\./, "")
        .replace(/^\./, "")
        .toLowerCase();
      const matches = [...descriptors.values()].filter(
        (item) =>
          (!mime ||
            item.mimeTypes.includes(mime) ||
            item.mimeTypes.includes(mime.split("/")[0] + "/*")) &&
          (!ext || item.extensions.includes(ext)) &&
          (!kind || item.kind === kind),
      );
      return matches.length === 1 ? matches[0] : null;
    },
    identify({ mimeType, extension } = {}) {
      const mime = String(mimeType ?? "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      const ext = String(extension ?? "")
        .replace(/^.*\./, "")
        .replace(/^\./, "")
        .toLowerCase();
      const byMime = mime
        ? [...descriptors.values()].filter((item) =>
            item.mimeTypes.includes(mime),
          )
        : [];
      const byExtension = ext
        ? [...descriptors.values()].filter((item) =>
            item.extensions.includes(ext),
          )
        : [];
      let candidates = byMime.length ? byMime : byExtension;
      let confidence = byMime.length ? "mime" : "extension";
      if (byMime.length && byExtension.length) {
        candidates = byMime.filter((item) =>
          byExtension.some((candidate) => candidate.id === item.id),
        );
        confidence = "mime+extension";
        if (!candidates.length)
          return Object.freeze({
            descriptor: null,
            confidence: "mismatch",
            candidates: Object.freeze([
              ...new Set([...byMime, ...byExtension].map((item) => item.id)),
            ]),
          });
      }
      if (candidates.length === 1)
        return Object.freeze({ descriptor: candidates[0], confidence });
      return Object.freeze({
        descriptor: null,
        confidence: "unknown",
        candidates: Object.freeze(candidates.map((item) => item.id)),
      });
    },
    list() {
      return Object.freeze(
        [...descriptors.values()].sort(
          (a, b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id),
        ),
      );
    },
  });
}
