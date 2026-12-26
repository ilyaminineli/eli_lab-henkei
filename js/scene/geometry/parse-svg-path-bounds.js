const NUMBER = /[-+]?(?:(?:\d+\.?\d*)|(?:\.\d+))(?:[eE][-+]?\d+)?/y;
const COUNTS = Object.freeze({
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  Z: 0,
});
function tokenize(data) {
  const tokens = [];
  let index = 0;
  while (index < data.length) {
    if (/[\s,]/.test(data[index])) {
      index++;
      continue;
    }
    if (/[a-z]/i.test(data[index])) {
      tokens.push({ command: data[index++] });
      continue;
    }
    NUMBER.lastIndex = index;
    const match = NUMBER.exec(data);
    if (!match) return null;
    tokens.push({ number: Number(match[0]) });
    index = NUMBER.lastIndex;
  }
  return tokens;
}
const reflected = (control, point) => ({
  x: point.x * 2 - control.x,
  y: point.y * 2 - control.y,
});

export function parseSvgPathBounds(data) {
  if (typeof data !== "string" || !data.trim()) return null;
  const tokens = tokenize(data);
  if (!tokens) return null;
  let index = 0,
    command = null,
    current = { x: 0, y: 0 },
    start = null,
    previousControl = null,
    previousKind = null;
  const points = [];
  const add = (point) => {
    if (Number.isFinite(point.x) && Number.isFinite(point.y))
      points.push({ ...point });
  };
  const take = (count) => {
    if (index + count > tokens.length) return null;
    const values = tokens.slice(index, index + count);
    if (values.some((token) => !("number" in token))) return null;
    index += count;
    return values.map((token) => token.number);
  };
  while (index < tokens.length) {
    if (tokens[index].command) {
      command = tokens[index++].command;
      if (!Object.hasOwn(COUNTS, command.toUpperCase())) return null;
      if (command.toUpperCase() === "Z") {
        if (start) {
          current = { ...start };
          add(current);
        }
        previousControl = null;
        previousKind = "Z";
        command = null;
        continue;
      }
    } else if (!command) return null;

    const upper = command.toUpperCase(),
      relative = command !== upper;
    const count = COUNTS[upper];
    if (index >= tokens.length || tokens[index].command) return null;
    const values = take(count);
    if (!values) return null;
    const point = (x, y) => ({
      x: relative ? current.x + x : x,
      y: relative ? current.y + y : y,
    });

    if (upper === "M" || upper === "L") {
      current = point(values[0], values[1]);
      add(current);
      if (upper === "M") {
        start = { ...current };
        command = relative ? "l" : "L";
      }
      previousControl = null;
      previousKind = upper;
    } else if (upper === "H") {
      current = {
        x: relative ? current.x + values[0] : values[0],
        y: current.y,
      };
      add(current);
      previousControl = null;
      previousKind = upper;
    } else if (upper === "V") {
      current = {
        x: current.x,
        y: relative ? current.y + values[0] : values[0],
      };
      add(current);
      previousControl = null;
      previousKind = upper;
    } else if (upper === "C") {
      const c1 = point(values[0], values[1]),
        c2 = point(values[2], values[3]),
        end = point(values[4], values[5]);
      add(c1);
      add(c2);
      add(end);
      current = end;
      previousControl = c2;
      previousKind = "C";
    } else if (upper === "S") {
      const c1 =
        previousKind === "C" || previousKind === "S"
          ? reflected(previousControl, current)
          : { ...current };
      const c2 = point(values[0], values[1]),
        end = point(values[2], values[3]);
      add(c1);
      add(c2);
      add(end);
      current = end;
      previousControl = c2;
      previousKind = "S";
    } else if (upper === "Q") {
      const control = point(values[0], values[1]),
        end = point(values[2], values[3]);
      add(control);
      add(end);
      current = end;
      previousControl = control;
      previousKind = "Q";
    } else if (upper === "T") {
      const control =
        previousKind === "Q" || previousKind === "T"
          ? reflected(previousControl, current)
          : { ...current };
      const end = point(values[0], values[1]);
      add(control);
      add(end);
      current = end;
      previousControl = control;
      previousKind = "T";
    }
  }
  if (!points.length) return null;
  const xs = points.map((point) => point.x),
    ys = points.map((point) => point.y);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  return Object.freeze({
    x: left,
    y: top,
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
    basis: "control-point-hull",
    conservative: true,
  });
}
