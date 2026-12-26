function integer(value, label) {
  if (!Number.isSafeInteger(value))
    throw new TypeError(label + " must be a safe integer.");
  return value;
}
function gcdBigInt(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}
function rationalFromBigInt(numerator, denominator) {
  if (denominator === 0n) throw new RangeError("Denominator cannot be zero.");
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = gcdBigInt(numerator, denominator);
  numerator /= divisor;
  denominator /= divisor;
  const safe = BigInt(Number.MAX_SAFE_INTEGER);
  if (numerator > safe || numerator < -safe || denominator > safe)
    throw new RangeError("Reduced rational exceeds the safe integer range.");
  return Object.freeze({
    numerator: Number(numerator),
    denominator: Number(denominator),
  });
}
function asBigInt(value, label) {
  integer(value, label);
  return BigInt(value);
}
export function createRational(numerator, denominator = 1) {
  return rationalFromBigInt(
    asBigInt(numerator, "Numerator"),
    asBigInt(denominator, "Denominator"),
  );
}
export function addRational(a, b) {
  const an = asBigInt(a.numerator, "Numerator"),
    ad = asBigInt(a.denominator, "Denominator");
  const bn = asBigInt(b.numerator, "Numerator"),
    bd = asBigInt(b.denominator, "Denominator");
  return rationalFromBigInt(an * bd + bn * ad, ad * bd);
}
export function subtractRational(a, b) {
  return addRational(a, createRational(-b.numerator, b.denominator));
}
export function multiplyRational(a, b) {
  return rationalFromBigInt(
    asBigInt(a.numerator, "Numerator") * asBigInt(b.numerator, "Numerator"),
    asBigInt(a.denominator, "Denominator") *
      asBigInt(b.denominator, "Denominator"),
  );
}
export function divideRational(a, b) {
  const bn = asBigInt(b.numerator, "Numerator");
  if (bn === 0n) throw new RangeError("Cannot divide by zero.");
  return rationalFromBigInt(
    asBigInt(a.numerator, "Numerator") * asBigInt(b.denominator, "Denominator"),
    asBigInt(a.denominator, "Denominator") * bn,
  );
}
export function compareRational(a, b) {
  const leftValue = createRational(a.numerator, a.denominator);
  const rightValue = createRational(b.numerator, b.denominator);
  const left =
    asBigInt(leftValue.numerator, "Numerator") *
    asBigInt(rightValue.denominator, "Denominator");
  const right =
    asBigInt(rightValue.numerator, "Numerator") *
    asBigInt(leftValue.denominator, "Denominator");
  return left < right ? -1 : left > right ? 1 : 0;
}
export function rationalToNumber(value) {
  const normalized = createRational(value.numerator, value.denominator);
  return normalized.numerator / normalized.denominator;
}
export function createFrameRate(numerator, denominator = 1) {
  const rate = createRational(numerator, denominator);
  if (rate.numerator <= 0) throw new RangeError("Frame rate must be positive.");
  return rate;
}
export function frameToTime(frame, frameRate) {
  const frameValue = asBigInt(frame, "Frame index");
  if (frameValue < 0n) throw new RangeError("Frame index cannot be negative.");
  return rationalFromBigInt(
    frameValue * asBigInt(frameRate.denominator, "Frame-rate denominator"),
    asBigInt(frameRate.numerator, "Frame-rate numerator"),
  );
}
export function timeToFrame(time, frameRate, { rounding = "nearest" } = {}) {
  if (!["nearest", "floor", "ceil"].includes(rounding))
    throw new TypeError("Unsupported frame rounding mode.");
  const numerator =
    asBigInt(time.numerator, "Time numerator") *
    asBigInt(frameRate.numerator, "Frame-rate numerator");
  const denominator =
    asBigInt(time.denominator, "Time denominator") *
    asBigInt(frameRate.denominator, "Frame-rate denominator");
  if (denominator <= 0n)
    throw new RangeError("Time and frame-rate denominators must be positive.");
  let floor = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder < 0n) floor -= 1n;
  const positiveRemainder = numerator - floor * denominator;
  let frame = floor;
  if (rounding === "ceil" && positiveRemainder > 0n) frame += 1n;
  if (rounding === "nearest" && positiveRemainder * 2n >= denominator)
    frame += 1n;
  const safe = BigInt(Number.MAX_SAFE_INTEGER);
  if (frame > safe || frame < -safe)
    throw new RangeError("Frame conversion exceeds safe integer range.");
  return Number(frame);
}
export function formatRationalTime(value, precision = 6) {
  if (!Number.isInteger(precision) || precision < 0 || precision > 12)
    throw new RangeError("Precision must be between 0 and 12.");
  return rationalToNumber(value)
    .toFixed(precision)
    .replace(/\.?0+$/, "");
}
