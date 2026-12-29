# I1.3 — Rational time conversion contract v1

**Status:** complete; HENKEI and Video Editor CI verified.  
**Owner:** HENKEI.  
**Source clock:** Video Editor `141,120,000` integer ticks per second.  
**Schema:** [rational-time-conversion.v1.schema.json](../schemas/rational-time-conversion.v1.schema.json).  
**Fixture:** [rational-time-conversion-v1.json](../interchange/fixtures/rational-time-conversion-v1.json).

## Canonical domains

The source clock is a signed implementation detail, but interchange coordinates are non-negative safe integer ticks. A project frame rate is always the rational pair `{ numerator, denominator }`; it is not a rounded decimal FPS value. A source timebase is likewise a rational `unitsPerSecond` pair and explicitly declares whether the units are video/image-sequence frames, audio samples or seconds.

For a tick coordinate `t`, source tick frequency `T`, and target project frame rate `N/D`:

- Project-frame position: `t × N / (T × D)`.
- Source position: `t × Uₙ / (T × U_d)`, where `Uₙ/U_d` is the source units-per-second rate.
- Exact frame boundary: a project-frame position whose reduced denominator is exactly `1`.
- Exact frame duration in source ticks: `T × D / N`, only when the division has zero remainder.

All products, divisions, reduction and boundary checks use `BigInt`. Results are reduced rational pairs and are emitted only when their numerator and denominator fit safe integer bounds.

## Rounding and representability

There is no implicit rounding mode in this contract.

- A tick may map to a rational position between HENKEI frames. Keep that coordinate as rational interchange/extension data. Do not round it to a keyframe or clip start.
- A tick may map to a fractional source frame or sample. Preserve that exact rational source position; it is not inherently an error.
- An integer HENKEI frame maps back to a Video Editor tick only when the resulting tick coordinate is integral.
- A frame rate may be valid as a rational rate but lack an integral tick duration in the Video Editor clock. For example 29/1 fps has a rational frame duration of `141,120,000/29` ticks. It is not frame-boundary representable in this tick clock and exact frame-boundary conversion must reject it. Some individual frames can still coincide with tick boundaries (frame 29 is exactly one second); that does not make every frame representable.
- Overflow, invalid timebases, negative positions and non-integral exact-boundary requests fail closed. No fallback to floating-point seconds, epsilon comparisons or nearest-frame selection is permitted.

## HENKEI project frame rate

ELIHK v2 keeps `settings.fps` as its numeric compatibility projection. It now also accepts optional `settings.frameRate: { numerator, denominator }` as the exact authority. `createProject` normalizes this rational pair and sets the legacy numeric `fps` to the same ratio. Validation rejects a mismatch.

Older projects without `settings.frameRate` remain valid. Their numeric `fps` is interpreted by its canonical decimal spelling as an exact decimal rational: e.g. `29.97` becomes `2997/100`. The system does not infer that a decimal display value means `30000/1001`. Imports requiring that broadcast rate must explicitly set `frameRate: { numerator: 30000, denominator: 1001 }`.

Media clip creation, validation, editing, splitting, preview, video-frame access and audio position requests resolve the explicit rational setting when present. Legacy numeric rates are converted from their decimal spelling, not rounded to thousandths.

## Time-domain mapping

| Video Editor data        | Source coordinate                                          | HENKEI time coordinate                                            |
| ------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| Clip `startTicks`        | Absolute project ticks                                     | Project frame position                                            |
| Clip `durationTicks`     | Duration ticks                                             | Frame duration position; integer required for a native media clip |
| Automation point `time`  | Project ticks or clip-local ticks, as declared by the lane | Absolute project-frame position or local frame offset             |
| Motion-path point `time` | Project ticks or clip-local ticks, as declared by the path | Absolute project-frame position or local frame offset             |
| Time-remap `localTicks`  | Clip-local ticks                                           | Clip-local frame position                                         |
| Time-remap `sourceTicks` | Source-media ticks                                         | Rational source units, using the asset's own source cadence       |
| Source in/out ticks      | Source-media ticks                                         | Rational source units; preserve half-open out boundaries          |

A clip-local coordinate is converted from its local origin. Do not add the clip's project start a second time. A project-domain coordinate is converted from the project origin.

## Media and interpolation semantics

HENKEI source records provide `unitsPerSecond` through their video/image-sequence frame rate, audio sample rate, or seconds fallback. These units are not interchangeable. A source position remains rational even when it is not an integral frame/sample.

Video Editor piecewise time remapping remains a list of source-identified points. The mapping utility preserves each point ID, interpolation type, local frame position and source position. It marks the result as extension-required because HENKEI's current media-clip model supports an affine playback mapping and reverse direction, not arbitrary piecewise hold/linear remapping. Do not flatten those points into one playback-rate scalar or bake a new source.

Automation and motion points are mapped point-by-point, retaining their IDs, values, handles and interpolation metadata. The converted frame position may remain rational. This contract defines coordinate conversion; it does not claim that every Video Editor automation target or motion-path evaluator is already native in HENKEI.

## Implementation

- `js/core/media/rational-time-conversion.js` owns exact arithmetic and conversion helpers.
- `settings.frameRate` is the optional exact ELIHK v2 project frame-rate pair; `settings.fps` remains for compatibility.
- `tests/rational-time-conversion.test.js` exercises exact vectors, reverse remap points, 23.976/29.97 rates, source frames, 44.1/48 kHz samples, rational seconds, non-integral frame boundaries and the source-pinned fixture.
- The Video Editor source test additionally asserts the 30000/1001 frame tick duration and rejects 29 fps in its fixed tick clock.

## Verification

- **HENKEI:** [CI #52418519066](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52418519066) passed 471/471 tests, syntax checks, object-library browser smoke and both OUTPUT browser acceptance suites.
- **Video Editor:** [CI #52417824516](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52417824516) passed its standalone browser-script/model checks and viewer Chromium acceptance; the run includes the exact 30000/1001 frame-tick assertion and 29/1 rejection.

## I1.3 exit criteria

- [x] One exact, versioned rational conversion contract and source-pinned fixture.
- [x] Project ticks map to rational HENKEI frame positions; exact frame requests reject fractional boundaries.
- [x] HENKEI frames map back to ticks only when exact.
- [x] Source ticks map to rational video frames, audio samples and seconds.
- [x] Project-rate rational is persisted optionally in ELIHK v2 while legacy decimal FPS remains backward-compatible and explicit.
- [x] Automation and motion points retain their identities and map without mutating their source records.
- [x] Piecewise time-remap points retain their identities and are explicitly marked extension-required.
- [x] HENKEI CI passes the complete unit, syntax and browser acceptance pipeline.
- [x] Video Editor source CI verifies the fixed tick clock and rejects frame rates without integral per-frame ticks.

**Next atomic task after verification:** I1.4 — define adapter transaction boundaries: immutable preview, validation report, one atomic commit through HENKEI commands/history, cancellation, undo/redo and idempotent retry behavior.
