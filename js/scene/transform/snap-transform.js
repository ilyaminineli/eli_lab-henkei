const roundTo = (value, step) =>
  step > 0 ? Math.round(value / step) * step : value;
export function snapTransform(transform, context = {}) {
  const threshold = Math.max(0, Number(context.threshold ?? 8)),
    grid = Math.max(0, Number(context.grid ?? 0)),
    width = Number(context.documentWidth ?? 0),
    height = Number(context.documentHeight ?? 0),
    xs = [],
    ys = [];
  if (context.canvas !== false && width > 0) xs.push(0, width / 2, width);
  if (context.canvas !== false && height > 0) ys.push(0, height / 2, height);
  for (const item of context.objects ?? []) {
    xs.push(item.x, item.x + item.width / 2, item.x + item.width);
    ys.push(item.y, item.y + item.height / 2, item.y + item.height);
  }
  const result = { ...transform },
    guides = [];
  const nearest = (points, targets) => {
    let best = null;
    for (const point of points)
      for (const target of targets) {
        const distance = target - point;
        if (
          Math.abs(distance) <= threshold &&
          (!best || Math.abs(distance) < Math.abs(best.distance))
        )
          best = { distance, target };
      }
    return best;
  };
  const x = nearest(
      [result.x, result.x + result.width / 2, result.x + result.width],
      xs,
    ),
    y = nearest(
      [result.y, result.y + result.height / 2, result.y + result.height],
      ys,
    );
  if (x) {
    result.x += x.distance;
    guides.push({ axis: "x", position: x.target });
  } else if (grid) result.x = roundTo(result.x, grid);
  if (y) {
    result.y += y.distance;
    guides.push({ axis: "y", position: y.target });
  } else if (grid) result.y = roundTo(result.y, grid);
  return { transform: result, guides };
}
