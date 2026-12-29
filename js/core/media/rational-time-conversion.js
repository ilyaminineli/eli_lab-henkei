/**
 * Exact rational conversion between Video Editor's tick clock and HENKEI's
 * frame/source domains. All intermediate arithmetic is BigInt; no seconds
 * float or implicit rounding is used.
 */
export const VIDEO_EDITOR_TICKS_PER_SECOND = 141120000;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = BigInt(Number.MIN_SAFE_INTEGER);

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a || 1n;
}
function toSafeRational(numerator, denominator, label = "Rational value") {
  if (denominator === 0n)
    throw new RangeError(label + " has a zero denominator.");
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = gcd(numerator, denominator);
  numerator /= divisor;
  denominator /= divisor;
  if (numerator < MIN_SAFE || numerator > MAX_SAFE || denominator > MAX_SAFE)
    throw new RangeError(label + " exceeds safe integer rational bounds.");
  return { numerator: Number(numerator), denominator: Number(denominator) };
}
function safeInteger(value, label) {
  if (!Number.isSafeInteger(value))
    throw new TypeError(label + " must be a safe integer.");
  return BigInt(value);
}
function nonNegativeInteger(value, label) {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new RangeError(label + " must be a non-negative safe integer.");
  return BigInt(value);
}
function positiveRational(value, label) {
  if (
    !value ||
    !Number.isSafeInteger(value.numerator) ||
    !Number.isSafeInteger(value.denominator) ||
    value.numerator <= 0 ||
    value.denominator <= 0
  )
    throw new TypeError(label + " must be a positive rational number.");
  return normalizeRational(value, label);
}
export function normalizeRational(value, label = "Rational value") {
  if (
    !value ||
    !Number.isSafeInteger(value.numerator) ||
    !Number.isSafeInteger(value.denominator) ||
    value.denominator <= 0
  )
    throw new TypeError(
      label + " must contain safe integer numerator and positive denominator.",
    );
  return toSafeRational(
    BigInt(value.numerator),
    BigInt(value.denominator),
    label,
  );
}

/** Convert a finite JS decimal value by its canonical decimal spelling. */
export function rationalFromDecimal(value, label = "Decimal value") {
  if (typeof value !== "number" || !Number.isFinite(value))
    throw new TypeError(label + " must be a finite number.");
  const text = String(value).toLowerCase();
  const match = /^([+-]?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/.exec(text);
  if (!match)
    throw new TypeError(
      label + " cannot be represented as a decimal rational.",
    );
  const sign = match[1] === "-" ? -1n : 1n;
  const fraction = match[3] ?? "";
  const exponent = Number(match[4] ?? 0);
  if (!Number.isSafeInteger(exponent))
    throw new RangeError(label + " exponent is out of range.");
  let numerator = sign * BigInt(match[2] + fraction);
  let scale = fraction.length - exponent;
  let denominator = 1n;
  if (scale > 0) denominator = 10n ** BigInt(scale);
  else if (scale < 0) numerator *= 10n ** BigInt(-scale);
  return toSafeRational(numerator, denominator, label);
}

export function multiplyRationals(left, right) {
  const a = normalizeRational(left, "Left rational");
  const b = normalizeRational(right, "Right rational");
  return toSafeRational(
    BigInt(a.numerator) * BigInt(b.numerator),
    BigInt(a.denominator) * BigInt(b.denominator),
    "Rational product",
  );
}
export function divideRationals(left, right) {
  const a = normalizeRational(left, "Left rational");
  const b = normalizeRational(right, "Right rational");
  if (b.numerator === 0)
    throw new RangeError("Cannot divide by a zero rational.");
  return toSafeRational(
    BigInt(a.numerator) * BigInt(b.denominator),
    BigInt(a.denominator) * BigInt(b.numerator),
    "Rational quotient",
  );
}
export function addRationals(left, right) {
  const a = normalizeRational(left, "Left rational");
  const b = normalizeRational(right, "Right rational");
  return toSafeRational(
    BigInt(a.numerator) * BigInt(b.denominator) +
      BigInt(b.numerator) * BigInt(a.denominator),
    BigInt(a.denominator) * BigInt(b.denominator),
    "Rational sum",
  );
}
export function subtractRationals(left, right) {
  const a = normalizeRational(left, "Left rational");
  const b = normalizeRational(right, "Right rational");
  return toSafeRational(
    BigInt(a.numerator) * BigInt(b.denominator) -
      BigInt(b.numerator) * BigInt(a.denominator),
    BigInt(a.denominator) * BigInt(b.denominator),
    "Rational difference",
  );
}
function exactInteger(value, label) {
  if (value.denominator !== 1)
    throw new RangeError(
      label +
        " does not land on an exact integer boundary; rounding is not permitted.",
    );
  return value.numerator;
}
function resolveTicksPerSecond(value) {
  const ticks = value ?? VIDEO_EDITOR_TICKS_PER_SECOND;
  if (!Number.isSafeInteger(ticks) || ticks <= 0)
    throw new TypeError("Ticks per second must be a positive safe integer.");
  return BigInt(ticks);
}

/** Exact tick duration of one frame; throws if a frame is fractional in the tick clock. */
export function frameDurationTicksExact(
  frameRate,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  const rate = positiveRational(frameRate, "Frame rate");
  const numerator =
    resolveTicksPerSecond(ticksPerSecond) * BigInt(rate.denominator);
  const denominator = BigInt(rate.numerator);
  if (numerator % denominator !== 0n)
    throw new RangeError(
      "This frame rate has no integral frame duration in the selected tick timebase.",
    );
  const ticks = numerator / denominator;
  if (ticks > MAX_SAFE)
    throw new RangeError("Frame duration exceeds safe integer tick bounds.");
  return Number(ticks);
}

/** Tick coordinate -> exact rational project-frame position. No rounding. */
export function ticksToProjectFramePosition(
  ticks,
  frameRate,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  const value = nonNegativeInteger(ticks, "Ticks");
  const rate = positiveRational(frameRate, "Frame rate");
  return toSafeRational(
    value * BigInt(rate.numerator),
    resolveTicksPerSecond(ticksPerSecond) * BigInt(rate.denominator),
    "Project-frame position",
  );
}

/** Tick coordinate -> integer HENKEI frame; rejects sub-frame positions. */
export function ticksToExactProjectFrame(
  ticks,
  frameRate,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  return exactInteger(
    ticksToProjectFramePosition(ticks, frameRate, ticksPerSecond),
    "Project-frame position",
  );
}

/** Integer HENKEI frame -> exact Video Editor tick coordinate. */
export function projectFrameToExactTicks(
  frame,
  frameRate,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  const frameValue = nonNegativeInteger(frame, "Project frame");
  const rate = positiveRational(frameRate, "Frame rate");
  const value = toSafeRational(
    frameValue *
      resolveTicksPerSecond(ticksPerSecond) *
      BigInt(rate.denominator),
    BigInt(rate.numerator),
    "Frame-to-tick position",
  );
  return exactInteger(value, "Frame-to-tick position");
}

/** Editor tick coordinate -> rational source frames, samples or seconds. */
export function ticksToSourcePosition(
  ticks,
  unitsPerSecond,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  const value = nonNegativeInteger(ticks, "Source ticks");
  const rate = positiveRational(unitsPerSecond, "Source units per second");
  return toSafeRational(
    value * BigInt(rate.numerator),
    resolveTicksPerSecond(ticksPerSecond) * BigInt(rate.denominator),
    "Source position",
  );
}

/** Rational source coordinate -> exact editor tick; rejects sub-tick positions. */
export function sourcePositionToExactTicks(
  position,
  unitsPerSecond,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  const sourcePosition = normalizeRational(position, "Source position");
  if (sourcePosition.numerator < 0)
    throw new RangeError("Source position must be non-negative.");
  const rate = positiveRational(unitsPerSecond, "Source units per second");
  const value = toSafeRational(
    BigInt(sourcePosition.numerator) *
      resolveTicksPerSecond(ticksPerSecond) *
      BigInt(rate.denominator),
    BigInt(sourcePosition.denominator) * BigInt(rate.numerator),
    "Source-position-to-tick mapping",
  );
  return exactInteger(value, "Source-position-to-tick mapping");
}

/** Tick coordinate -> exact rational seconds. */
export function ticksToSecondsRational(
  ticks,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  return toSafeRational(
    nonNegativeInteger(ticks, "Ticks"),
    resolveTicksPerSecond(ticksPerSecond),
    "Seconds position",
  );
}

/** Rational seconds -> exact tick; rejects values not representable by the tick clock. */
export function secondsToExactTicks(
  seconds,
  ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
) {
  const value = normalizeRational(seconds, "Seconds");
  if (value.numerator < 0)
    throw new RangeError("Seconds must be non-negative.");
  return exactInteger(
    toSafeRational(
      BigInt(value.numerator) * resolveTicksPerSecond(ticksPerSecond),
      BigInt(value.denominator),
      "Seconds-to-tick mapping",
    ),
    "Seconds-to-tick mapping",
  );
}

/** Map automation/motion point times to rational HENKEI frame positions without altering source data. */
export function mapTickedPointsToFramePositions(
  points,
  {
    timeField = "time",
    frameRate,
    ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
  } = {},
) {
  if (!Array.isArray(points))
    throw new TypeError("Timed points must be an array.");
  const mapped = points.map((point) => {
    if (!point || typeof point !== "object" || Array.isArray(point))
      throw new TypeError("Timed point must be an object.");
    if (typeof point.id !== "string" || !point.id)
      throw new TypeError("Timed points require stable IDs.");
    return {
      ...point,
      framePosition: ticksToProjectFramePosition(
        point[timeField],
        frameRate,
        ticksPerSecond,
      ),
    };
  });
  return {
    points: mapped,
    frameAligned: mapped.every(
      (point) => point.framePosition.denominator === 1,
    ),
  };
}

/**
 * Convert Video Editor piecewise remap coordinates. The output intentionally
 * remains point-based: HENKEI's current media-clip model cannot represent
 * arbitrary piecewise hold/linear source remapping.
 */
export function mapTimeRemapPointsToHENKEI(
  points,
  {
    projectFrameRate,
    sourceUnitsPerSecond,
    localTimeField = "localTicks",
    sourceTimeField = "sourceTicks",
    ticksPerSecond = VIDEO_EDITOR_TICKS_PER_SECOND,
  } = {},
) {
  if (!Array.isArray(points) || points.length < 2)
    throw new TypeError("Time remapping requires at least two points.");
  const mapped = points.map((point) => {
    if (!point || typeof point !== "object" || Array.isArray(point))
      throw new TypeError("Time-remap point must be an object.");
    if (typeof point.id !== "string" || !point.id)
      throw new TypeError("Time-remap points require stable IDs.");
    return {
      ...point,
      localFramePosition: ticksToProjectFramePosition(
        point[localTimeField],
        projectFrameRate,
        ticksPerSecond,
      ),
      sourcePosition: ticksToSourcePosition(
        point[sourceTimeField],
        sourceUnitsPerSecond,
        ticksPerSecond,
      ),
    };
  });
  return {
    points: mapped,
    localFrameAligned: mapped.every(
      (point) => point.localFramePosition.denominator === 1,
    ),
    requiresExtension: true,
    reason:
      "HENKEI media clips do not currently model piecewise source-time remapping.",
  };
}

/** Use an explicit rational setting when present; otherwise preserve the legacy decimal FPS exactly as written. */
export function resolveHENKEIProjectFrameRate(settings) {
  if (!settings || typeof settings !== "object")
    throw new TypeError(
      "Project settings are required to resolve the frame rate.",
    );
  return settings.frameRate != null
    ? positiveRational(settings.frameRate, "Project frame rate")
    : positiveRational(
        rationalFromDecimal(settings.fps, "Legacy project FPS"),
        "Legacy project FPS",
      );
}
