import { query } from "../shared/dom/query.js";
import {
  inspectProjectAssets,
  removeUnusedProjectAssets,
  replaceProjectAssetSource,
  restoreMissingProjectAssetSource,
} from "../core/assets/inspect-project-assets.js";
import { readImageAssetFile } from "../scene/ui/read-image-asset-file.js";
import {
  relinkExternalAssetSource,
  resolveExternalAssetSource,
} from "../core/assets/resolve-external-asset-source.js";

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

export function bindAssetManagement({ getProject, setProject }) {
  const dialog = query("#asset-management-dialog");
  const summary = query("#asset-report-summary");
  const list = query("#asset-report-list");
  const issues = query("#asset-report-issues");
  const status = query("#asset-management-status");
  const removeUnused = query("#asset-remove-unused");
  const recoveryFile = query("#asset-recovery-file");
  let recoveryTargetId = null;
  let statusMessage = "";
  const sessionResources = new Map();
  const sessionResolutionLabels = new Map();

  const setStatus = (message, isError = false) => {
    statusMessage = message;
    status.textContent = message;
    status.dataset.state = isError ? "error" : "normal";
  };

  const render = () => {
    const report = inspectProjectAssets(getProject());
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
        "MISSING SOURCE REFERENCE / " + missing.assetId + " / " +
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
        (asset.mimeType ?? "UNKNOWN TYPE") + " / " +
        formatBytes(asset.bytes) + " / " +
        (asset.sourceKind ?? "unknown").toUpperCase() + " / " +
        (asset.availability ?? "unresolved").toUpperCase() + " / " +
        (sessionResolutionLabels.get(asset.sourceId) ??
          (asset.locator?.type === "browser-file" ? "RELINK REQUIRED" : "")) +
        (sessionResolutionLabels.has(asset.sourceId) || asset.locator?.type === "browser-file" ? " / " : "") +
        asset.referenceCount + " PLACEMENT" +
        (asset.referenceCount === 1 ? "" : "S");
      const identity = document.createElement("p");
      identity.className = "asset-report-id";
      identity.textContent = asset.id || "NO STABLE ID";
      main.append(title, detail, identity);

      const findings = document.createElement("div");
      findings.className = "asset-report-findings";
      for (const issue of asset.issues) {
        const note = document.createElement("span");
        note.textContent = ISSUE_LABELS[issue.code] ?? issue.code.replaceAll("-", " ").toUpperCase();
        findings.append(note);
      }
      main.append(findings);

      const actions = document.createElement("div");
      actions.className = "asset-report-actions";
      if (asset.sourceKind === "external") {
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
        missing.layerIds.length + " EXISTING PLACEMENT" +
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
      status.dataset.state = /^(RECOVERY|RESOLUTION) FAILED/.test(statusMessage) ? "error" : "normal";
    } else {
      status.textContent = "EMBEDDED SOURCES TRAVEL WITH ELIHK; EXTERNAL LOCATORS REQUIRE RESOLUTION.";
      status.dataset.state = "normal";
    }
    return report;
  };

  query("#manage-assets").addEventListener("click", () => {
    render();
    dialog.showModal();
  });
  query("#asset-management-close").addEventListener("click", () => dialog.close());
  list.addEventListener("click", (event) => {
    const button = event.target.closest("[data-recover-asset-id], [data-restore-missing-asset-id], [data-resolve-external-asset-id]");
    if (!button) return;
    const external = Boolean(button.dataset.resolveExternalAssetId);
    recoveryTargetId = {
      id: button.dataset.recoverAssetId ?? button.dataset.restoreMissingAssetId ?? button.dataset.resolveExternalAssetId,
      missing: Boolean(button.dataset.restoreMissingAssetId),
      external,
    };
    recoveryFile.accept = external ? "*/*" : "image/png,image/jpeg,image/webp,image/svg+xml";
    recoveryFile.value = "";
    recoveryFile.click();
  });
  recoveryFile.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file || !recoveryTargetId) return;
    const target = recoveryTargetId;
    recoveryTargetId = null;
    try {
      if (target.external) {
        const project = getProject();
        const asset = project.assets.find((item) => item.id === target.id);
        if (!asset) throw new Error("External asset no longer exists.");
        const nextProject = {
          ...project,
          assets: project.assets.map((item) => item.id === target.id
            ? relinkExternalAssetSource(item, {
                locator: {
                  type: "browser-file",
                  name: file.name,
                  size: file.size,
                  lastModified: file.lastModified,
                },
                name: file.name,
                mimeType: file.type || asset.mimeType,
                size: file.size,
                lastModified: file.lastModified,
              })
            : item),
        };
        const updatedAsset = nextProject.assets.find((item) => item.id === target.id);
        const resolution = await resolveExternalAssetSource(updatedAsset, {
          getBrowserFile: async () => file,
        });
        if (resolution.status !== "available")
          throw new Error("Selected file could not be resolved: " + resolution.reason);
        sessionResources.set(updatedAsset.source.id, resolution.resource);
        sessionResolutionLabels.set(updatedAsset.source.id, "SESSION RESOURCE READY");
        setProject(nextProject);
        setStatus("EXTERNAL SOURCE AVAILABLE THIS SESSION / " + file.name + " / RESELECT AFTER REOPEN");
      } else {
        const source = await readImageAssetFile(file);
        const nextProject = target.missing
          ? restoreMissingProjectAssetSource(getProject(), target.id, source)
          : replaceProjectAssetSource(getProject(), target.id, source);
        setProject(nextProject);
        setStatus((target.missing ? "SOURCE RESTORED / " : "SOURCE RELINKED / ") + file.name);
      }
      render();
    } catch (error) {
      setStatus((target.external ? "RESOLUTION FAILED / " : "RECOVERY FAILED / ") + error.message, true);
    } finally {
      event.target.value = "";
    }
  });
  removeUnused.addEventListener("click", () => {
    const result = removeUnusedProjectAssets(getProject());
    if (!result.removedIds.length) return;
    if (!confirm("Remove " + result.removedIds.length + " unused source record(s)?"))
      return;
    setProject(result.project);
    setStatus("REMOVED " + result.removedIds.length + " UNUSED SOURCE(S)");
    render();
  });

  return {
    render,
    getResolvedExternalSource(sourceId) {
      return sessionResources.get(sourceId) ?? null;
    },
  };
}
