const DEFAULT_TEMPLATE = "{project}-{profile}-{scene}-f{start}-{end}";

function safePart(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[^\p{Letter}\p{Number}._-]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatOutputFilename(template, values = {}, extension = "") {
  const source = String(template || DEFAULT_TEMPLATE).trim();
  const range = values.frameRange ?? values.profile?.frameRange ?? {};
  const tokens = {
    project: values.project?.name ?? values.projectName ?? "henkei",
    profile: values.profile?.name ?? values.profileName ?? "output",
    scene: values.scene?.name ?? values.sceneName ?? values.sceneId ?? "scene",
    start: range.startFrame ?? values.startFrame ?? 0,
    end: (range.endFrameExclusive ?? values.endFrameExclusive ?? 1) - 1,
    fps: values.profile?.fps ?? values.fps ?? "",
    width: values.profile?.width ?? values.width ?? "",
    height: values.profile?.height ?? values.height ?? "",
    date: new Date(values.date ?? Date.now())
      .toISOString()
      .slice(0, 10)
      .replaceAll("-", ""),
  };
  const expanded = source.replace(/\{([a-zA-Z]+)\}/g, (_match, key) =>
    Object.prototype.hasOwnProperty.call(tokens, key)
      ? safePart(tokens[key])
      : "",
  );
  const stem =
    safePart(expanded.replace(/\.{2,}/g, ".").replace(/^\.+|\.+$/g, "")) ||
    "henkei-output";
  const suffix = String(extension || "")
    .replace(/^\./, "")
    .toLowerCase();
  return stem + (suffix ? "." + suffix : "");
}

export { DEFAULT_TEMPLATE as DEFAULT_OUTPUT_NAMING_TEMPLATE };
