import { query } from "../shared/dom/query.js";
import {
  inspectProjectAssets,
  removeUnusedProjectAssets,
  replaceProjectAssetSource,
  restoreMissingProjectAssetSource,
} from "../core/assets/inspect-project-assets.js";
import { readImageAssetFile } from "../scene/ui/read-image-asset-file.js";
import { createId } from "../shared/id/create-id.js";
import { createAssetSource } from "../core/assets/create-asset-source.js";
import { createImageSequenceManifestFromFiles } from "../core/assets/create-image-sequence-manifest.js";
import {
  relinkExternalAssetSource,
  resolveExternalAssetSource,
} from "../core/assets/resolve-external-asset-source.js";
import {
  activateFontAsset,
  createExternalMediaAsset,
  inferMediaMimeType,
  readBrowserMediaMetadata,
  fingerprintMediaResource,
  inspectMediaMetadataMismatch,
} from "../core/assets/media-importers.js";

function formatBytes(value) {
  if (!Number.isFinite(value) || value < 0) return "SIZE UNKNOWN";
  if (value < 1024) return value + " B";
  if (value < 1024 * 1024) return (value / 1024).toFixed(1) + " KB";
  return (value / (1024 * 1024)).toFixed(1) + " MB";
}

const ISSUE_LABELS = {
  "duplicate-id": "DUPLICATE ID",
  "invalid-data-url": "SOURCE DATA MISSING / INVALID",
  "source-missing": "SOURCE UNAVAILABLE",
  "source-unresolved": "SOURCE LOCATION UNRESOLVED",
  "asset-too-large": "SOURCE EXCEEDS SIZE LIMIT",
  "size-mismatch": "RECORDED SIZE DIFFERS FROM EMBEDDED DATA",
  "duplicate-content": "IDENTICAL EMBEDDED SOURCE",
  "unused-asset": "UNUSED",
};

export function bindAssetManagement({
  getProject,
  setProject,
  registerRuntimeSource = () => {},
  unregisterRuntimeSource = () => {},
  fileHandleStore = null,
}) {
  const dialog = query("#asset-management-dialog");
  const summary = query("#asset-report-summary");
  const list = query("#asset-report-list");
  const issues = query("#asset-report-issues");
  const status = query("#asset-management-status");
  const removeUnused = query("#asset-remove-unused");
  const recoveryFile = query("#asset-recovery-file");
  const importMediaButton = query("#asset-import-media");
  const importMediaFile = query("#asset-import-file");
  const importSequenceButton = query("#asset-import-sequence");
  const importSequenceFiles = query("#asset-sequence-files");
  const restorePermissionsButton = query("#asset-restore-permissions");
  let recoveryTargetId = null;
  let statusMessage = "";
  const sessionResources = new Map();
  const sessionFontHandles = new Map();
  const sessionResolutionLabels = new Map();

  const setStatus = (message, isError = false) => {
    statusMessage = message;
    status.textContent = message;
    status.dataset.state = isError ? "error" : "normal";
  };

  const render = () => {
    const project = getProject();
    const liveSourceIds = new Set(
      (project.assets ?? []).map((asset) => asset.source?.id).filter(Boolean),
    );
    for (const [sourceId, handle] of sessionFontHandles) {
      if (!liveSourceIds.has(sourceId)) {
        handle.release();
        sessionFontHandles.delete(sourceId);
        sessionResources.delete(sourceId);
        sessionResolutionLabels.delete(sourceId);
        unregisterRuntimeSource(sourceId);
      }
    }
    for (const sourceId of sessionResources.keys()) {
      if (!liveSourceIds.has(sourceId)) {
        sessionResources.delete(sourceId);
        sessionResolutionLabels.delete(sourceId);
        unregisterRuntimeSource(sourceId);
      }
    }
    const report = inspectProjectAssets(project);
    const totals = report.totals;
    summary.replaceChildren();
    const counts = [
      [totals.assetCount, "SOURCES"],
      [totals.referencedAssets, "IN USE"],
      [totals.unusedAssets, "UNUSED"],
      [totals.duplicateRecords, "DUPLICATES"],
      [totals.errors + totals.warnings, "ISSUES"],
    ];
    for (const [value, label] of counts) {
      const item = document.createElement("div");
      item.className = "asset-report-metric";
      const number = document.createElement("strong");
      number.textContent = String(value);
      const caption = document.createElement("span");
      caption.textContent = label;
      item.append(number, caption);
      summary.append(item);
    }

    issues.replaceChildren();
    for (const warning of report.warnings) {
      const item = document.createElement("p");
      item.className = "asset-report-warning";
      const code = warning.code.replaceAll("-", " ").toUpperCase();
      item.textContent = warning.assetId
        ? code + " / " + warning.assetId
        : code;
      issues.append(item);
    }
    for (const missing of report.missingReferences ?? []) {
      const item = document.createElement("p");
      item.className = "asset-report-warning";
      item.textContent =
        "MISSING SOURCE REFERENCE / " +
        missing.assetId +
        " / " +
        missing.layerIds.join(", ");
      issues.append(item);
    }
    if (!issues.children.length) {
      const clean = document.createElement("p");
      clean.className = "asset-report-clean";
      clean.textContent = "NO SOURCE INTEGRITY ISSUES DETECTED";
      issues.append(clean);
    }

    list.replaceChildren();
    for (const asset of report.assets) {
      const row = document.createElement("article");
      row.className = "asset-report-row";
      row.dataset.assetId = asset.id;
      row.dataset.assetStatus = asset.status;

      const main = document.createElement("div");
      main.className = "asset-report-main";
      const title = document.createElement("strong");
      title.textContent = asset.name || asset.id || "UNTITLED SOURCE";
      const detail = document.createElement("p");
      detail.textContent =
        (asset.mimeType ?? "UNKNOWN TYPE") +
        " / " +
        formatBytes(asset.bytes) +
        " / " +
        (asset.sourceKind ?? "unknown").toUpperCase() +
        " / " +
        (asset.availability ?? "unresolved").toUpperCase() +
        " / " +
        (sessionResolutionLabels.get(asset.sourceId) ??
          (asset.locator?.type === "browser-file" ? "RELINK REQUIRED" : "")) +
        (sessionResolutionLabels.has(asset.sourceId) ||
        asset.locator?.type === "browser-file"
          ? " / "
          : "") +
        asset.referenceCount +
        " PLACEMENT" +
        (asset.referenceCount === 1 ? "" : "S");
      const metadata = asset.mediaMetadata;
      if (asset.imageSequence) {
        const sequence = asset.imageSequence;
        const facts = [
          sequence.presentFrameCount + " / " + sequence.frameCount + " FRAMES",
          "CADENCE " +
            sequence.frameRate.numerator +
            "/" +
            sequence.frameRate.denominator,
          sequence.gaps.length + " GAP(S)",
        ];
        const meta = document.createElement("p");
        meta.className = "asset-report-id";
        meta.textContent = facts.join(" / ");
        main.append(meta);
      }
      if (metadata) {
        const facts = [];
        if (metadata.duration)
          facts.push(
            "DURATION " +
              metadata.duration.numerator +
              "/" +
              metadata.duration.denominator +
              " S",
          );
        if (metadata.width && metadata.height)
          facts.push(metadata.width + "×" + metadata.height);
        if (metadata.sampleRate) facts.push(metadata.sampleRate + " HZ");
        if (metadata.channels) facts.push(metadata.channels + " CH");
        if (metadata.family)
          facts.push(
            "FONT " +
              metadata.family +
              " / " +
              metadata.style +
              " / " +
              metadata.weight,
          );
        const meta = document.createElement("p");
        meta.className = "asset-report-id";
        meta.textContent = facts.join(" / ");
        if (facts.length) main.append(meta);
      }
      const identity = document.createElement("p");
      identity.className = "asset-report-id";
      identity.textContent = asset.id || "NO STABLE ID";
      main.append(title, detail, identity);

      const findings = document.createElement("div");
      findings.className = "asset-report-findings";
      for (const issue of asset.issues) {
        const note = document.createElement("span");
        note.textContent =
          ISSUE_LABELS[issue.code] ??
          issue.code.replaceAll("-", " ").toUpperCase();
        findings.append(note);
      }
      main.append(findings);

      const actions = document.createElement("div");
      actions.className = "asset-report-actions";
      if (asset.sourceKind === "external" && asset.kind !== "image-sequence") {
        const relink = document.createElement("button");
        relink.type = "button";
        relink.className = "quiet-button";
        relink.dataset.resolveExternalAssetId = asset.id;
        relink.textContent = "RELINK EXTERNAL SOURCE";
        actions.append(relink);
      } else if (asset.recoverable) {
        const recover = document.createElement("button");
        recover.type = "button";
        recover.className = "quiet-button";
        recover.dataset.recoverAssetId = asset.id;
        recover.textContent = "RELINK SOURCE";
        actions.append(recover);
      }
      const state = document.createElement("span");
      state.className = "asset-report-state";
      state.textContent = asset.status.toUpperCase();
      actions.append(state);
      row.append(main, actions);
      list.append(row);
    }
    for (const missing of report.missingReferences ?? []) {
      const row = document.createElement("article");
      row.className = "asset-report-row asset-report-row-missing";
      row.dataset.assetId = missing.assetId;
      row.dataset.assetStatus = "missing";
      const main = document.createElement("div");
      main.className = "asset-report-main";
      const title = document.createElement("strong");
      title.textContent = "MISSING SOURCE / " + missing.assetId;
      const detail = document.createElement("p");
      detail.textContent =
        missing.layerIds.length +
        " EXISTING PLACEMENT" +
        (missing.layerIds.length === 1 ? "" : "S") +
        " WILL RECONNECT WHEN THIS ID IS RESTORED.";
      main.append(title, detail);
      const actions = document.createElement("div");
      actions.className = "asset-report-actions";
      const restore = document.createElement("button");
      restore.type = "button";
      restore.className = "quiet-button";
      restore.dataset.restoreMissingAssetId = missing.assetId;
      restore.textContent = "RESTORE SOURCE";
      actions.append(restore);
      row.append(main, actions);
      list.append(row);
    }
    if (!report.assets.length && !report.missingReferences?.length) {
      const empty = document.createElement("p");
      empty.className = "asset-report-empty";
      empty.textContent = "NO IMPORTED SOURCES IN THIS PROJECT";
      list.append(empty);
    }
    removeUnused.disabled = totals.unusedAssets === 0;
    if (statusMessage) {
      status.textContent = statusMessage;
      status.dataset.state =
        /^(RECOVERY|RESOLUTION|MEDIA IMPORT|SEQUENCE IMPORT) FAILED/.test(
          statusMessage,
        ) || statusMessage.includes("ACTIVATION FAILED")
          ? "error"
          : "normal";
    } else {
      status.textContent =
        "EMBEDDED SOURCES TRAVEL WITH ELIHK; EXTERNAL LOCATORS REQUIRE RESOLUTION.";
      status.dataset.state = "normal";
    }
    return report;
  };

  async function importSequence(files, handles = []) {
    if (!files.length) return;
    try {
      const rateText = prompt(
        "Image sequence frame rate (e.g. 24 or 24000/1001)",
        "24",
      );
      if (rateText == null) return;
      const parts = rateText.trim().split("/");
      const frameRate =
        parts.length === 1
          ? { numerator: Number(parts[0]) * 1000, denominator: 1000 }
          : { numerator: Number(parts[0]), denominator: Number(parts[1]) };
      const manifest = createImageSequenceManifestFromFiles(files, {
        frameRate,
        locatorForFile: (file) => ({
          type: "browser-file",
          name: file.name,
          size: file.size,
          lastModified: file.lastModified,
        }),
      });
      const firstName = manifest.frames[0].name;
      const stem = firstName.replace(/\\d+\\.[^.]+$/, "");
      const source = createAssetSource({
        kind: "external",
        availability: "unresolved",
        locator: { type: "image-sequence", manifestVersion: 1 },
        mimeType: "application/x-image-sequence",
        size: files.reduce((sum, file) => sum + file.size, 0),
        provenance: {
          originalName: stem,
          importedAt: new Date().toISOString(),
          importerId: "image-sequence",
          revision: 0,
        },
        timebase: { frameRate: manifest.frameRate },
      });
      source.imageSequence = manifest;
      const asset = {
        id: createId("asset"),
        name: stem || "Image Sequence",
        sourceName: stem || "Image Sequence",
        kind: "image-sequence",
        mimeType: "application/x-image-sequence",
        size: files.reduce((sum, file) => sum + file.size, 0),
        source,
      };
      const project = getProject();
      setProject({ ...project, assets: [...project.assets, asset] });
      const sequenceFiles = new Map(files.map((file) => [file.name, file]));
      sessionResources.set(source.id, sequenceFiles);
      registerRuntimeSource(source.id, sequenceFiles);
      sessionResolutionLabels.set(
        source.id,
        handles.length
          ? "PERSISTENT SEQUENCE READY"
          : "SEQUENCE FILES READY THIS SESSION",
      );
      let persistenceFailures = 0;
      if (handles.length && fileHandleStore?.supported) {
        const handlesByName = new Map(
          handles.map((handle, index) => [files[index].name, handle]),
        );
        for (const frame of manifest.frames) {
          const handle = handlesByName.get(frame.name);
          if (handle) {
            try {
              await fileHandleStore.put(
                source.id + ":frame:" + frame.frameNumber,
                handle,
              );
            } catch {
              persistenceFailures += 1;
            }
          }
        }
      }
      setStatus(
        "IMAGE SEQUENCE IMPORTED / " +
          manifest.presentFrameCount +
          " FRAMES / " +
          manifest.gaps.length +
          " GAP(S)" +
          (persistenceFailures
            ? " / HANDLE SAVE FAILURES " + persistenceFailures
            : ""),
      );
      render();
    } catch (error) {
      setStatus("SEQUENCE IMPORT FAILED / " + error.message, true);
    }
  }

  importSequenceButton.addEventListener("click", async () => {
    importSequenceFiles.value = "";
    if (
      fileHandleStore?.supported &&
      typeof globalThis.showOpenFilePicker === "function"
    ) {
      try {
        const handles = await globalThis.showOpenFilePicker({
          multiple: true,
          types: [
            {
              description: "Image sequence frames",
              accept: {
                "image/png": [".png"],
                "image/jpeg": [".jpg", ".jpeg"],
                "image/webp": [".webp"],
                "image/avif": [".avif"],
                "image/tiff": [".tif", ".tiff"],
              },
            },
          ],
        });
        const files = await Promise.all(
          handles.map((handle) => handle.getFile()),
        );
        await importSequence(files, handles);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
        setStatus("SEQUENCE PICKER FAILED / " + error.message, true);
        return;
      }
    }
    importSequenceFiles.click();
  });
  importSequenceFiles.addEventListener("change", async (event) => {
    await importSequence(Array.from(event.target.files ?? []));
    event.target.value = "";
  });

  async function importMedia(file, persistentHandle = null) {
    if (!file) return;
    try {
      const mimeType = inferMediaMimeType(file);
      const kind = mimeType.startsWith("video/")
        ? "video"
        : mimeType.startsWith("audio/")
          ? "audio"
          : mimeType.startsWith("font/")
            ? "font"
            : null;
      if (!kind)
        throw new Error("Choose a supported video, audio or font file.");
      let metadata = { size: file.size };
      if (kind === "video" || kind === "audio") {
        metadata = {
          ...metadata,
          ...(await readBrowserMediaMetadata(file, {
            createObjectURL: (value) => URL.createObjectURL(value),
            revokeObjectURL: (url) => URL.revokeObjectURL(url),
            createMediaElement: (tag) => document.createElement(tag),
          })),
        };
      } else {
        const family = prompt(
          "Font family name",
          file.name.replace(/\\.[^.]+$/, ""),
        );
        if (!family?.trim())
          throw new Error("Font import requires a family name.");
        metadata.family = family.trim();
        metadata.style = "normal";
        metadata.weight = "400";
      }
      const project = getProject();
      const asset = createExternalMediaAsset({
        name: file.name,
        mimeType,
        locator: {
          type: "browser-file",
          name: file.name,
          size: file.size,
          lastModified: file.lastModified,
        },
        metadata,
      });
      setProject({ ...project, assets: [...project.assets, asset] });
      sessionResources.set(asset.source.id, file);
      registerRuntimeSource(asset.source.id, file);
      sessionResolutionLabels.set(
        asset.source.id,
        persistentHandle ? "PERSISTENT SOURCE READY" : "SESSION RESOURCE READY",
      );
      let persistenceWarning = "";
      if (persistentHandle && fileHandleStore?.supported) {
        try {
          await fileHandleStore.put(asset.source.id, persistentHandle);
        } catch {
          persistenceWarning = " / HANDLE SAVE FAILED";
        }
      }
      if (kind === "font" && typeof FontFace === "function" && document.fonts) {
        try {
          const handle = await activateFontAsset(
            asset,
            await file.arrayBuffer(),
            {
              createFontFace: (family, bytes, descriptors) =>
                new FontFace(family, bytes, descriptors),
              addFontFace: (face) => document.fonts.add(face),
              removeFontFace: (face) => document.fonts.delete(face),
            },
          );
          sessionFontHandles.set(asset.source.id, handle);
          setStatus(
            "FONT IMPORTED AND ACTIVATED" +
              (persistentHandle ? " / PERSISTENT ACCESS SAVED" : "") +
              persistenceWarning,
          );
        } catch (error) {
          setStatus(
            "FONT IMPORTED; ACTIVATION FAILED / " + error.message,
            true,
          );
        }
      } else {
        setStatus(
          "EXTERNAL " +
            kind.toUpperCase() +
            " IMPORTED / " +
            file.name +
            (persistentHandle
              ? " / PERSISTENT ACCESS SAVED"
              : " / SESSION ONLY") +
            persistenceWarning,
        );
      }
      render();
    } catch (error) {
      setStatus("MEDIA IMPORT FAILED / " + error.message, true);
    }
  }

  importMediaButton.addEventListener("click", async () => {
    importMediaFile.value = "";
    if (
      fileHandleStore?.supported &&
      typeof globalThis.showOpenFilePicker === "function"
    ) {
      try {
        const [handle] = await globalThis.showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: "Video, audio or font",
              accept: {
                "video/mp4": [".mp4", ".m4v"],
                "video/webm": [".webm"],
                "video/quicktime": [".mov"],
                "audio/mpeg": [".mp3"],
                "audio/wav": [".wav"],
                "audio/ogg": [".ogg"],
                "audio/mp4": [".m4a"],
                "audio/flac": [".flac"],
                "font/woff2": [".woff2"],
                "font/woff": [".woff"],
                "font/ttf": [".ttf"],
                "font/otf": [".otf"],
              },
            },
          ],
        });
        await importMedia(await handle.getFile(), handle);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
        setStatus("MEDIA PICKER FAILED / " + error.message, true);
        return;
      }
    }
    importMediaFile.click();
  });
  importMediaFile.addEventListener("change", async (event) => {
    await importMedia(event.target.files?.[0]);
    event.target.value = "";
  });

  query("#manage-assets").addEventListener("click", () => {
    render();
    dialog.showModal();
  });
  query("#asset-management-close").addEventListener("click", () =>
    dialog.close(),
  );
  async function processRecoveryFile(file, target, persistentHandle = null) {
    if (!file || !target) return;
    try {
      if (target.external) {
        const project = getProject();
        const asset = project.assets.find((item) => item.id === target.id);
        if (!asset) throw new Error("External asset no longer exists.");
        const nextProject = {
          ...project,
          assets: project.assets.map((item) =>
            item.id === target.id
              ? relinkExternalAssetSource(item, {
                  locator: {
                    type: "browser-file",
                    name: file.name,
                    size: file.size,
                    lastModified: file.lastModified,
                  },
                  name: file.name,
                  mimeType: inferMediaMimeType(file) || asset.mimeType,
                  size: file.size,
                  lastModified: file.lastModified,
                })
              : item,
          ),
        };
        const updatedAsset = nextProject.assets.find(
          (item) => item.id === target.id,
        );
        const resolution = await resolveExternalAssetSource(updatedAsset, {
          getBrowserFile: async () => file,
        });
        if (resolution.status !== "available")
          throw new Error(
            "Selected file could not be resolved: " + resolution.reason,
          );
        sessionResources.set(updatedAsset.source.id, resolution.resource);
        registerRuntimeSource(updatedAsset.source.id, resolution.resource);
        sessionResolutionLabels.set(
          updatedAsset.source.id,
          "SESSION RESOURCE READY",
        );
        const diagnostics = [];
        if (persistentHandle && fileHandleStore?.supported) {
          try {
            await fileHandleStore.put(updatedAsset.source.id, persistentHandle);
          } catch {
            diagnostics.push("HANDLE NOT PERSISTED");
          }
        }
        if (updatedAsset.source.checksum && globalThis.crypto?.subtle) {
          const checksum = await fingerprintMediaResource(file, {
            digest: (algorithm, bytes) =>
              globalThis.crypto.subtle.digest(algorithm, bytes),
          });
          if (checksum !== updatedAsset.source.checksum)
            diagnostics.push("CHECKSUM");
        }
        if (["video", "audio"].includes(updatedAsset.kind)) {
          const observed = await readBrowserMediaMetadata(file, {
            createObjectURL: (value) => URL.createObjectURL(value),
            revokeObjectURL: (url) => URL.revokeObjectURL(url),
            createMediaElement: (tag) => document.createElement(tag),
          });
          const mismatches = inspectMediaMetadataMismatch(
            {
              ...updatedAsset.mediaMetadata,
              mimeType: updatedAsset.mimeType,
              size: updatedAsset.size,
            },
            observed,
          );
          diagnostics.push(
            ...mismatches.map((item) => item.field.toUpperCase()),
          );
        }
        if (
          updatedAsset.kind === "font" &&
          typeof FontFace === "function" &&
          document.fonts
        ) {
          const previous = sessionFontHandles.get(updatedAsset.source.id);
          previous?.release();
          const handle = await activateFontAsset(
            updatedAsset,
            await file.arrayBuffer(),
            {
              createFontFace: (family, bytes, descriptors) =>
                new FontFace(family, bytes, descriptors),
              addFontFace: (face) => document.fonts.add(face),
              removeFontFace: (face) => document.fonts.delete(face),
            },
          );
          sessionFontHandles.set(updatedAsset.source.id, handle);
        }
        setProject(nextProject);
        setStatus(
          diagnostics.length
            ? "EXTERNAL SOURCE RELINKED WITH DIAGNOSTICS / " +
                diagnostics.join(", ")
            : persistentHandle
              ? "EXTERNAL SOURCE RELINKED / PERSISTENT ACCESS SAVED"
              : "EXTERNAL SOURCE AVAILABLE THIS SESSION / " +
                file.name +
                " / RESELECT AFTER REOPEN",
        );
      } else {
        const source = await readImageAssetFile(file);
        const nextProject = target.missing
          ? restoreMissingProjectAssetSource(getProject(), target.id, source)
          : replaceProjectAssetSource(getProject(), target.id, source);
        setProject(nextProject);
        setStatus(
          (target.missing ? "SOURCE RESTORED / " : "SOURCE RELINKED / ") +
            file.name,
        );
      }
      render();
    } catch (error) {
      setStatus(
        (target.external ? "RESOLUTION FAILED / " : "RECOVERY FAILED / ") +
          error.message,
        true,
      );
    }
  }

  function pickerTypesForAsset(asset) {
    if (asset.kind === "video")
      return [
        {
          description: "Video",
          accept: {
            "video/mp4": [".mp4", ".m4v"],
            "video/webm": [".webm"],
            "video/quicktime": [".mov"],
          },
        },
      ];
    if (asset.kind === "audio")
      return [
        {
          description: "Audio",
          accept: {
            "audio/mpeg": [".mp3"],
            "audio/wav": [".wav"],
            "audio/ogg": [".ogg"],
            "audio/mp4": [".m4a"],
            "audio/flac": [".flac"],
          },
        },
      ];
    return [
      {
        description: "Font",
        accept: {
          "font/woff2": [".woff2"],
          "font/woff": [".woff"],
          "font/ttf": [".ttf"],
          "font/otf": [".otf"],
        },
      },
    ];
  }

  async function restorePersistentSources({ requestPermission = false } = {}) {
    if (!fileHandleStore?.supported)
      return Object.freeze({
        status: "unsupported",
        restored: 0,
        permissionRequired: 0,
      });
    let restored = 0;
    let permissionRequired = 0;
    for (const asset of getProject().assets ?? []) {
      if (asset.source?.kind !== "external") continue;
      if (asset.kind === "image-sequence" && asset.source.imageSequence) {
        const files = new Map();
        let sequencePermissions = 0;
        for (const frame of asset.source.imageSequence.frames) {
          const result = await fileHandleStore.resolve(
            asset.source.id + ":frame:" + frame.frameNumber,
            { requestPermission },
          );
          if (result.status === "available") files.set(frame.name, result.file);
          else if (result.status === "permission-required") {
            permissionRequired += 1;
            sequencePermissions += 1;
          }
        }
        if (files.size) {
          sessionResources.set(asset.source.id, files);
          registerRuntimeSource(asset.source.id, files);
          sessionResolutionLabels.set(
            asset.source.id,
            files.size === asset.source.imageSequence.frames.length
              ? "PERSISTENT SEQUENCE READY"
              : "PARTIAL SEQUENCE / " +
                  files.size +
                  " OF " +
                  asset.source.imageSequence.frames.length,
          );
          restored += files.size;
        } else if (sequencePermissions) {
          sessionResolutionLabels.set(
            asset.source.id,
            "PERMISSION RENEWAL REQUIRED",
          );
        }
        continue;
      }
      const result = await fileHandleStore.resolve(asset.source.id, {
        requestPermission,
      });
      if (result.status === "available") {
        sessionResources.set(asset.source.id, result.file);
        registerRuntimeSource(asset.source.id, result.file);
        sessionResolutionLabels.set(asset.source.id, "PERSISTENT SOURCE READY");
        restored += 1;
        if (
          asset.kind === "font" &&
          typeof FontFace === "function" &&
          document.fonts
        ) {
          try {
            const handle = await activateFontAsset(
              asset,
              await result.file.arrayBuffer(),
              {
                createFontFace: (family, bytes, descriptors) =>
                  new FontFace(family, bytes, descriptors),
                addFontFace: (face) => document.fonts.add(face),
                removeFontFace: (face) => document.fonts.delete(face),
              },
            );
            sessionFontHandles.set(asset.source.id, handle);
          } catch {
            sessionResolutionLabels.set(
              asset.source.id,
              "FONT AVAILABLE / ACTIVATION FAILED",
            );
          }
        }
      } else if (result.status === "permission-required") {
        permissionRequired += 1;
        sessionResolutionLabels.set(
          asset.source.id,
          "PERMISSION RENEWAL REQUIRED",
        );
      } else if (
        result.status === "permission-denied" ||
        result.status === "missing"
      ) {
        sessionResolutionLabels.set(
          asset.source.id,
          result.status.toUpperCase() + " / RELINK",
        );
      }
    }
    render();
    return Object.freeze({ status: "complete", restored, permissionRequired });
  }

  restorePermissionsButton.addEventListener("click", async () => {
    const result = await restorePersistentSources({ requestPermission: true });
    setStatus(
      result.status === "unsupported"
        ? "PERSISTENT FILE ACCESS IS NOT SUPPORTED IN THIS BROWSER."
        : "PERSISTENT SOURCES RESTORED / " +
            result.restored +
            " / PERMISSIONS REQUIRED " +
            result.permissionRequired,
    );
  });

  list.addEventListener("click", async (event) => {
    const button = event.target.closest(
      "[data-recover-asset-id], [data-restore-missing-asset-id], [data-resolve-external-asset-id]",
    );
    if (!button) return;
    const external = Boolean(button.dataset.resolveExternalAssetId);
    const target = {
      id:
        button.dataset.recoverAssetId ??
        button.dataset.restoreMissingAssetId ??
        button.dataset.resolveExternalAssetId,
      missing: Boolean(button.dataset.restoreMissingAssetId),
      external,
    };
    if (
      external &&
      fileHandleStore?.supported &&
      typeof globalThis.showOpenFilePicker === "function"
    ) {
      try {
        const project = getProject();
        const asset = project.assets.find((item) => item.id === target.id);
        const [handle] = await globalThis.showOpenFilePicker({
          multiple: false,
          types: pickerTypesForAsset(asset),
        });
        const file = await handle.getFile();
        await processRecoveryFile(file, target, handle);
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
        setStatus(
          "PERSISTENT RELINK FAILED / " + (error.message ?? "Unknown error"),
          true,
        );
        return;
      }
    }
    recoveryTargetId = target;
    recoveryFile.accept = external
      ? "*/*"
      : "image/png,image/jpeg,image/webp,image/svg+xml";
    recoveryFile.value = "";
    recoveryFile.click();
  });
  recoveryFile.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file || !recoveryTargetId) return;
    const target = recoveryTargetId;
    recoveryTargetId = null;
    await processRecoveryFile(file, target);
    event.target.value = "";
  });
  removeUnused.addEventListener("click", async () => {
    const currentProject = getProject();
    const result = removeUnusedProjectAssets(currentProject);
    if (!result.removedIds.length) return;
    if (
      !confirm(
        "Remove " + result.removedIds.length + " unused source record(s)?",
      )
    )
      return;
    if (fileHandleStore?.supported) {
      for (const assetId of result.removedIds) {
        const asset = currentProject.assets.find((item) => item.id === assetId);
        if (!asset?.source) continue;
        if (asset.source.imageSequence) {
          for (const frame of asset.source.imageSequence.frames)
            await fileHandleStore.delete(
              asset.source.id + ":frame:" + frame.frameNumber,
            );
        }
        await fileHandleStore.delete(asset.source.id);
      }
    }
    setProject(result.project);
    setStatus("REMOVED " + result.removedIds.length + " UNUSED SOURCE(S)");
    render();
  });

  return {
    render,
    getResolvedExternalSource(sourceId) {
      return sessionResources.get(sourceId) ?? null;
    },
    restorePersistentSources,
  };
}
