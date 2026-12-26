function integer(value, label) {
  if (!Number.isSafeInteger(value)) throw new TypeError(label + " must be a safe integer.");
  return value;
}
function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}
export function createRational(numerator, denominator = 1) {
  integer(numerator, "Numerator"); integer(denominator, "Denominator");
  if (denominator === 0) throw new RangeError("Denominator cannot be zero.");
  const sign = denominator < 0 ? -1 : 1;
  const divisor = gcd(numerator, denominator);
  return Object.freeze({ numerator: numerator / divisor * sign, denominator: Math.abs(denominator) / divisor });
}
export function addRational(a, b) {
  return createRational(integer(a.numerator, "Numerator") * integer(b.denominator, "Denominator") +
    integer(b.numerator, "Numerator") * integer(a.denominator, "Denominator"),
    a.denominator * b.denominator);
}
export function subtractRational(a, b) {
  return addRational(a, createRational(-b.numerator, b.denominator));
}
export function multiplyRational(a, b) {
  return createRational(a.numerator * b.numerator, a.denominator * b.denominator);
}
export function divideRational(a, b) {
  if (b.numerator === 0) throw new RangeError("Cannot divide by zero.");
  return createRational(a.numerator * b.denominator, a.denominator * b.numerator);
}
export function compareRational(a, b) {
  const delta = a.numerator * b.denominator - b.numerator * a.denominator;
  return Math.sign(delta);
}
export function rationalToNumber(value) { return value.numerator / value.denominator; }
export function createFrameRate(numerator, denominator = 1) {
  const rate = createRational(numerator, denominator);
  if (rate.numerator <= 0) throw new RangeError("Frame rate must be positive.");
  return rate;
}
export function frameToTime(frame, frameRate) {
  integer(frame, "Frame index");
  if (frame < 0) throw new RangeError("Frame index cannot be negative.");
  return createRational(frame * frameRate.denominator, frameRate.numerator);
}
export function timeToFrame(time, frameRate, { rounding = "nearest" } = {}) {
  if (!["nearest", "floor", "ceil"].includes(rounding)) throw new TypeError("Unsupported frame rounding mode.");
  const value = time.numerator * frameRate.numerator / (time.denominator * frameRate.denominator);
  const frame = rounding === "floor" ? Math.floor(value) : rounding === "ceil" ? Math.ceil(value) : Math.round(value);
  if (!Number.isSafeInteger(frame)) throw new RangeError("Frame conversion exceeds safe integer range.");
  return frame;
}
export function formatRationalTime(value, precision = 6) {
  if (!Number.isInteger(precision) || precision < 0 || precision > 12) throw new RangeError("Precision must be between 0 and 12.");
  return rationalToNumber(value).toFixed(precision).replace(/\.?0+$/, "");
}
