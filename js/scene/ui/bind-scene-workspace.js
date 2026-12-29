import { query } from "../../shared/dom/query.js";
import { renderSceneWorkspace } from "./render-scene-workspace.js";
import { renderProjectFrame } from "../render/render-project-frame.js";
import { handleAddLayer } from "./handle-add-layer.js";
import { handleAddCompositionLayer } from "./handle-add-composition-layer.js";
import { handleCompositionChange } from "./handle-composition-change.js";
import { handleAddPreset } from "./handle-add-preset.js";
import { handleImportImage } from "./handle-import-image.js";
import {
  renderAssetOptions,
  filterAssetOptions,
  renderAssetBrowser,
} from "./render-asset-options.js";
import { handleAddScenePlate } from "./handle-add-scene-plate.js";
import { handleAddAsset } from "./handle-add-asset.js";
import { handleRemoveLayer } from "./handle-remove-layer.js";
import { handleReorderLayer } from "./handle-reorder-layer.js";
import { handleLayerPropertyChange } from "./handle-layer-property-change.js";
import { handlePresetChange } from "./handle-preset-change.js";
import { handleScenePlateChange } from "./handle-scene-plate-change.js";
import { handleSmartObjectChange } from "./handle-smart-object-change.js";
import { resolveTestHubSceneSmartObject } from "../model/create-test-hub-smart-object.js";
import { dragLayer } from "../transform/drag-layer.js";
import { hitTestLayer } from "../transform/hit-test-layer.js";
import { resizeLayer } from "../transform/resize-layer.js";
import { rotateLayer } from "../transform/rotate-layer.js";
import { alignLayer } from "../transform/align-layer.js";
import { snapAngle } from "../transform/snap-angle.js";
import { updateLayer } from "../model/update-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
import { renderTransformControls } from "./render-transform-controls.js";
import { applyMaterialCatalogItem } from "../../material/catalog/apply-material-catalog-item.js";
import { findLayer } from "./find-layer.js";
import {
  groupLayers,
  ungroupLayer,
  reparentLayer,
  moveLayerRelative,
  resolveLayerNode,
} from "../model/layer-tree.js";
import {
  updatePathsCrossingStationVariation,
  setPathsCrossingStationVariationLock,
} from "../samples/create-paths-crossing-station.js";
import {
  invertTransform,
  transformPoint,
} from "../transform/compose-layer-transform.js";
export function bindSceneWorkspace({
  getProject,
  setProject,
  scenePlateRenderer,
  compositionRenderer,
  getFrame = () => 0,
  onSelectionChange = () => {},
}) {
  let selectedLayerId = null,
    selectedLayerIds = new Set(),
    gesture = null,
    rotationSnapStep = 15,
    editingSmartObjectId = null,
    handlingInspectorChange = false;
  const svg = query("#scene-svg"),
    list = query("#layer-list"),
    empty = query("#layer-empty"),
    inspector = query("#layer-inspector");
  let rendering = false;
  let renderQueued = false;
  let activeBrowserCategory = "ALL";
  const collapsedGroups = new Set();
  const objectSelect = query("#scene-preset");
  const addButton = query("#add-preset");
  const renderBrowser = () => {
    const result = renderAssetBrowser(
      query("#asset-browser-categories"),
      query("#asset-browser-items"),
      objectSelect,
      {
        searchText: query("#asset-browser-search").value,
        activeCategory: activeBrowserCategory,
        onChoose(value, category) {
          if (category) {
            activeBrowserCategory = category;
            renderBrowser();
            return;
          }
          if (!value) return;
          objectSelect.value = value;
          objectSelect.dispatchEvent(new Event("change", { bubbles: true }));
          addButton.click();
        },
      },
    );
    query("#asset-browser-count").textContent =
      result.visible + " / " + result.total + " ENTRIES";
  };
  const sceneFor = (project) => getActiveScene(project);
  const layerFor = (project, id) => findLayer(sceneFor(project), id);
  const contextFor = (project, id) => resolveLayerNode(sceneFor(project), id);
  const toggleLayerFlag = (layerId, property) => {
    const project = getProject();
    const layer = layerFor(project, layerId);
    if (!layer || !["visible", "locked"].includes(property)) return;
    const nextScene = updateLayer(sceneFor(project), layerId, {
      [property]: !Boolean(layer[property]),
    });
    setProject(updateActiveScene(project, nextScene));
    render();
  };
  const onToggleVisibility = (layerId) => toggleLayerFlag(layerId, "visible");
  const onToggleLock = (layerId) => toggleLayerFlag(layerId, "locked");
  const render = () => {
    // Replacing a focused inspector control can synchronously dispatch blur/change.
    // Coalesce that re-entrant render instead of mutating the same subtree twice.
    if (rendering) {
      renderQueued = true;
      return;
    }
    rendering = true;
    try {
      document.documentElement.dataset.sceneRenderSourceId =
        editingSmartObjectId ?? "none";
      const project = getProject();
      renderSceneWorkspace({
        project,
        svg,
        list,
        empty,
        inspector,
        selectedLayerId,
        selectedLayerIds,
        collapsedGroups,
        onSelect: selectLayer,
        onToggleGroup,
        onReparent: reparentIntoGroup,
        onReorder: reorderRelative,
        onReparentRoot: reparentToRoot,
        onToggleVisibility,
        onToggleLock,
        scenePlateRenderer,
        compositionRenderer,
        frame: getFrame(),
        editingSmartObjectId,
        onSmartObjectAction: handleSmartObjectAction,
        preserveInspector: handlingInspectorChange,
      });
      renderAssetOptions(objectSelect, project.assets);
      filterAssetOptions(objectSelect, query("#asset-browser-search").value);
      renderBrowser();
      query("#delete-layer").disabled = !selectedLayerId;
      query("#group-layers").disabled = selectedLayerIds.size < 2;
      const selected = layerFor(project, selectedLayerId);
      query("#ungroup-layer").disabled = selected?.type !== "group";
      query("#layer-out").disabled = !contextFor(project, selectedLayerId)
        ?.parent;
      const context = contextFor(project, selectedLayerId);
      renderTransformControls(
        svg,
        context?.editable ? selected : null,
        [],
        context?.parentTransform,
      );
    } finally {
      rendering = false;
      if (renderQueued) {
        renderQueued = false;
        queueMicrotask(render);
      }
    }
  };
  const renderFrame = (frame = getFrame()) => {
    const project = getProject();
    try {
      const result = renderProjectFrame({
        svg,
        project,
        frame,
        selectedLayerId,
        renderOptions: {
          renderScenePlate: scenePlateRenderer,
          renderComposition: compositionRenderer,
        },
      });
      document.documentElement.dataset.sceneWorkspaceFrameStatus = "rendered";
      document.documentElement.dataset.sceneWorkspaceFrameError = "";
      const selected = layerFor(project, selectedLayerId);
      const context = contextFor(project, selectedLayerId);
      renderTransformControls(
        svg,
        context?.editable ? selected : null,
        [],
        context?.parentTransform,
      );
      return result;
    } catch (error) {
      document.documentElement.dataset.sceneWorkspaceFrameStatus = "error";
      document.documentElement.dataset.sceneWorkspaceFrameError = String(
        error?.stack ?? error,
      );
      throw error;
    }
  };
  const getSelectedLayer = () =>
    layerFor(getProject(), selectedLayerId) ?? null;
  const selectLayer = (id, { multi = false } = {}) => {
    const nextLayer = layerFor(getProject(), id);
    if (
      editingSmartObjectId &&
      nextLayer?.smartObjectId !== editingSmartObjectId
    ) {
      editingSmartObjectId = null;
    }
    const context = id ? contextFor(getProject(), id) : null;
    for (const ancestor of context?.ancestors ?? [])
      collapsedGroups.delete(ancestor.id);
    if (multi) {
      const next = new Set(selectedLayerIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      selectedLayerIds = next;
      if (next.has(id)) selectedLayerId = id;
      else if (selectedLayerId === id)
        selectedLayerId = [...next].at(-1) ?? null;
    } else {
      selectedLayerId = id;
      selectedLayerIds = new Set(id ? [id] : []);
    }
    render();
    onSelectionChange(getSelectedLayer());
  };
  const onToggleGroup = (id) => {
    if (collapsedGroups.has(id)) collapsedGroups.delete(id);
    else collapsedGroups.add(id);
    render();
  };
  const applyReparent = (layerId, parentId) => {
    try {
      const project = getProject();
      const scene = sceneFor(project);
      const nextScene = reparentLayer(scene, layerId, parentId);
      setProject(updateActiveScene(project, nextScene));
      selectLayer(layerId);
    } catch (error) {
      alert(error.message);
    }
  };
  const reparentIntoGroup = (layerId, parentId) => {
    if (layerId === parentId) return;
    applyReparent(layerId, parentId);
  };
  const reparentToRoot = (layerId) => applyReparent(layerId, null);
  const reorderRelative = (layerId, targetId, position) => {
    try {
      const project = getProject();
      const nextScene = moveLayerRelative(
        sceneFor(project),
        layerId,
        targetId,
        position,
      );
      setProject(updateActiveScene(project, nextScene));
      selectLayer(layerId);
    } catch (error) {
      alert(error.message);
    }
  };
  const point = (event) => {
    const p = svg.createSVGPoint();
    p.x = event.clientX;
    p.y = event.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  const preview = (base, layer, guides = []) => {
    const scene = sceneFor(base);
    const nextScene = updateLayer(scene, layer.id, layer);
    const project = updateActiveScene(base, nextScene);
    renderSceneWorkspace({
      project,
      svg,
      list,
      empty,
      inspector,
      selectedLayerId,
      selectedLayerIds,
      collapsedGroups,
      onSelect: selectLayer,
      onToggleGroup,
      onReparent: reparentIntoGroup,
      onReorder: reorderRelative,
      onReparentRoot: reparentToRoot,
      onToggleVisibility,
      onToggleLock,
      scenePlateRenderer,
      compositionRenderer,
      frame: getFrame(),
      editingSmartObjectId,
      onSmartObjectAction: handleSmartObjectAction,
    });
    renderTransformControls(
      svg,
      layer,
      guides,
      contextFor(base, layer.id)?.parentTransform,
    );
  };
  const commit = (base, layer) => {
    setProject(
      updateActiveScene(base, updateLayer(sceneFor(base), layer.id, layer)),
    );
    render();
  };
  query("#asset-browser-search").addEventListener("input", (event) => {
    filterAssetOptions(objectSelect, event.target.value);
    renderBrowser();
  });
  objectSelect.addEventListener("change", () => {
    addButton.textContent = objectSelect.value.startsWith("material:")
      ? "APPLY"
      : "ADD";
  });
  addButton.addEventListener("click", () => {
    const presetId = objectSelect.value;
    if (!presetId) return;
    const project = getProject();
    if (presetId.startsWith("material:")) {
      try {
        const [, kind, id] = presetId.split(":");
        applyMaterialCatalogItem({
          project,
          layerId: selectedLayerId,
          item: { kind, id },
          setProject,
        });
        render();
      } catch (error) {
        alert(error.message);
      }
      return;
    }
    if (presetId.startsWith("composition:"))
      handleAddCompositionLayer({
        compositionType: presetId.slice("composition:".length),
        project,
        setProject,
        onSelect: selectLayer,
      });
    else if (presetId.startsWith("shape:"))
      handleAddLayer({
        type: presetId.slice(6),
        project,
        setProject,
        onSelect: selectLayer,
      });
    else if (presetId.startsWith("scene:"))
      handleAddScenePlate({
        sceneId: presetId.slice(6),
        project,
        setProject,
        onSelect: selectLayer,
      });
    else if (presetId.startsWith("asset:"))
      handleAddAsset({
        assetId: presetId.slice(6),
        project,
        setProject,
        onSelect: selectLayer,
      });
    else
      handleAddPreset({ presetId, project, setProject, onSelect: selectLayer });
    render();
  });
  query("#rotation-snap")?.addEventListener("change", (event) => {
    rotationSnapStep = Number(event.target.value) || 0;
  });
  query("#import-image").addEventListener("click", () =>
    query("#image-file").click(),
  );
  query("#image-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await handleImportImage({
        file,
        project: getProject(),
        setProject,
        onSelect: selectLayer,
      });
      render();
    } catch (error) {
      alert(error.message);
    }
    event.target.value = "";
  });
  query("#group-layers").addEventListener("click", () => {
    const project = getProject();
    try {
      const result = groupLayers(sceneFor(project), [...selectedLayerIds], {
        name: "Group",
      });
      setProject(updateActiveScene(project, result.scene));
      selectLayer(result.group.id);
    } catch (error) {
      alert(error.message);
    }
  });
  query("#ungroup-layer").addEventListener("click", () => {
    const project = getProject();
    try {
      const result = ungroupLayer(sceneFor(project), selectedLayerId);
      setProject(updateActiveScene(project, result.scene));
      selectLayer(result.children[0]?.id ?? null);
    } catch (error) {
      alert(error.message);
    }
  });
  query("#layer-out").addEventListener("click", () => {
    const context = contextFor(getProject(), selectedLayerId);
    if (!context?.parent) return;
    const destination =
      context.ancestors.length > 1 ? context.ancestors.at(-2).id : null;
    applyReparent(selectedLayerId, destination);
  });
  query("#delete-layer").addEventListener("click", () => {
    handleRemoveLayer({
      project: getProject(),
      setProject,
      layerId: selectedLayerId,
      onSelect: selectLayer,
    });
    render();
  });
  for (const [selector, direction] of [
    ["#layer-up", 1],
    ["#layer-down", -1],
  ])
    query(selector).addEventListener("click", () => {
      handleReorderLayer({
        project: getProject(),
        setProject,
        layerId: selectedLayerId,
        direction,
      });
      render();
    });
  for (const key of ["name", "x", "y", "width", "height", "fill", "rotation"]) {
    const input = query("#layer-" + key);
    if (input)
      input.addEventListener("change", (event) => {
        handleLayerPropertyChange({
          project: getProject(),
          setProject,
          layerId: selectedLayerId,
          key,
          value: event.target.value,
        });
        render();
      });
  }
  const handleSmartObjectAction = ({ actionName, element, passId, key }) => {
    if (actionName === "open") {
      editingSmartObjectId = getSelectedLayer()?.smartObjectId ?? null;
    } else if (actionName === "back") {
      editingSmartObjectId = null;
    } else if (actionName === "toggle-pass") {
      const layer = getSelectedLayer();
      const nextVisible = element.textContent.trim().toUpperCase() === "HIDDEN";
      try {
        if (editingSmartObjectId) {
          handleSmartObjectChange({
            project: getProject(),
            setProject,
            smartObjectId: editingSmartObjectId,
            key: "passes." + passId + ".visible",
            value: nextVisible,
          });
        } else if (layer?.smartObjectId) {
          handleScenePlateChange({
            project: getProject(),
            setProject,
            layerId: layer.id,
            key: "passes." + passId + ".visible",
            value: nextVisible,
          });
        } else {
          throw new Error(
            "Select a linked scene instance before editing a render pass.",
          );
        }
      } catch (error) {
        alert(error.message);
      }
    } else if (actionName === "reset-color") {
      try {
        if (editingSmartObjectId) {
          handleSmartObjectChange({
            project: getProject(),
            setProject,
            smartObjectId: editingSmartObjectId,
            key,
            value: "",
          });
        } else if (selectedLayerId) {
          handleScenePlateChange({
            project: getProject(),
            setProject,
            layerId: selectedLayerId,
            key,
            value: "",
          });
        }
      } catch (error) {
        alert(error.message);
      }
    }
    document.documentElement.dataset.smartObjectEditorMode =
      editingSmartObjectId ? "source" : "instance";
    document.documentElement.dataset.smartObjectLastCallback = actionName;
    render();
  };
  query("#preset-parameters").addEventListener("click", (event) => {
    const action = event.target.closest("[data-master-action]")?.dataset
      .masterAction;
    if (!action) return;
    const project = getProject();
    const layer = layerFor(project, selectedLayerId);
    if (!layer || layer.type !== "group") return;
    try {
      if (action === "promote") {
        setProject(
          updateActiveScene(
            project,
            updateLayer(sceneFor(project), layer.id, {
              masterLayer: {
                version: 1,
                role: "scene-master",
                variation: {
                  version: 1,
                  seed: 0,
                  slots: [],
                },
              },
            }),
          ),
        );
      } else if (action === "demote") {
        setProject(
          updateActiveScene(
            project,
            updateLayer(sceneFor(project), layer.id, { masterLayer: null }),
          ),
        );
      } else if (action === "reroll" || action === "apply-seed") {
        const input = query(
          '#preset-parameters [data-master-variation-seed="true"]',
        );
        const currentSeed = Number(layer.masterLayer?.variation?.seed ?? 0);
        const seed =
          action === "reroll" ? (currentSeed + 1) >>> 0 : Number(input.value);
        if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
          throw new RangeError(
            "Variation seed must be an unsigned 32-bit integer.",
          );
        setProject(
          action === "reroll" ||
            project.extensions?.["henkei.sample"]?.id ===
              "paths-crossing-station"
            ? updatePathsCrossingStationVariation(project, { seed })
            : updateActiveScene(
                project,
                updateLayer(sceneFor(project), layer.id, {
                  masterLayer: {
                    ...layer.masterLayer,
                    variation: {
                      ...layer.masterLayer.variation,
                      seed,
                    },
                  },
                }),
              ),
        );
      }
    } catch (error) {
      alert(error.message);
    }
  });
  query("#preset-parameters").addEventListener("change", (event) => {
    if (handlingInspectorChange) return;
    handlingInspectorChange = true;
    try {
      const groupInput = event.target.closest("[data-group-property]");
      if (groupInput && selectedLayerId) {
        const project = getProject();
        const layer = layerFor(project, selectedLayerId);
        if (!layer || layer.type !== "group") return;
        const property = groupInput.dataset.groupProperty;
        const rawValue =
          groupInput.type === "checkbox"
            ? groupInput.checked
            : groupInput.value;
        let patch;
        if (property === "blendMode" || property === "isolation")
          patch = { [property]: rawValue };
        else if (property === "clipToBounds")
          patch = {
            clip: rawValue
              ? {
                  version: 1,
                  shape: {
                    type: "rect",
                    x: 0,
                    y: 0,
                    width: layer.width,
                    height: layer.height,
                  },
                }
              : null,
          };
        else if (property === "maskShape") {
          if (rawValue === "none") patch = { mask: null };
          else {
            const insetX = layer.width * 0.1,
              insetY = layer.height * 0.1;
            patch = {
              mask: {
                version: 1,
                mode: layer.mask?.mode ?? "alpha",
                shape:
                  rawValue === "path"
                    ? {
                        type: "path",
                        d:
                          "M " +
                          insetX +
                          " " +
                          insetY +
                          " H " +
                          (layer.width - insetX) +
                          " V " +
                          (layer.height - insetY) +
                          " H " +
                          insetX +
                          " Z",
                        fill: "#ffffff",
                      }
                    : {
                        type: rawValue,
                        x: insetX,
                        y: insetY,
                        width: layer.width - insetX * 2,
                        height: layer.height - insetY * 2,
                        fill: "#ffffff",
                      },
              },
            };
          }
          // The inspector subtree is preserved during property commits, so update
          // this dependent control in place rather than relying on a full rerender.
          const maskModeControl = query(
            '#preset-parameters [data-group-property="maskMode"]',
          );
          if (maskModeControl) maskModeControl.disabled = rawValue === "none";
        } else if (property === "maskMode") {
          if (!layer.mask) return;
          patch = { mask: { ...layer.mask, mode: rawValue } };
        } else if (property === "effectPreset") {
          const effects =
            rawValue === "none"
              ? []
              : rawValue === "blur"
                ? [
                    {
                      id: "group-soft-blur",
                      type: "blur",
                      version: 1,
                      enabled: true,
                      order: 0,
                      seed: null,
                      stage: "finish",
                      parameters: { radius: 2 },
                    },
                  ]
                : [
                    {
                      id: "group-ink-shadow",
                      type: "drop-shadow",
                      version: 1,
                      enabled: true,
                      order: 0,
                      seed: null,
                      stage: "finish",
                      parameters: {
                        dx: 0,
                        dy: 5,
                        radius: 3,
                        color: "#292a28",
                        opacity: 0.3,
                      },
                    },
                  ];
          patch = { effects };
        }
        if (patch) {
          setProject(
            updateActiveScene(
              project,
              updateLayer(sceneFor(project), layer.id, patch),
            ),
          );
          render();
        }
        return;
      }
      const variationLock = event.target.closest(
        "[data-master-variation-lock]",
      );
      if (variationLock && selectedLayerId) {
        const next = setPathsCrossingStationVariationLock(
          getProject(),
          variationLock.dataset.masterVariationLock,
          variationLock.checked,
        );
        setProject(next);
        return;
      }
      const smartObjectInput = event.target.closest("[data-smart-object-key]");
      if (smartObjectInput && editingSmartObjectId) {
        const value =
          smartObjectInput.type === "checkbox"
            ? smartObjectInput.checked
            : smartObjectInput.type === "number"
              ? Number(smartObjectInput.value)
              : smartObjectInput.value;
        try {
          handleSmartObjectChange({
            project: getProject(),
            setProject,
            smartObjectId: editingSmartObjectId,
            key: smartObjectInput.dataset.smartObjectKey,
            value,
          });
          smartObjectInput.setCustomValidity("");
          render();
        } catch (error) {
          smartObjectInput.setCustomValidity(error.message);
          smartObjectInput.reportValidity();
        }
        return;
      }
      const compositionInput = event.target.closest("[data-composition-key]");
      if (compositionInput && selectedLayerId) {
        const value =
          compositionInput.type === "checkbox"
            ? compositionInput.checked
            : compositionInput.type === "number"
              ? Number(compositionInput.value)
              : compositionInput.value;
        try {
          handleCompositionChange({
            project: getProject(),
            setProject,
            layerId: selectedLayerId,
            key: compositionInput.dataset.compositionKey,
            value,
          });
          compositionInput.setCustomValidity("");
          render();
        } catch (error) {
          compositionInput.setCustomValidity(error.message);
          compositionInput.reportValidity();
        }
        return;
      }
      const scenePlateInput = event.target.closest("[data-scene-plate-key]");
      if (scenePlateInput && selectedLayerId) {
        const value =
          scenePlateInput.type === "number"
            ? Number(scenePlateInput.value)
            : scenePlateInput.value;
        try {
          handleScenePlateChange({
            project: getProject(),
            setProject,
            layerId: selectedLayerId,
            key: scenePlateInput.dataset.scenePlateKey,
            value,
          });
          scenePlateInput.setCustomValidity("");
          render();
        } catch (error) {
          scenePlateInput.setCustomValidity(error.message);
          scenePlateInput.reportValidity();
        }
        return;
      }
      const input = event.target.closest("[data-preset-key]");
      if (!input || !selectedLayerId) return;
      const value =
        input.type === "checkbox"
          ? input.checked
          : input.type === "number"
            ? Number(input.value)
            : input.value;
      try {
        handlePresetChange({
          project: getProject(),
          setProject,
          layerId: selectedLayerId,
          key: input.dataset.presetKey,
          value,
        });
        input.setCustomValidity("");
        render();
      } catch (error) {
        input.setCustomValidity(error.message);
        input.reportValidity();
      }
    } finally {
      handlingInspectorChange = false;
    }
  });
  const align = query("#frame-alignment");
  align?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-align-frame]");
    if (!button || !selectedLayerId) return;
    const project = getProject(),
      scene = sceneFor(project),
      layer = layerFor(project, selectedLayerId);
    if (!scene || !layer) return;
    commit(
      project,
      alignLayer(layer, button.dataset.alignFrame, {
        width: scene.width,
        height: scene.height,
      }),
    );
  });
  const gestureContext = (project, id) => {
    const context = contextFor(project, id);
    if (!context || !context.editable) return null;
    return context;
  };
  const transformContextForPeers = (scene) => ({
    parentTransformForLayer: (layer) =>
      resolveLayerNode(scene, layer.id)?.parentTransform ?? [1, 0, 0, 1, 0, 0],
  });
  svg.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const handle = event.target.closest("[data-transform-handle]");
    const target = event.target.closest("[data-layer-id]");
    const id = handle ? selectedLayerId : target?.dataset.layerId;
    if (!id) return;
    const project = getProject();
    const scene = sceneFor(project);
    const context = gestureContext(project, id);
    const layer = context?.layer;
    const location = point(event);
    if (!layer) return;
    if (
      !handle &&
      !hitTestLayer(layer, location, {
        asset:
          project.assets?.find((asset) => asset.id === layer.assetId) ?? null,
        parentTransform: context.parentTransform,
      })
    )
      return;
    if (selectedLayerId !== id || selectedLayerIds.size !== 1) selectLayer(id);
    const parentInverse = invertTransform(context.parentTransform);
    gesture = {
      id,
      parentTransform: context.parentTransform,
      parentInverse,
      kind:
        handle?.dataset.transformHandle === "rotate"
          ? "rotate"
          : handle
            ? "resize"
            : "move",
      handle: handle?.dataset.transformHandle ?? null,
      start: location,
      startParent: transformPoint(parentInverse, location),
      origin: { ...layer },
      siblings: context.siblings,
      project,
      moved: false,
    };
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener("pointermove", (event) => {
    if (!gesture) return;
    const current = point(event),
      delta = {
        x: current.x - gesture.start.x,
        y: current.y - gesture.start.y,
      };
    if (Math.hypot(delta.x, delta.y) < 0.35) return;
    const scene = sceneFor(gesture.project),
      matrix = svg.getScreenCTM(),
      screenScale = Math.max(0.0001, Math.hypot(matrix.a, matrix.b));
    let layer,
      guides = [];
    if (gesture.kind === "move") {
      const snapped = dragLayer(gesture.origin, delta, {
        layers: gesture.siblings,
        parentTransform: gesture.parentTransform,
        ...transformContextForPeers(scene),
        documentWidth: scene.width,
        documentHeight: scene.height,
        assets: gesture.project.assets,
        threshold: 8 / screenScale,
      });
      layer = snapped.transform;
      guides = snapped.guides;
    } else if (gesture.kind === "resize") {
      layer = resizeLayer(gesture.origin, gesture.handle, delta, {
        minimum: 1,
        aspectLock: event.shiftKey,
        parentTransform: gesture.parentTransform,
      });
    } else {
      const currentParent = transformPoint(gesture.parentInverse, current);
      layer = rotateLayer(gesture.origin, gesture.startParent, currentParent);
      if (!event.altKey && rotationSnapStep > 0)
        layer.rotation = snapAngle(layer.rotation, rotationSnapStep);
    }
    gesture.moved = true;
    preview(gesture.project, layer, guides);
  });
  const endGesture = (event) => {
    if (!gesture) return;
    const state = gesture;
    gesture = null;
    if (!state.moved) {
      render();
      return;
    }
    const current = point(event),
      delta = { x: current.x - state.start.x, y: current.y - state.start.y },
      scene = sceneFor(state.project);
    let layer;
    if (state.kind === "move") {
      const matrix = svg.getScreenCTM(),
        screenScale = Math.max(0.0001, Math.hypot(matrix.a, matrix.b));
      layer = dragLayer(state.origin, delta, {
        layers: state.siblings,
        parentTransform: state.parentTransform,
        ...transformContextForPeers(scene),
        documentWidth: scene.width,
        documentHeight: scene.height,
        assets: state.project.assets,
        threshold: 8 / screenScale,
      }).transform;
    } else if (state.kind === "resize") {
      layer = resizeLayer(state.origin, state.handle, delta, {
        minimum: 1,
        aspectLock: event.shiftKey,
        parentTransform: state.parentTransform,
      });
    } else {
      const currentParent = transformPoint(state.parentInverse, current);
      layer = rotateLayer(state.origin, state.startParent, currentParent);
      if (!event.altKey && rotationSnapStep > 0)
        layer.rotation = snapAngle(layer.rotation, rotationSnapStep);
    }
    commit(state.project, layer);
  };
  svg.addEventListener("pointerup", endGesture);
  svg.addEventListener("pointercancel", () => {
    gesture = null;
    render();
  });
  svg.addEventListener("click", (event) => {
    const target = event.target.closest("[data-layer-id]");
    if (!target) return;
    const project = getProject();
    const context = gestureContext(project, target.dataset.layerId);
    if (
      context &&
      hitTestLayer(context.layer, point(event), {
        asset:
          project.assets?.find((asset) => asset.id === context.layer.assetId) ??
          null,
        parentTransform: context.parentTransform,
      })
    )
      selectLayer(context.layer.id);
  });
  render();
  return Object.freeze({
    render,
    renderFrame,
    selectedLayerId: () => selectedLayerId,
    getSelectedLayer,
    selectLayer,
  });
}
