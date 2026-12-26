# Test Hub Countdown source

Ported from `eli_lab-test-hub/index.html` Countdown frame renderer and
`render/countdown_presets.json` (source preset registry schema v1).

The eight presets, seven palettes, three document ratios, digital/timecode,
split-flap and analogue clock displays, CRT finish, JIHANKI sequence and
fireworks finale are retained as data-driven Canvas 2D rendering.

HENKEI stores an absolute UTC target epoch and an explicit IANA timezone.
The render timeline is a separate deterministic sequence of intro, countdown,
zero hold and outro. The original local datetime controls are therefore not
copied; they are represented by editable ISO-8601 UTC plus timezone fields.
The renderer never reads Date.now(), local machine timezone, wall-clock time,
DOM state, RAF or recorder state.

The Countdown source's WebM/MediaRecorder controller, CLI command builder,
localStorage saved-range tray and preview controls are excluded. OUTPUT still
uses the canonical project-frame renderer. Dynamic grain is seeded from the
explicit frame time by the Canvas adapter.

The source repository has no root LICENSE file. This record documents
provenance and does not assert a third-party permissive license.
