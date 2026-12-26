import { createMediaRegistry } from "../media/create-media-registry.js";
import { createDefaultGeometryProviderRegistry } from "../../scene/geometry/create-geometry-provider-registry.js";

function extensionFromName(name) {
  if (typeof name !== "string") return "";
  const match = /\.([^./\\]+)$/.exec(name.trim());
  return match ? match[1].toLowerCase() : "";
}

function freezeIssue(issue) {
  return Object.freeze({ ...issue });
}

function geometryConfidence(result) {
  const source = result.sourceBounds ? "exact" : "unavailable";
  let visual = "unavailable";
  if (result.visualBounds && result.complete === true) {
    visual = result.approximate ? "approximate" : "exact";
  } else if (result.complete === false) {
    visual = "incomplete";
  } else if (result.alphaEmpty === true && result.visualComplete === true) {
    visual = "exact";
  }
  return Object.freeze({ source, visual });
}

function normalizeGeometry(result, providerId) {
  const confidence = geometryConfidence(result);
  const unsupported = Array.isArray(result.unsupported)
    ? result.unsupported.map((entry) =>
        typeof entry === "string" ? entry : Object.freeze({ ...entry }),
      )
    : [];
  const bounds = (value) =>
    value &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    Number.isFinite(value.width) &&
    Number.isFinite(value.height)
      ? Object.freeze({
          x: value.x,
          y: value.y,
          width: value.width,
          height: value.height,
        })
      : null;

  const sourceBounds = bounds(result.sourceBounds);
  const visualBounds = bounds(result.visualBounds);
  const effectBounds = bounds(result.effectBounds);
  return Object.freeze({
    providerId,
    status:
      result.complete === false
        ? "incomplete"
        : result.approximate === true
          ? "approximate"
          : !visualBounds && result.alphaEmpty !== true
            ? "partial"
            : "measured",
    sourceBounds,
    visualBounds,
    effectBounds,
    viewport:
      result.viewport &&
      Number.isFinite(result.viewport.width) &&
      Number.isFinite(result.viewport.height)
        ? Object.freeze({
            width: result.viewport.width,
            height: result.viewport.height,
          })
        : null,
    aspectRatio: Number.isFinite(result.aspectRatio)
      ? result.aspectRatio
      : null,
    complete: result.complete === true,
    approximate: result.approximate === true,
    visualComplete: result.visualComplete === true,
    alphaEmpty: result.alphaEmpty === true,
    confidence,
    source: typeof result.source === "string" ? result.source : null,
    unsupported: Object.freeze(unsupported),
    note: typeof result.note === "string" ? result.note : null,
  });
}

function descriptorSummary(descriptor, confidence) {
  return descriptor
    ? Object.freeze({
        id: descriptor.id,
        kind: descriptor.kind,
        label: descriptor.label,
        capabilities: Object.freeze([...(descriptor.capabilities ?? [])]),
        confidence,
      })
    : Object.freeze({
        id: null,
        kind: "unknown",
        label: "Unknown media",
        capabilities: Object.freeze([]),
        confidence,
      });
}

/**
 * Inspect every embedded project asset using the existing media and geometry
 * registries. This is an asynchronous, read-only diagnostic: asset bytes,
 * project data, and persisted metadata are never changed.
 *
 * Geometry options accept the existing injected adapters, e.g. decodeImage,
 * measureDocument, alphaThreshold and textMetrics. Runtime handles are kept
 * inside those adapters and never appear in the report.
 */
export async function inspectProjectMediaAssets(
  project,
  {
    mediaRegistry = createMediaRegistry(),
    geometryRegistry,
    geometryOptions = {},
  } = {},
) {
  if (
    !project ||
    typeof project !== "object" ||
    Array.isArray(project) ||
    !Array.isArray(project.assets)
  ) {
    throw new TypeError(
      "Project media inspection requires a project with an assets array.",
    );
  }
  if (!mediaRegistry || typeof mediaRegistry.identify !== "function")
    throw new TypeError("A media registry with identify() is required.");
  const providers =
    geometryRegistry ??
    createDefaultGeometryProviderRegistry({
      rasterDecoder: geometryOptions.decodeImage,
      svgMeasurer: geometryOptions.measureDocument,
      textMetrics: geometryOptions.textMetrics,
    });
  if (!providers || typeof providers.resolve !== "function")
    throw new TypeError(
      "A geometry provider registry with resolve() is required.",
    );

  const assets = [];
  const issues = [];
  let recognized = 0,
    measured = 0,
    incomplete = 0,
    approximate = 0,
    partial = 0,
    notApplicable = 0;

  for (const asset of project.assets) {
    const assetId = typeof asset?.id === "string" ? asset.id : null;
    const extension = extensionFromName(asset?.name ?? asset?.sourceName);
    const identity = mediaRegistry.identify({
      mimeType: asset?.mimeType,
      extension,
    });
    const descriptor = identity.descriptor;
    if (descriptor) recognized += 1;

    const assetIssues = [];
    if (!descriptor) {
      const code =
        identity.confidence === "mismatch"
          ? "media-type-extension-mismatch"
          : "unknown-media-family";
      assetIssues.push({
        code,
        severity: "warning",
        message:
          code === "media-type-extension-mismatch"
            ? "The asset MIME type and filename extension identify different media families."
            : "No registered media family matches this asset.",
        candidates: [...(identity.candidates ?? [])],
      });
    }

    const geometryProvider = providers.resolve(asset, geometryOptions);
    let geometry;
    if (!geometryProvider) {
      geometry = Object.freeze({
        providerId: null,
        status: "not-applicable",
        sourceBounds: null,
        visualBounds: null,
        effectBounds: null,
        viewport: null,
        aspectRatio: null,
        complete: false,
        approximate: false,
        visualComplete: false,
        alphaEmpty: false,
        confidence: Object.freeze({
          source: "unavailable",
          visual: "unavailable",
        }),
        source: null,
        unsupported: Object.freeze([]),
        note: "No geometry provider is registered for this asset family.",
      });
      notApplicable += 1;
    } else {
      try {
        const result = await geometryProvider.measure();
        geometry = normalizeGeometry(result, geometryProvider.providerId);
        if (geometry.status === "incomplete") {
          incomplete += 1;
          assetIssues.push({
            code: "geometry-measurement-incomplete",
            severity: "info",
            message:
              "Geometry was measured, but one or more visual features remain unsupported or approximate.",
            unsupported: [...geometry.unsupported],
          });
        } else if (geometry.status === "approximate") {
          approximate += 1;
          assetIssues.push({
            code: "geometry-measurement-approximate",
            severity: "info",
            message: "Visible bounds rely on approximate measurement.",
          });
        } else if (geometry.status === "partial") {
          partial += 1;
          assetIssues.push({
            code: "visual-bounds-unavailable",
            severity: "info",
            message:
              "Source dimensions are available, but visible-content bounds were not measured.",
          });
        } else {
          measured += 1;
          if (geometry.confidence.visual === "unavailable") {
            assetIssues.push({
              code: "visual-bounds-unavailable",
              severity: "info",
              message:
                "Source dimensions are available, but visible-content bounds were not measured.",
            });
          }
        }
      } catch (error) {
        geometry = Object.freeze({
          providerId: geometryProvider.providerId,
          status: "failed",
          sourceBounds: null,
          visualBounds: null,
          effectBounds: null,
          viewport: null,
          aspectRatio: null,
          complete: false,
          approximate: false,
          visualComplete: false,
          alphaEmpty: false,
          confidence: Object.freeze({
            source: "unavailable",
            visual: "unavailable",
          }),
          source: null,
          unsupported: Object.freeze([]),
          note: error instanceof Error ? error.message : String(error),
        });
        assetIssues.push({
          code: "geometry-measurement-failed",
          severity: "warning",
          message: geometry.note,
        });
      }
    }

    const media = descriptorSummary(descriptor, identity.confidence);
    const entry = Object.freeze({
      id: assetId,
      name: typeof asset?.name === "string" ? asset.name : null,
      mimeType: typeof asset?.mimeType === "string" ? asset.mimeType : null,
      declaredKind: typeof asset?.kind === "string" ? asset.kind : null,
      extension: extension || null,
      media,
      geometry,
      issues: Object.freeze(assetIssues.map(freezeIssue)),
    });
    assets.push(entry);
    for (const issue of assetIssues) {
      issues.push(freezeIssue({ assetId, ...issue }));
    }
  }

  const summary = Object.freeze({
    assets: assets.length,
    recognized,
    unknown: assets.length - recognized,
    geometryMeasured: measured,
    geometryIncomplete: incomplete,
    geometryApproximate: approximate,
    geometryPartial: partial,
    geometryNotApplicable: notApplicable,
    geometryFailed: assets.filter((asset) => asset.geometry.status === "failed")
      .length,
    warnings: issues.filter((issue) => issue.severity === "warning").length,
    info: issues.filter((issue) => issue.severity === "info").length,
  });

  return Object.freeze({
    complete:
      summary.unknown === 0 &&
      summary.geometryIncomplete === 0 &&
      summary.geometryApproximate === 0 &&
      summary.geometryPartial === 0 &&
      summary.geometryFailed === 0,
    summary,
    assets: Object.freeze(assets),
    issues: Object.freeze(issues),
  });
}
