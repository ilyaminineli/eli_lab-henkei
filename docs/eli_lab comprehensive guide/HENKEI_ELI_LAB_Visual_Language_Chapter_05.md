# eli_lab Visual Language

## Production Bible --- Chapter 05: Motion, Narrative Timing and Subtitle Choreography

**Document status:** Motion-design and editing-system specification\
**Version:** 1.0 --- 26 December 2026\
**Depends on:** Chapter 01 --- Visual Grammar; Chapter 02 --- Native
Object Architecture; Chapter 03 --- Material Engine; Chapter 04 ---
Typography and Japanese Typesetting\
**Intended use:** Motion system, timeline architecture, narrative
editing and subtitle-led video production in the eli_lab video editor\
**Primary objective:** Define how eli_lab compositions move through
time, with particular emphasis on narrative progression, visual
restraint, image framing, page/scene changes and subtitle choreography.

------------------------------------------------------------------------

# 0. Scope correction and creative direction

This chapter deliberately does **not** specify audio-reactive visual
behaviour as a core feature.

The previous chapter plan included waveform-driven animation and audio
reactivity. That is not the right foundation for the work described
here. The eli_lab videos in this production context are primarily
video-led and narrative-driven. In particular, the user's reference to
**Eikyotan** points toward a narrative and subtitle-based approach: the
image, shot progression, text, pause and timing carry the experience.

The editor may still provide ordinary audio playback, soundtrack
placement, waveform display for editing convenience, audio scrubbing and
manual synchronization markers. Those are timeline and editing
facilities. They must not be confused with an automatic system that maps
loudness, frequency bands or beats to visual properties.

The motion system should therefore be designed around:

- narrative beats;
- shot duration;
- visual holds;
- subject framing;
- camera-like movement;
- changes in image scale and crop;
- text entrance, exit and persistence;
- subtitle timing and reading rhythm;
- scene and page transitions;
- pauses and deliberate absence of movement;
- visual continuity across cuts;
- controlled material instability where appropriate.

**The timeline follows the narrative. The visuals do not need to react
to the soundtrack.**

If a future project explicitly needs audio-reactive graphics, it should
be an optional, separate capability. It should not shape the
architecture or default behaviour of this chapter.

## 0.1 Core motion principle

> Motion should reveal, withhold, connect or change narrative
> information. It should not exist merely because an object can be
> animated.

A title may remain still for several seconds. A character may shift
slightly inside a fixed frame. A subtitle may arrive before the
corresponding image change, remain after it, or disappear into a long
visual pause. A printed page may cut directly to another page without a
decorative transition.

Stillness is a first-class motion state.

## 0.2 Narrative-led visual hierarchy

For this style, the viewer's attention should usually be ordered as
follows:

1. narrative image or subject;
2. subtitle or authored text;
3. meaningful change in framing or composition;
4. technical/archival graphic layer;
5. texture and incidental material movement.

This order can change for title cards, technical inserts or deliberate
visual interruptions. It should not be hard-coded, but it is a useful
default when authoring a shot.

## 0.3 Evidence and recommendations

This chapter uses the supplied frame references and the previously
established eli_lab visual grammar. It distinguishes: - **Observed:**
still images show different subject scales, framed compositions,
technical overlays, printed illustrations, Japanese text and
subtitle-bearing frames. - **Interpretation:** shot duration, framing
changes and text placement are treated as narrative devices rather than
automatic decorative motion. - **Recommendation:** the editor should
expose timeline and animation tools that preserve that approach.

Still frames cannot establish the exact original keyframe curves, frame
rate, cut timing or whether an individual movement was created by
keyframes, source animation or editing between alternate images. This
chapter specifies reproducible approaches, not unverifiable production
history.

------------------------------------------------------------------------

# 1. Motion language of eli_lab

## 1.1 Motion is selective

The editor should assume that a composition is static until the user
gives it a reason to move.

Possible motion targets: - the subject or source footage; - the crop
window; - the camera/view over the composition; - an `ArchiveFrame`; - a
`PrintedPage`; - an illustration; - annotation text; - subtitle
blocks; - calibration marks; - texture fields; - opacity or exposure; -
a mask or reveal boundary.

Each target should be animated independently. A change in subject scale
should not automatically scale the frame, text or calibration marks.

## 1.2 Primary motion categories

### A. Static hold

The composition remains unchanged. Texture may be static or may have its
own restrained temporal behaviour.

Use when: - the image needs time to be read; - a subtitle is
important; - a portrait or illustration should be observed; - the
composition relies on negative space; - a pause is narratively
meaningful.

### B. Subject reframing

The subject changes scale or position within a fixed graphic frame.

Use when: - drawing attention to a detail; - shifting from a distant
view to a close view; - creating a sense of observation; - changing
emotional proximity without changing the graphic system.

### C. Slow camera-like movement

A virtual camera or composition view moves gently across a still or
moving source.

Use when: - a printed page needs to be explored; - an illustration
contains meaningful detail; - the video needs motion without a new
cut; - a shot should feel like a deliberate approach or retreat.

### D. Graphic-layer movement

A border, annotation, marker or signal graphic moves independently from
the footage.

Use sparingly. The graphic layer should move only when it has a
narrative or compositional reason.

### E. Typography movement

Text appears, disappears, shifts, changes opacity or is revealed by
line/column/character grouping.

This is central to the subtitle-led and narrative approach.

### F. Page or scene change

A printed page, illustration, shot or composition is replaced.

The cut itself may be sufficient. A transition effect is not mandatory.

### G. Material instability

Grain, dust, scratches or exposure may change over time, according to
Chapter 03.

Material instability is not a substitute for subject or narrative
motion.

## 1.3 Stillness and duration

A long hold is not a failure to animate. It is a deliberate duration
decision.

The editor should make it easy to: - extend a shot without changing its
motion; - hold an image after a subtitle disappears; - keep text on
screen while the image changes; - pause between narrative beats; -
freeze an animated source; - hold the final frame of a shot.

Do not force clips to have entrance and exit animations.

## 1.4 Restrained movement

The style favours controlled movement over constant kinetic activity.
Suitable movement may be slow and small, but the editor should not lock
itself to one numeric range.

A suggested starting movement for a slow zoom might be approximately
100% to 106--110% over several seconds. This is an authoring reference,
not a measurement of the source video. The actual value depends on image
content, resolution, shot duration and narrative intent.

A two-percent change may be enough for one shot. A larger movement may
be justified for a deliberate reveal. The editor should support both
without automatic easing or movement being imposed.

------------------------------------------------------------------------

# 2. Narrative timing model

## 2.1 A shot is a narrative unit

The timeline should distinguish a **shot**, a **scene**, a **subtitle
event** and an **animation clip**.

- A **shot** is a time-bounded visual source or composition.
- A **scene** groups one or more shots into a narrative unit.
- A **subtitle event** contains text with a start and end time.
- An **animation clip** applies a time-based property change to an
    object or group.

These entities can overlap, but they have different responsibilities.

## 2.2 Narrative beat

A narrative beat is a meaningful change in information, emphasis or
emotional state.

Examples: - an image first appears; - a subject becomes visible; - a
subtitle introduces a thought; - a line of text is completed; - a
subject moves closer; - a page changes; - a visual pause begins; - an
annotation disappears; - a scene returns to an earlier composition.

A beat does not necessarily require a cut or an animation. A subtitle
appearing over a static image may be a complete beat.

## 2.3 Beat types

Suggested beat labels:

  Beat        Function
  ----------- ----------------------------------------------------
  Establish   Introduce a place, subject or visual condition
  Reveal      Show information not previously visible
  Hold        Allow the viewer to observe or read
  Emphasize   Direct attention to a detail or phrase
  Contrast    Place a new image or line against the previous one
  Interrupt   Break an established visual pattern
  Return      Revisit a prior image, page or composition
  Resolve     Close a narrative unit or visual question
  Pause       Deliberately withhold new information

Beat labels are editorial metadata. They should help organise a project
without changing render output by themselves.

## 2.4 Timing should be authored, not guessed by the system

The editor may provide timing guides, duration presets and subtitle
reading estimates, but the user decides final timing.

Do not automatically: - cut on musical beats; - synchronize every
movement to waveform peaks; - animate text at a fixed speed regardless
of its length; - shorten a shot because the subtitle has ended; - extend
a scene merely because a transition requires it.

## 2.5 Scene structure

A narrative sequence may be represented as:

``` text
Sequence
├── Scene 01 — Establishing image
│   ├── Shot 01A
│   ├── Subtitle event 01
│   └── Hold / pause
├── Scene 02 — Detail or response
│   ├── Shot 02A
│   ├── Subtitle event 02
│   └── Framing movement
└── Scene 03 — Resolution
    ├── Shot 03A
    ├── Subtitle event 03
    └── Final hold
```

The user should be free to place subtitle events across shot boundaries.
A sentence may continue over multiple shots, or a new line may appear
before the next visual cut.

------------------------------------------------------------------------

# 3. Timeline architecture

## 3.1 Timeline tracks

The editor should support clearly separated track types.

Recommended initial tracks:

1. **Video / Source:** source footage, still images and rendered
    compositions.
2. **Composition:** native page/frame groups and visual assemblies.
3. **Text / Editorial:** static title, annotation and metadata objects.
4. **Subtitles:** timed subtitle events and language tracks.
5. **Animation:** property animation clips or behaviours.
6. **Material:** optional time-based material layers such as moving
    dust or flicker.
7. **Audio:** soundtrack, dialogue or sound effects for playback and
    manual reference.

Audio is included as a conventional editing track only. This chapter
does not define audio-reactive visual connections.

## 3.2 Track versus object

A track organises time. An object defines visual or audio content.

For example: - a `SubtitleBlock` object may be referenced by a subtitle
event; - an `ArchiveFrame` belongs to a composition hierarchy; - an
animation clip targets an object property; - a source video clip
references an asset.

Do not duplicate the object data every time it appears on the timeline.
The timeline should reference stable object/asset identities.

## 3.3 Clip model

A timeline clip should define: - clip ID; - source or object
reference; - timeline start; - timeline duration; - source in-point; -
source out-point; - playback rate; - enabled state; - track ID; -
optional transition handles; - optional clip-level transform or effect
overrides.

A clip should distinguish source time from timeline time.

## 3.4 Source time and timeline time

A source frame may be used at a different location in the project
timeline. The system must map timeline time to source time explicitly.

For normal playback:

``` text
sourceTime = sourceIn + (timelineTime - timelineStart) × playbackRate
```

For reverse playback or variable speed, the mapping requires a more
general time-remapping curve.

Store the mapping data, not only the current preview time.

## 3.5 Frame rate and time precision

The project should use the rational frame-rate definition established in
Chapter 02. Timeline operations should avoid cumulative floating-point
drift.

Support: - frame snapping; - subframe keyframe positions where the
renderer permits them; - timecode display; - seconds display; - frame
count display; - rational frame-rate conversion.

Subtitle timing and visible text changes should be deterministic at
frame boundaries.

## 3.6 Timeline interaction

Essential operations: - move clip; - trim start/end; - split; - ripple
delete; - insert; - overwrite; - duplicate; - slip source; - adjust
playback rate; - extend hold; - move subtitle event; - trim subtitle
event; - snap to cut or marker; - group clips into scene.

Each operation should be undoable and should preserve referenced object
identities.

## 3.7 Markers

Provide: - sequence marker; - scene marker; - narrative beat marker; -
subtitle cue marker; - manual sync marker; - review marker.

Markers should have: - stable ID; - time; - label; - type/colour
category; - optional notes.

Markers are editing aids and should not render unless explicitly
converted into visible graphics.

------------------------------------------------------------------------

# 4. Keyframe architecture

## 4.1 Animated property model

Every animatable property has: - a base value; - zero or more
keyframes; - interpolation behaviour; - optional animation clips or
procedural behaviours; - a defined evaluation order.

The object model from Chapter 02 remains authoritative. Animation
references stable object IDs and property paths.

## 4.2 Keyframe data

A keyframe should store: - keyframe ID; - time; - value; - interpolation
type; - incoming/outgoing tangent data where relevant; - hold/step
flag; - optional label.

For a vector property, keyframe values may contain multiple components.
The editor should allow independent or linked component interpolation.

## 4.3 Interpolation types

Support at minimum:

- **Hold / Step:** value remains constant until the next keyframe.
- **Linear:** constant rate between values.
- **Ease In:** begins slowly and accelerates.
- **Ease Out:** begins quickly and decelerates.
- **Ease In-Out:** slows at both ends.
- **Cubic Bézier:** custom curve with handles.
- **Custom curve:** graph-authored interpolation where supported.

For narrative video, hold and linear are particularly important. Not
every movement should have an automatic ease-in-out curve.

## 4.4 Tangents and curve editor

The curve editor should: - display property values over time; - show
keyframes; - support handle manipulation; - constrain or free tangent
handles; - support flat, linear and auto tangents; - allow numeric
time/value editing; - preserve negative or overshooting values when the
property permits them.

A user should be able to create a movement that starts immediately and
stops precisely, rather than being forced into a smooth default curve.

## 4.5 Spatial interpolation

Position and scale may require different interpolation choices: -
independent axis curves; - linked vector interpolation; - path
interpolation; - constant-speed path traversal; - hold/step; - custom
Bézier motion path.

A camera-like move may use a spatial path while a subject framing shift
may use independent X/Y curves.

## 4.6 Keyframe semantics

The editor must make clear whether a keyframe stores: - absolute
value; - relative offset; - additive value; - multiplier.

Recommended default: absolute values for ordinary transform animation.
Relative/additive modes should be explicit.

## 4.7 Editing keyframes

Essential operations: - add keyframe; - move keyframe; - duplicate; -
delete; - change interpolation; - copy/paste keyframes; - scale
timing; - align keyframes; - reverse keyframe order; - set first/last
value; - convert animation clip to keyframes where appropriate.

All operations should preserve values and object references.

------------------------------------------------------------------------

# 5. Animation clips and behaviours

## 5.1 Keyframes versus behaviours

A **keyframe animation** explicitly records values at times.

A **behaviour** is a reusable rule such as slow zoom, flicker or drift.

The editor should support both: - keyframes for precise authored
movement; - behaviours for reusable, parameterized motion.

A behaviour must not hide or destroy existing keyframes. The property
inspector should show when a property is influenced by both.

## 5.2 Behaviour contract

A behaviour should define: - behaviour ID; - behaviour type; - target
object ID; - target property path(s); - start/end time; - parameters; -
seed if procedural; - influence/blend mode; - enabled state; - override
and conflict policy.

## 5.3 Behaviour modes

- replace;
- add;
- multiply;
- blend;
- limit/clamp.

The default for a behaviour targeting a property already animated by
keyframes should be to warn or require an explicit blend mode.

## 5.4 Reusable behaviours

Recommended initial behaviour library:

- `SlowZoom`
- `SlowPan`
- `FramingShift`
- `StaticHold`
- `Fade`
- `PositionReveal`
- `TextReveal`
- `ColumnReveal`
- `PageReveal`
- `ExposureFlicker`
- `DustDrift`
- `SubtleObjectWobble`

Not all behaviours need to ship in the first release. The list defines
the conceptual library.

## 5.5 Static Hold behaviour

Static Hold is an explicit timeline operation that preserves a frame or
freezes an object over a time range.

It should support: - freeze source frame; - hold current composition
state; - hold text visibility; - hold page; - extend last rendered
frame.

A hold should be possible without generating repeated source files.

------------------------------------------------------------------------

# 6. Subject framing and camera-like movement

## 6.1 Separate source transform from composition frame

A central requirement for the Technical Archive system:

**The subject may move or scale inside the frame while the frame and its
annotations remain fixed.**

The editor must separate: - source transform; - source crop; - frame
geometry; - tracking-guide geometry; - composition camera/view.

Do not couple these automatically.

## 6.2 Subject reframing

The subject may: - move left/right/up/down; - scale in/out; - change
crop; - rotate slightly if justified; - change focal position inside a
stable frame.

Controls: - position; - scale; - anchor; - crop; - fit mode; - optional
path; - keyframe interpolation.

## 6.3 Camera-like movement

A camera-like move may affect the whole composition or a selected group.

Support: - pan; - zoom; - optional rotation; - anchored zoom; -
two-point move; - path move; - focal point.

The user must be able to choose whether overlays are part of the camera
move. For example, footage can zoom while outer technical borders remain
fixed.

## 6.4 Zoom modes

- **Subject zoom:** source image scales inside its aperture.
- **Composition zoom:** entire selected composition/group scales.
- **Camera zoom:** view changes while layer relationships remain in
    composition space.
- **Crop zoom:** crop region changes without scaling the frame.

The UI should use clear names and preview the affected layer scope.

## 6.5 Slow zoom authoring

A simple authoring workflow: 1. select footage or illustration; 2. set
initial scale/position; 3. add first keyframe; 4. move playhead; 5. set
final scale/position; 6. select interpolation; 7. preview at actual
playback speed; 8. adjust timing and amount.

The editor may provide a Slow Zoom behaviour as a shortcut, but it must
create editable parameters or keyframes.

## 6.6 Focus and focal point

A subject may need to remain near a specific visual point while the crop
changes.

Support: - focal point marker; - subject anchor; - crop anchor; -
optional tracking point.

Automatic object tracking is not required for the first version. Manual
keyframes are sufficient and more predictable for designed compositions.

------------------------------------------------------------------------

# 7. Motion patterns for the two visual systems

## 7.1 Technical Archive motion patterns

### Pattern A --- Fixed frame, moving subject

- ArchiveFrame remains static.
- Annotations and calibration marks remain static.
- Footage or subject changes scale/position.
- Texture follows its declared coordinate space.

This is a primary pattern for character framing.

### Pattern B --- Static subject, moving annotation

- Subject remains still.
- A vertical phrase appears or changes.
- Calibration marks remain quiet.
- A deliberate hold follows the text change.

### Pattern C --- Framing transition

- Inner aperture or crop changes.
- Outer border remains fixed.
- Subject scale and crop are adjusted independently.
- No generic transition is required.

### Pattern D --- Archival hold

- Entire composition remains still.
- Optional grain/dust behaves independently.
- Subtitle or annotation may carry the narrative beat.

### Pattern E --- Technical interruption

- A brief change in visibility, position or exposure interrupts the
    established composition.
- Return to the stable frame.
- Use sparingly; do not make it a generic glitch effect.

## 7.2 Printed Memory motion patterns

### Pattern F --- Page hold

- Paper, border, illustration and page text remain fixed.
- Viewer is given time to read.
- Optional subtle material variation is separate from page movement.

### Pattern G --- Slow page exploration

- Camera-like view moves across a static page.
- Text and illustration remain page-local.
- Texture follows the page.
- Crop changes without stretching text.

### Pattern H --- Illustration change

- Page surface remains stable.
- Illustration slot changes source or reveals a new image.
- Caption may persist or change independently.

### Pattern I --- Page-to-page cut

- Direct cut between two pages.
- Optional short dissolve.
- Avoid forced page-turn animation unless the source material or
    narrative specifically calls for it.

### Pattern J --- Text-first reveal

- Text appears before the illustration changes.
- The image changes after a pause.
- Or the image appears first, then text.
- Timing is authored as a narrative relationship.

## 7.3 Hybrid patterns

### Pattern K --- Technical frame around a printed image

A printed illustration sits inside a stable technical frame. The frame
and page remain separate objects.

### Pattern L --- Subtitle over a static archival image

The image is held. Subtitle timing carries the narrative beat. Texture
is restrained around the text.

### Pattern M --- Persistent text across a cut

A subtitle or annotation continues across two shots. It should be
represented as one continuous event or as explicitly linked events, not
accidentally duplicated.

------------------------------------------------------------------------

# 8. Subtitle-led narrative choreography

## 8.1 Subtitle is a narrative layer

In the Eikyotan-oriented approach described by the user, subtitles are
not merely accessibility captions. They are a central narrative and
compositional layer.

They can: - introduce information; - reveal a thought; - create contrast
with the image; - establish a pause; - carry continuity across a cut; -
delay interpretation; - provide a different emotional perspective from
the footage.

This does not mean every subtitle should be decorative. The system must
support clean and readable subtitle presentation as well as more
editorial placement.

## 8.2 Subtitle event model

A subtitle event should include: - stable event ID; - track ID; - start
time; - end time; - text content; - language; - style reference; -
positioning mode; - optional animation reference; - optional
speaker/role; - optional narrative beat link; - optional reading note.

The subtitle event should not duplicate the complete source text into
multiple visual objects if a single reusable text style can be applied
at render time.

## 8.3 Subtitle timing stages

A subtitle may have several visual timing stages:

1. **Pre-entry:** text is not visible.
2. **Entrance:** text appears or is revealed.
3. **Reading hold:** text is fully visible.
4. **Exit:** text fades, cuts or is replaced.
5. **Post-exit:** image may remain without text.

Not every event needs an animated entrance or exit. A hard appearance is
valid.

## 8.4 Subtitle entrance modes

- hard cut/on;
- opacity fade;
- line reveal;
- column reveal;
- short position settle;
- mask reveal;
- character/group reveal.

The default should be hard on or subtle fade. Avoid making every
subtitle perform the same animation.

## 8.5 Subtitle exit modes

- hard cut/off;
- opacity fade;
- mask close;
- line/column removal;
- replacement by the next event.

A subtitle may be deliberately left on screen across a scene cut. Its
event duration should express that intent.

## 8.6 Reading rhythm

Subtitle duration should be chosen according to: - text length; -
language; - line count; - visual complexity behind the text; - narrative
pace; - whether the viewer must inspect an image at the same time; -
whether the text is a lyric, dialogue, thought or title.

The editor may show a rough reading-speed indicator as a diagnostic. It
should not automatically rewrite timing without user approval.

For Japanese subtitles, avoid assuming that a space-delimited word count
is an adequate measure of reading load. A character-count or more
language-aware estimate can be offered, but the user's intended timing
remains authoritative.

## 8.7 Subtitle grouping

Support: - single line; - multi-line event; - phrase group; - sentence
group; - consecutive event group; - bilingual pair.

A paragraph or sentence can be split across timed events while
preserving a logical group ID.

## 8.8 Line breaks and subtitle layout

Preserve user-authored line breaks. Do not reflow a carefully composed
subtitle merely because the composition changes aspect ratio.

Provide: - manual line breaks; - max line count; - max width; -
alignment; - vertical position; - line spacing; - optional separate
style per language; - safe-area guides.

## 8.9 Subtitle continuity across shots

Support a subtitle event that spans a cut.

If an event continues across a cut: - do not automatically restart its
entrance animation; - preserve the event's timing; - allow an explicit
per-shot animation override if needed; - maintain its position according
to the chosen anchor policy.

The timeline should visually show that the subtitle crosses a shot
boundary.

## 8.10 Subtitle-to-image relationships

A subtitle may be: - independent of footage; - attached to a scene; -
attached to a page; - attached to a subject; - tied to a specific shot.

Recommended default: subtitle events are sequence/timeline objects with
composition-relative positioning. Page text remains page-local.

## 8.11 Subtitle visual roles

Distinguish: - **Narrative subtitle:** carries the line or thought. -
**Literal dialogue subtitle:** records spoken content. - **Translation
subtitle:** translates another language. - **Editorial phrase:** a timed
phrase used as part of the visual composition. - **On-screen document
text:** belongs to a page or object in the scene.

These may look similar but have different semantic and timing roles.

------------------------------------------------------------------------

# 9. Text animation and timing

Chapter 04 defined the typography and Japanese layout model. This
chapter defines how those text objects are animated over time.

## 9.1 Animation unit

Text animation should operate on: - whole block; - paragraph; - line; -
vertical column; - word/run; - grapheme cluster; - shaped glyph only
where safe and explicitly requested.

Do not use raw Unicode code-point splitting as the default. Preserve
shaping and grapheme relationships.

## 9.2 Reveal order

Horizontal: - left-to-right; - right-to-left; - line-by-line; - custom
sequence.

Vertical: - top-to-bottom within a column; - column-by-column
right-to-left; - column-by-column left-to-right; - custom sequence.

The reveal sequence should be derived from layout direction and allow
manual override.

## 9.3 Reveal modes

### Instant

All text appears at one time.

### Fade

Opacity changes across the text block.

### Line reveal

Each line enters as a unit.

### Column reveal

Each vertical Japanese column enters as a unit.

### Grapheme reveal

Characters appear one grapheme cluster at a time.

### Mask reveal

A mask uncovers the text.

### Print-in

Opacity/density develops as if text is being printed.

### Delayed reveal

A portion appears after a deliberate pause.

## 9.4 Stagger

A reveal can use: - fixed delay per group; - proportional delay; -
custom timing list; - manually authored events.

Stagger should be measured in time and expressed in a predictable way.
The inspector should show the total reveal duration and per-group
interval.

## 9.5 Text hold

Once fully visible, text may hold until the event end. The hold is a
first-class stage, not an absence of animation data.

## 9.6 Text replacement

When one subtitle replaces another: - use a hard swap by default; -
optionally overlap or crossfade; - allow the second line to begin before
the first fully exits only when deliberately authored; - prevent
accidental overlap warnings from being hidden.

------------------------------------------------------------------------

# 10. Transition system

## 10.1 Transition philosophy

Hard cuts should remain the primary transition. The visual language
depends on editorial timing, not a large collection of decorative
transition effects.

A transition must specify what it affects: - source footage only; - page
contents; - entire composition; - selected group; - subtitle/text; -
final composite.

## 10.2 Core transitions

### Hard Cut

Immediate replacement. Fundamental and default.

### Cross Dissolve

Blend between two shots or pages. Use when a soft relationship is
intentional.

### Fade to Black

Composition fades to a black surface.

### Fade to Paper

Composition fades to a selected paper surface or page colour.

### Mask Reveal

A region is uncovered using an editable mask.

### Page Reveal

A new page composition is revealed by a mask or restrained movement. It
should not imply a physical page turn unless the user chooses that
design.

### Frame Change

The footage aperture, inner frame or composition bounds change while the
outer archive structure can persist.

### Exposure Interruption

A short exposure or opacity event interrupts the image, then returns.

### Subtitle Bridge

A subtitle remains while the underlying shot changes. This is a timeline
relationship rather than a conventional transition effect.

## 10.3 Transition handles

A transition should define: - start time; - duration; - outgoing clip; -
incoming clip; - affected layers; - curve; - blend mode; - optional
mask; - optional colour/surface target.

## 10.4 Transition defaults

- hard cut: default;
- cross dissolve: short and deliberate;
- fade: only when narrative structure requires it;
- complex reveal: opt-in;
- page turn: not a default eli_lab transition.

## 10.5 Persistent composition layers

A sequence may preserve: - outer ArchiveFrame; - page border; -
calibration marks; - metadata; - subtitles.

The editor should support a transition that changes only the inner
footage or page contents.

------------------------------------------------------------------------

# 11. Timing and editing grammar

## 11.1 Hold-cut-hold

A simple but powerful pattern: 1. hold the current composition; 2. allow
the viewer to read or observe; 3. cut to a new image; 4. hold again.

This is often more effective than adding a transition to every edit.

## 11.2 Subtitle-image counterpoint

The subtitle and image may intentionally communicate different things.
The editor should not attempt to synchronize their semantic content
automatically.

A sequence can: - show an image before its explanatory line; - show text
before the relevant image; - retain text while the image changes; -
leave a phrase alone on screen; - remove text and allow a silent visual
hold.

## 11.3 Repetition and return

Returning to the same image can be meaningful. Support: - repeated
source clip instances; - matched framing; - saved transform states; -
composition duplication with shared source references; - explicit return
markers.

Do not flatten a prior shot simply to repeat it.

## 11.4 Tempo without audio reactivity

The editor can support rhythm through: - shot duration; - repeated
visual intervals; - subtitle cadence; - hold length; - cut spacing; -
manual markers; - scene structure.

This is an authored editing rhythm. It does not require waveform-driven
animation or automatic beat detection.

## 11.5 Pauses

A pause may be: - a static image; - a black frame; - an empty paper
surface; - a subtitle-free hold; - a held title; - a freeze frame.

The editor should make these easy to create and extend.

------------------------------------------------------------------------

# 12. Audio tracks: editing support only

This section is intentionally limited.

The editor may include conventional audio capabilities: - import
audio; - place sound/music on timeline; - playback and scrubbing; -
waveform display as a visual editing aid; - volume and fade; - manual
sync markers; - audio trimming and positioning.

The motion system defined in this chapter does not automatically
connect: - waveform amplitude to scale; - frequency bands to position; -
beats to cuts; - onset detection to flicker; - loudness to opacity; -
audio features to texture parameters.

No audio-analysis pipeline is required for Chapter 05.

If a future project explicitly calls for an audio-driven visual
instrument, it should be a separate module with explicit opt-in and its
own specification. It must not be a hidden default in the eli_lab
narrative editor.

------------------------------------------------------------------------

# 13. Motion data model

## 13.1 Animation clip

Conceptual structure:

``` json
{
  "id": "animation_...",
  "type": "property-animation",
  "target": {
    "objectId": "footage_...",
    "property": "transform.scale"
  },
  "start": 2.0,
  "duration": 4.0,
  "mode": "replace",
  "keyframes": [
    {
      "id": "key_1",
      "time": 0,
      "value": { "x": 1, "y": 1 },
      "interpolation": "linear"
    },
    {
      "id": "key_2",
      "time": 4,
      "value": { "x": 1.08, "y": 1.08 },
      "interpolation": "ease-out"
    }
  ]
}
```

This is illustrative. The project's real schema must use the time and
object conventions defined in Chapter 02.

## 13.2 Subtitle event

Conceptual structure:

``` json
{
  "id": "subtitle_...",
  "trackId": "subtitle_ja",
  "start": 5.2,
  "end": 8.4,
  "text": "ここに字幕が入る",
  "language": "ja",
  "styleId": "subtitle_clean",
  "position": {
    "anchor": "bottom-center",
    "offsetX": 0,
    "offsetY": -48
  },
  "animation": {
    "in": { "type": "fade", "duration": 0.18 },
    "out": { "type": "cut", "duration": 0 }
  }
}
```

This example demonstrates separation between event timing, content,
style and animation.

## 13.3 Narrative beat marker

Conceptual structure:

``` json
{
  "id": "beat_...",
  "time": 8.4,
  "type": "pause",
  "label": "Hold after subtitle",
  "notes": "Leave the image without additional text."
}
```

## 13.4 Scene and shot references

A scene should reference its shots and timing range. A shot should
reference a source clip or composition object. Subtitle events may
reference a scene, a shot or neither.

Do not require every subtitle to belong to one shot. Cross-shot
subtitles are a valid narrative structure.

------------------------------------------------------------------------

# 14. Timeline UI and authoring workflow

## 14.1 Timeline layout

Recommended visual arrangement:

``` text
Sequence Ruler  |  0s       5s       10s      15s
Scene Markers   |  [Scene 01]        [Scene 02]
Video Track     |  [Shot A] [Shot B] [Shot C]
Text Track      |       [Title]                 [Annotation]
Subtitle Track  |   [Line 01] [Line 02]    [Line 03]
Animation Track |  [Zoom A]             [Text Reveal]
Material Track  |  [Dust / Flicker where explicitly used]
Audio Track     |  [Music / Dialogue — playback only]
```

The timeline should support track height changes, zoom, horizontal
scroll, snapping and track locking.

## 14.2 Subtitle-first editing

Provide a workflow in which the user can: 1. create subtitle events; 2.
establish their order and duration; 3. align them with shots; 4. place
and style them; 5. add entrance/exit animation only where needed; 6.
adjust visual timing after reviewing the complete sequence.

This is especially important for narrative/subtitle-led projects.

## 14.3 Shot-first editing

Also support: 1. arrange shots; 2. define scene boundaries; 3. add
narrative beat markers; 4. write subtitles; 5. adjust shot duration and
text timing; 6. animate framing and graphics.

Neither workflow should be mandatory.

## 14.4 Inspector and timeline synchronization

Selecting a subtitle event should reveal its content, timing and style.
Selecting its text on the canvas should select the same event.

Selecting an animation clip should reveal the target object and affected
property.

## 14.5 Review mode

A review mode should: - hide transform handles; - show the composition
at intended output size; - play the sequence; - show subtitle timing as
authored; - preserve material and motion behaviour; - allow quick
marking of timing issues.

A review render should not silently substitute lower-quality motion
semantics.

------------------------------------------------------------------------

# 15. Practical motion and narrative recipes

These recipes are production starting points. They are not measurements
of the supplied source video's timing.

## 15.1 Technical Archive --- fixed frame with slow subject approach

1. Create an `ArchiveFrame`.
2. Place footage inside an `IllustrationFrame` or video source object.
3. Keep the outer and inner frame static.
4. Set the subject's initial scale and position.
5. Add a second transform keyframe several seconds later.
6. Choose linear or gentle ease-out interpolation.
7. Keep annotation text fixed.
8. Review the movement at normal playback speed.
9. Extend the hold if the viewer needs more time to read the image.

## 15.2 Technical Archive --- subtitle over still image

1. Hold the footage or still image.
2. Create a subtitle event.
3. Select the clean subtitle style.
4. Place it within the safe area.
5. Choose hard-on or subtle fade.
6. Allow the line to remain fully visible.
7. Remove it with a hard cut or restrained fade.
8. Continue the image hold after the subtitle disappears if useful.

## 15.3 Printed Memory --- slow illustration exploration

1. Create a `PrintedPage`.
2. Place the illustration in an `IllustrationFrame`.
3. Preserve page-local text and texture.
4. Establish an initial crop.
5. Set a slow camera-like move across the page.
6. Keep page text independent of source crop.
7. Avoid stretching or rotating the page.
8. Hold on the important detail.
9. Cut to the next page when the visual information is complete.

## 15.4 Subtitle bridge across two shots

1. Place two shots consecutively.
2. Create one subtitle event spanning both shots.
3. Set the event to remain visible across the cut.
4. Disable automatic re-entry at the cut.
5. Verify its position remains stable.
6. Optionally add a manual transition only to the footage.
7. Keep the subtitle event continuous.

## 15.5 Text-first narrative reveal

1. Hold the current image.
2. Reveal the subtitle or phrase.
3. Maintain a reading hold.
4. Change the image after the phrase has been understood.
5. Keep or remove the subtitle depending on narrative intent.
6. Avoid adding an unrelated transition.

## 15.6 Page sequence with deliberate pauses

1. Create a sequence of `PrintedPage` compositions.
2. Place a hard cut between pages.
3. Set distinct page durations.
4. Add subtitles only where required.
5. Use long holds where the illustration or text needs attention.
6. Use a fade only at a meaningful scene boundary.
7. Preserve page and material editability.

## 15.7 Return to a previous composition

1. Duplicate the timeline instance or reuse the source composition.
2. Preserve the original composition object.
3. Match the previous framing or deliberately alter it.
4. Add a return marker.
5. Cut back without flattening the earlier shot.
6. Adjust subtitle context independently.

------------------------------------------------------------------------

# 16. Testing and verification

## 16.1 Motion determinism

- Render the same frame twice.
- Scrub back and forth.
- Reopen the project.
- Render again.
- Verify identical property evaluation at the same time.

Procedural texture may vary by time only according to its stored
temporal model and seed.

## 16.2 Keyframe tests

Test: - hold interpolation; - linear position; - ease-in and ease-out
scale; - Bézier curve; - vector animation; - nested parent transforms; -
animation clip movement; - clip trimming; - copy/paste; - undo/redo.

## 16.3 Framing tests

Test: - subject moves inside fixed ArchiveFrame; - frame moves while
subject stays fixed; - camera zoom affects selected group only; -
composition zoom affects all intended layers; - crop animation does not
stretch the source; - mask follows its declared coordinate space.

## 16.4 Subtitle tests

Test: - event starts and ends on expected frames; - multiple lines; -
Japanese vertical and horizontal text where applicable; - event across a
shot cut; - event replacement; - subtitle track offset; - line-break
preservation; - safe-area adaptation; - animation start/end; - export
timing.

## 16.5 Narrative sequence tests

Maintain representative sequences: 1. still image with subtitle; 2. slow
subject reframe inside fixed technical frame; 3. printed page with slow
camera movement; 4. subtitle bridge across a cut; 5. text-first reveal;
6. page-to-page hard cut; 7. long pause without text; 8. repeated return
to an earlier image.

## 16.6 Playback and performance tests

Measure: - timeline scrubbing; - playback at target frame rate; -
subtitle redraw; - nested keyframe evaluation; - multiple concurrent
text events; - multiple animation clips targeting different
properties; - long sequences; - export/render stability.

------------------------------------------------------------------------

# 17. Failure patterns and corrections

  -----------------------------------------------------------------------
  Failure                 Likely cause            Correction
  ----------------------- ----------------------- -----------------------
  Everything moves        Motion is treated as a  Make stillness the
  constantly              default decoration      default state

  Frame zooms with        Frame and source share  Separate subject, frame
  footage unintentionally a transform             and camera transforms

  Subtitle restarts at    Subtitle tied to shot   Use a continuous
  every cut               rather than sequence    subtitle event
                          time

  Subtitle disappears too Duration based only on  Separate entrance, hold
  quickly                 entrance animation      and exit

  All text uses the same  One generic text        Add role-aware reveal
  reveal                  animation preset        modes and manual
                                                  overrides

  Slow zoom feels         Incorrect interpolation Adjust curve, amount
  mechanical              or excessive distance   and duration

  Page texture slides     Texture uses the wrong  Use page-local material
  during pan              coordinate space        coordinates

  Transition affects the  Scope is implicit       Specify affected
  whole composition                               tracks/groups
  accidentally

  Automatic beat cuts     Audio analysis is wired Keep narrative timing
  appear                  into editing            manually authored

  Text reflows after      No profile-specific     Preserve manual breaks
  aspect change           layout policy           and add responsive
                                                  overrides

  Animation breaks after  Code-point-based text   Use
  text edit               splitting               grapheme/layout-aware
                                                  animation

  Preview differs at      Different time          Share timeline
  export                  evaluation or           evaluation logic
                          interpolation path

Too many decorative     Transition library      Keep hard cut as the
  transitions             drives editing          default and author
                          decisions               transitions
                                                  intentionally
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 18. Implementation sequence

Implement in dependency order.

## N1 --- Timeline time model

Deliver: - rational frame rate; - source time and timeline time; -
clips; - tracks; - markers; - scene/shot references; - save/load.

Acceptance: - clip positions and durations survive save/load; - source
in/out points remain correct; - frame snapping is deterministic.

## N2 --- Keyframe evaluation

Deliver: - keyframe data model; - hold/linear/eased interpolation; -
vector properties; - curve editing; - shared time evaluation.

Acceptance: - same frame/time evaluates identically; - undo/redo
works; - keyframes survive project reload.

## N3 --- Subject framing and transform separation

Deliver: - source transform; - frame transform; - crop; - camera/group
transform; - anchor controls; - visible bounds integration.

Acceptance: - subject moves inside a fixed frame; - overlays remain
fixed when requested; - crop and scale remain independent.

## N4 --- Reusable motion behaviours

Deliver: - SlowZoom; - SlowPan; - FramingShift; - StaticHold; - Fade; -
PositionReveal; - behaviour/keyframe interaction.

Acceptance: - behaviours remain editable; - conflicts with keyframes are
visible; - existing animation is not destroyed.

## N5 --- Subtitle timeline

Deliver: - tracks; - timed events; - language metadata; - line breaks; -
positioning; - safe areas; - event continuity across cuts.

Acceptance: - subtitle timing remains exact; - event can span shot
boundaries; - canvas and timeline selection remain linked.

## N6 --- Subtitle choreography

Deliver: - entrance/hold/exit stages; - hard-on/fade/line/column/mask
reveal; - per-event style; - manual timing; - review mode.

Acceptance: - subtitle events remain independently editable; - all
timing stages serialize; - no automatic beat or waveform mapping is
required.

## N7 --- Scene and narrative organisation

Deliver: - scene groups; - shot markers; - narrative beat markers; -
sequence labels; - return/repetition workflow; - review annotations.

Acceptance: - scene organization does not flatten content; - markers do
not render by default; - shots and subtitles can remain independent.

## N8 --- Transitions and final verification

Deliver: - hard cut; - cross dissolve; - fade to black/paper; - mask
reveal; - frame change; - explicit transition scope; - visual regression
sequence set.

Acceptance: - selected layers transition independently; - persistent
overlays remain stable; - preview/export timing matches.

------------------------------------------------------------------------

# 19. Chapter 05 acceptance contract

### Narrative motion

- [ ] Static hold is a first-class state.
- [ ] Shot, scene, subtitle and animation clip are distinct entities.
- [ ] Narrative beat markers can be authored.
- [ ] Shot duration can be changed without altering motion data.
- [ ] Long pauses are easy to preserve.

### Timeline

- [ ] Tracks can be created and reordered.
- [ ] Clips support source in/out and timeline placement.
- [ ] Split, trim, move and ripple operations work.
- [ ] Scene and beat markers are editable.
- [ ] Frame/time conversion is deterministic.

### Animation

- [ ] Keyframes support hold, linear, easing and Bézier interpolation.
- [ ] Position, scale, rotation, opacity and other exposed properties
    are animatable.
- [ ] Behaviour presets create editable motion.
- [ ] Parent/child transforms evaluate correctly.
- [ ] Subject and frame transforms are independent.
- [ ] Animation survives save/load.

### Subtitle-led editing

- [ ] Subtitle events have independent timing.
- [ ] Subtitle tracks support language metadata.
- [ ] Events can span shot cuts.
- [ ] Entrance, hold and exit are distinct.
- [ ] Japanese line breaks are preserved.
- [ ] Subtitle placement supports safe areas.
- [ ] Subtitle styles remain distinct from title/annotation styles.
- [ ] Subtitle animation is layout-aware.

### Transitions

- [ ] Hard cut is the default.
- [ ] Transitions declare their affected scope.
- [ ] Outer frames and page structures can persist across content
    changes.
- [ ] Text can persist over a shot change.
- [ ] Page changes do not require a page-turn effect.

### Audio scope

- [ ] Audio playback/editing may exist as conventional timeline
    functionality.
- [ ] No audio-reactive animation is required.
- [ ] No automatic beat-based cut logic is required.
- [ ] No waveform-to-visual-property mapping is enabled by default.

### Rendering and verification

- [ ] Preview and export share time evaluation.
- [ ] Subtitle timing is frame-accurate.
- [ ] Motion is reproducible after save/reload.
- [ ] Timeline playback remains usable for narrative review.

------------------------------------------------------------------------

# 20. Chapter 05 summary and handoff to Chapter 06

Chapter 05 defines a motion system for narrative video, not an
audio-reactive visual instrument.

The core is the relationship between shot, hold, subtitle, framing and
scene change. Animation supports the narrative by directing attention
and controlling duration. It does not need to be continuous or
synchronized to a waveform.

The important architectural distinctions are:

- shot versus scene;
- timeline time versus source time;
- subtitle event versus static text object;
- keyframe versus reusable behaviour;
- subject transform versus frame transform;
- transition effect versus persistent composition layer;
- soundtrack playback versus audio-reactive control.

The Eikyotan-oriented approach should be supported through a
subtitle-first editing workflow, continuous subtitle events across cuts,
narrative beat markers, deliberate holds and precise control over the
timing of text relative to image changes.

The next chapter should define how compositions adapt to multiple output
formats without losing their editorial structure:

- responsive composition profiles;
- 4:3, 16:9, 9:16 and custom layouts;
- frame and page adaptation;
- safe areas;
- anchor systems;
- typography reflow policies;
- subject reframing per aspect ratio;
- profile-specific overrides;
- previewing multiple formats;
- export and validation.

**Chapter 06 --- Responsive Composition, Aspect Ratios and Layout
Adaptation.**
