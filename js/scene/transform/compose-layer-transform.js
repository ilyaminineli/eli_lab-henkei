/**
 * Compose a layer's local frame transform into document space.
 * A layer's own content uses coordinates local to its frame; nested group
 * children use coordinates local to their parent group.
 *
 * Matrices use SVG's [a,b,c,d,e,f] convention:
 * x' = a*x + c*y + e; y' = b*x + d*y + f.
 */
export function multiplyTransforms(parent, local) {
  if (
    !Array.isArray(parent) ||
    !Array.isArray(local) ||
    parent.length !== 6 ||
    local.length !== 6 ||
    ![...parent, ...local].every(Number.isFinite)
  ) {
    throw new TypeError("Transform matrices must contain six finite values.");
  }
  const [a, b, c, d, e, f] = parent;
  const [g, h, i, j, k, l] = local;
  return [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f,
  ];
}

export function createLayerTransform(layer) {
  if (
    !layer ||
    ![layer.x, layer.y, layer.width, layer.height].every(Number.isFinite) ||
    layer.width < 0 ||
    layer.height < 0 ||
    !Number.isFinite(Number(layer.rotation ?? 0))
  ) {
    throw new TypeError("Layer transform requires finite frame geometry.");
  }
  const angle = (Number(layer.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const cx = layer.width / 2;
  const cy = layer.height / 2;
  // T(x,y) · T(center) · R · T(-center)
  return [
    cos,
    sin,
    -sin,
    cos,
    layer.x + cx - cos * cx + sin * cy,
    layer.y + cy - sin * cx - cos * cy,
  ];
}

export function transformPoint(matrix, point) {
  if (
    !Array.isArray(matrix) ||
    matrix.length !== 6 ||
    !matrix.every(Number.isFinite) ||
    ![point?.x, point?.y].every(Number.isFinite)
  ) {
    throw new TypeError("Point transform inputs must be finite.");
  }
  const [a, b, c, d, e, f] = matrix;
  return {
    x: a * point.x + c * point.y + e,
    y: b * point.x + d * point.y + f,
  };
}

export function resolveLayerTransform(layer, parentTransform = [1, 0, 0, 1, 0, 0]) {
  return multiplyTransforms(parentTransform, createLayerTransform(layer));
}


export function invertTransform(matrix) {
  if (
    !Array.isArray(matrix) ||
    matrix.length !== 6 ||
    !matrix.every(Number.isFinite)
  ) {
    throw new TypeError("Transform matrix must contain six finite values.");
  }
  const [a, b, c, d, e, f] = matrix;
  const determinant = a * d - b * c;
  if (!Number.isFinite(determinant) || Math.abs(determinant) < 1e-12)
    throw new RangeError("Transform matrix is not invertible.");
  const inverse = 1 / determinant;
  const ia = d * inverse;
  const ib = -b * inverse;
  const ic = -c * inverse;
  const id = a * inverse;
  return [
    ia,
    ib,
    ic,
    id,
    -(ia * e + ic * f),
    -(ib * e + id * f),
  ];
}

export function transformVector(matrix, vector) {
  if (
    !Array.isArray(matrix) ||
    matrix.length !== 6 ||
    !matrix.every(Number.isFinite) ||
    ![vector?.x, vector?.y].every(Number.isFinite)
  ) {
    throw new TypeError("Vector transform inputs must be finite.");
  }
  const [a, b, c, d] = matrix;
  return {
    x: a * vector.x + c * vector.y,
    y: b * vector.x + d * vector.y,
  };
}

export function transformBounds(matrix, bounds) {
  if (
    !bounds ||
    ![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) ||
    bounds.width < 0 ||
    bounds.height < 0
  ) {
    throw new TypeError("Bounds require finite position and non-negative size.");
  }
  const corners = [
    { x: bounds.x, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y },
    { x: bounds.x + bounds.width, y: bounds.y + bounds.height },
    { x: bounds.x, y: bounds.y + bounds.height },
  ].map((point) => transformPoint(matrix, point));
  const xs = corners.map((point) => point.x);
  const ys = corners.map((point) => point.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const right = Math.max(...xs);
  const bottom = Math.max(...ys);
  return {
    x: Math.abs(left - Math.round(left)) < 1e-9 ? Math.round(left) : left,
    y: Math.abs(top - Math.round(top)) < 1e-9 ? Math.round(top) : top,
    width: Math.abs(right - left - Math.round(right - left)) < 1e-9
      ? Math.round(right - left)
      : right - left,
    height: Math.abs(bottom - top - Math.round(bottom - top)) < 1e-9
      ? Math.round(bottom - top)
      : bottom - top,
  };
}


/**
 * Resolve a nested scene layer and the transform of its parent coordinate
 * space. Root layers receive the identity matrix. The returned parent matrix
 * maps the selected layer's x/y coordinate space into document space.
 */
export function resolveLayerContext(scene, layerId) {
  if (!scene || !Array.isArray(scene.layers))
    throw new TypeError("A scene with an ordered layer array is required.");
  if (typeof layerId !== "string" || !layerId)
    throw new TypeError("A non-empty layer ID is required.");

  const visit = (layers, parentTransform, ancestors) => {
    for (const layer of layers) {
      if (!layer || typeof layer !== "object") continue;
      if (layer.id === layerId) {
        return {
          layer,
          parentTransform: [...parentTransform],
          ancestors: [...ancestors],
        };
      }
      if (layer.type === "group" && Array.isArray(layer.children)) {
        const childParentTransform = resolveLayerTransform(
          layer,
          parentTransform,
        );
        const found = visit(
          layer.children,
          childParentTransform,
          [...ancestors, layer],
        );
        if (found) return found;
      }
    }
    return null;
  };

  return visit(scene.layers, [1, 0, 0, 1, 0, 0], []);
}
