function rational(value, label, allowZero = false) {
  if (
    !value ||
    !Number.isSafeInteger(value.numerator) ||
    !Number.isSafeInteger(value.denominator) ||
    value.denominator <= 0 ||
    (allowZero ? value.numerator < 0 : value.numerator <= 0)
  )
    throw new TypeError(label + " must be a valid rational number.");
  return value;
}
function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}
/** Exact rational mapping; sourceIn is measured in source frames. */
export function mapProjectFrameToSourceFrame({
  projectFrame,
  projectFrameRate,
  sourceFrameRate,
  sourceIn = { numerator: 0, denominator: 1 },
  playbackRate = { numerator: 1, denominator: 1 },
}) {
  if (!Number.isSafeInteger(projectFrame) || projectFrame < 0)
    throw new RangeError("Project frame must be a non-negative safe integer.");
  const pr = rational(projectFrameRate, "Project frame rate");
  const sr = rational(sourceFrameRate, "Source frame rate");
  const si = rational(sourceIn, "Source in-point", true);
  const speed = rational(playbackRate, "Playback rate");
  const denominator =
    BigInt(si.denominator) *
    BigInt(pr.numerator) *
    BigInt(speed.denominator) *
    BigInt(sr.denominator);
  const numerator =
    BigInt(si.numerator) *
      BigInt(pr.numerator) *
      BigInt(speed.denominator) *
      BigInt(sr.denominator) +
    BigInt(projectFrame) *
      BigInt(pr.denominator) *
      BigInt(speed.numerator) *
      BigInt(sr.numerator) *
      BigInt(si.denominator);
  const divisor = gcd(numerator, denominator);
  const n = numerator / divisor,
    d = denominator / divisor;
  if (
    n > BigInt(Number.MAX_SAFE_INTEGER) ||
    d > BigInt(Number.MAX_SAFE_INTEGER)
  )
    throw new RangeError("Mapped source frame exceeds safe rational bounds.");
  return Object.freeze({ numerator: Number(n), denominator: Number(d) });
}
