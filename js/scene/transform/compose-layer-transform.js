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
