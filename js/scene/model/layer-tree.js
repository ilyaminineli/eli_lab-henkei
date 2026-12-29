import { createId } from "../../shared/id/create-id.js";
import {
  createLayerTransform,
  invertTransform,
  multiplyTransforms,
  resolveLayerTransform,
  transformBounds,
} from "../transform/compose-layer-transform.js";

const IDENTITY = [1, 0, 0, 1, 0, 0];

export function resolveLayerNode(scene, layerId) {
  if (!scene || !Array.isArray(scene.layers) || !layerId) return null;
  const visit = (layers, parent, ancestors, parentTransform, inherited) => {
    for (let index = 0; index < layers.length; index += 1) {
      const layer = layers[index];
      if (!layer || typeof layer !== "object") continue;
      const visible = inherited.visible && layer.visible !== false;
      const locked = inherited.locked || layer.locked === true;
      if (layer.id === layerId) {
        return {
          layer,
          parent,
          siblings: layers,
          index,
          ancestors: [...ancestors],
          parentTransform: [...parentTransform],
          documentTransform: resolveLayerTransform(layer, parentTransform),
          effectiveVisible: visible,
          effectiveLocked: locked,
          editable: visible && !locked,
        };
      }
      if (layer.type === "group" && Array.isArray(layer.children)) {
        const nextTransform = resolveLayerTransform(layer, parentTransform);
        const result = visit(
          layer.children,
          layer,
          [...ancestors, layer],
          nextTransform,
          { visible, locked },
        );
        if (result) return result;
      }
    }
    return null;
  };
  return visit(scene.layers, null, [], IDENTITY, {
    visible: true,
    locked: false,
  });
}

export function updateLayerNode(scene, layerId, patch) {
  let found = false;
  const update = (layers) =>
    layers.map((layer) => {
      if (layer.id === layerId) {
        found = true;
        return { ...layer, ...patch, id: layer.id, type: layer.type };
      }
      if (layer.type === "group" && Array.isArray(layer.children)) {
        const children = update(layer.children);
        if (children !== layer.children) return { ...layer, children };
      }
      return layer;
    });
  const layers = update(scene.layers);
  if (!found) throw new Error("Layer not found: " + layerId);
  return { ...scene, layers };
}

function mapLayerArrays(layers, callback) {
  let changed = false;
  const next = layers.map((layer, index) => {
    const mapped = callback(layer, index);
    if (mapped !== layer) changed = true;
    if (mapped.type === "group" && Array.isArray(mapped.children)) {
      const children = mapLayerArrays(mapped.children, callback);
      if (children !== mapped.children) {
        changed = true;
        return { ...mapped, children };
      }
    }
    return mapped;
  });
  return changed ? next : layers;
}

export function removeLayerNode(scene, layerId) {
  const remove = (layers) => {
    const index = layers.findIndex((layer) => layer.id === layerId);
    if (index >= 0) return layers.filter((layer) => layer.id !== layerId);
    let changed = false;
    const next = layers.map((layer) => {
      if (layer.type !== "group" || !Array.isArray(layer.children))
        return layer;
      const children = remove(layer.children);
      if (children !== layer.children) {
        changed = true;
        return { ...layer, children };
      }
      return layer;
    });
    return changed ? next : layers;
  };
  const layers = remove(scene.layers);
  return layers === scene.layers ? scene : { ...scene, layers };
}

export function reorderLayerNode(scene, layerId, direction) {
  const context = resolveLayerNode(scene, layerId);
  if (!context) return scene;
  const siblings = [...context.siblings];
  const to = Math.max(
    0,
    Math.min(siblings.length - 1, context.index + Math.sign(direction)),
  );
  if (to === context.index) return scene;
  const [item] = siblings.splice(context.index, 1);
  siblings.splice(to, 0, item);

  const replace = (layers) => {
    if (layers === context.siblings) return siblings;
    let changed = false;
    const next = layers.map((layer) => {
      if (layer.type !== "group" || !Array.isArray(layer.children))
        return layer;
      const children = replace(layer.children);
      if (children !== layer.children) {
        changed = true;
        return { ...layer, children };
      }
      return layer;
    });
    return changed ? next : layers;
  };
  return { ...scene, layers: replace(scene.layers) };
}

function layerFromTransform(layer, matrix) {
  const [a, b, , , e, f] = matrix;
  const rotation = (Math.atan2(b, a) * 180) / Math.PI;
  const angle = (rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const cx = layer.width / 2;
  const cy = layer.height / 2;
  return {
    ...layer,
    x: e - cx + cos * cx - sin * cy,
    y: f - cy + sin * cx + cos * cy,
    rotation: Math.abs(rotation) < 1e-10 ? 0 : rotation,
  };
}

function replaceChildren(scene, parentId, children) {
  if (!parentId) return { ...scene, layers: children };
  return updateLayerNode(scene, parentId, { children });
}

function insertAt(layers, item, index) {
  const next = [...layers];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, item);
  return next;
}

/** Group sibling layers without changing their document-space transforms. */
export function groupLayers(scene, layerIds, { name = "Group" } = {}) {
  const uniqueIds = [...new Set(layerIds ?? [])];
  if (uniqueIds.length < 2)
    throw new Error("Select at least two sibling layers to create a group.");
  const contexts = uniqueIds.map((id) => resolveLayerNode(scene, id));
  if (contexts.some((context) => !context))
    throw new Error("Every selected layer must exist in the scene.");
  const first = contexts[0];
  if (contexts.some((context) => context.siblings !== first.siblings))
    throw new Error("Only sibling layers can be grouped together.");
  if (
    contexts.some(
      (context) => context.effectiveLocked || !context.effectiveVisible,
    )
  )
    throw new Error("Hidden or locked layers cannot be grouped.");
  const selected = new Set(uniqueIds);
  const members = first.siblings.filter((layer) => selected.has(layer.id));
  const indexes = members.map((layer) =>
    first.siblings.findIndex((item) => item.id === layer.id),
  );
  const frames = members.map((layer) =>
    transformBounds(createLayerTransform(layer), {
      x: 0,
      y: 0,
      width: layer.width,
      height: layer.height,
    }),
  );
  const left = Math.min(...frames.map((frame) => frame.x));
  const top = Math.min(...frames.map((frame) => frame.y));
  const right = Math.max(...frames.map((frame) => frame.x + frame.width));
  const bottom = Math.max(...frames.map((frame) => frame.y + frame.height));
  const master = {
    id: createId("group"),
    type: "group",
    name,
    x: left,
    y: top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    groupVersion: 1,
    blendMode: "source-over",
    isolation: "isolated",
    children: [],
  };
  const groupInverse = invertTransform(createLayerTransform(master));
  master.children = members.map((layer) =>
    layerFromTransform(
      layer,
      multiplyTransforms(groupInverse, createLayerTransform(layer)),
    ),
  );
  const insertIndex = Math.min(...indexes);
  const remainder = first.siblings.filter((layer) => !selected.has(layer.id));
  remainder.splice(insertIndex, 0, master);
  return {
    scene: replaceChildren(scene, first.parent?.id ?? null, remainder),
    group: master,
  };
}

/** Ungroup while composing the group transform into each child. */
export function ungroupLayer(scene, groupId) {
  const context = resolveLayerNode(scene, groupId);
  if (!context || context.layer.type !== "group")
    throw new Error("Select a group to ungroup.");
  const group = context.layer;
  const groupLocal = createLayerTransform(group);
  const children = (group.children ?? []).map((child) =>
    layerFromTransform(
      child,
      multiplyTransforms(groupLocal, createLayerTransform(child)),
    ),
  );
  const siblings = [
    ...context.siblings.slice(0, context.index),
    ...children,
    ...context.siblings.slice(context.index + 1),
  ];
  return {
    scene: replaceChildren(scene, context.parent?.id ?? null, siblings),
    children,
  };
}

/** Move a layer into another group or to the scene root, preserving its world transform. */
export function reparentLayer(
  scene,
  layerId,
  targetParentId = null,
  targetIndex = Number.POSITIVE_INFINITY,
) {
  const source = resolveLayerNode(scene, layerId);
  if (!source) throw new Error("Layer not found: " + layerId);
  if (!source.editable)
    throw new Error("Hidden or locked ancestry prevents reparenting.");
  let targetParent = null;
  let targetParentTransform = IDENTITY;
  if (targetParentId) {
    targetParent = resolveLayerNode(scene, targetParentId);
    if (!targetParent || targetParent.layer.type !== "group")
      throw new Error("The reparent target must be an existing group.");
    if (
      targetParentId === layerId ||
      targetParent.ancestors.some((item) => item.id === layerId)
    )
      throw new Error(
        "A group cannot be reparented into itself or its descendants.",
      );
    if (!targetParent.editable)
      throw new Error("A hidden or locked target group cannot receive layers.");
    targetParentTransform = targetParent.documentTransform;
  }
  const documentTransform = source.documentTransform;
  const localTransform = multiplyTransforms(
    invertTransform(targetParentTransform),
    documentTransform,
  );
  const moved = layerFromTransform(source.layer, localTransform);
  const removed = removeLayerNode(scene, layerId);
  let destination;
  if (targetParentId) {
    const target = resolveLayerNode(removed, targetParentId);
    destination = target.layer.children ?? [];
    const children = insertAt(destination, moved, targetIndex);
    return updateLayerNode(removed, targetParentId, { children });
  }
  return {
    ...removed,
    layers: insertAt(removed.layers, moved, targetIndex),
  };
}

/** Reorder a layer relative to another sibling, or move it beside another parent. */
export function moveLayerRelative(
  scene,
  layerId,
  targetId,
  position = "before",
) {
  if (layerId === targetId) return scene;
  const source = resolveLayerNode(scene, layerId);
  const target = resolveLayerNode(scene, targetId);
  if (!source || !target)
    throw new Error("Both source and target layers must exist.");
  if (!source.editable || !target.editable)
    throw new Error("Hidden or locked ancestry prevents layer reordering.");
  const sameSiblings = source.siblings === target.siblings;
  let index = target.index + (position === "after" ? 1 : 0);
  if (sameSiblings && source.index < index) index -= 1;
  return reparentLayer(scene, layerId, target.parent?.id ?? null, index);
}
