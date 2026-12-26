# eli_lab Visual Language

## Production Bible --- Chapter 06: Responsive Composition, Aspect Ratios and Layout Adaptation

**Document status:** Composition and layout engineering specification\
**Version:** 1.0 --- 26 December 2026\
**Depends on:** Chapter 01 --- Visual Grammar; Chapter 02 --- Native
Object Architecture; Chapter 03 --- Material Engine; Chapter 04 ---
Typography and Japanese Typesetting; Chapter 05 --- Motion, Narrative
Timing and Subtitle Choreography\
**Intended use:** Multi-format composition, responsive layout,
aspect-ratio conversion and format-specific review in the eli_lab video
editor\
**Primary objective:** Define how one editable composition can be
adapted intelligently to 4:3, 16:9, 9:16, square and custom output
formats without distorting its visual language or flattening its
structure.

------------------------------------------------------------------------

# 0. Purpose and central design rule

eli_lab compositions are constructed from relationships: a subject
inside a frame, Japanese annotation beside the frame, calibration marks
near an edge, an illustration inside a printed page, text aligned with
page margins, and texture attached to a physical or simulated surface.

When the output aspect ratio changes, these relationships must be
preserved or deliberately redesigned.

**Responsive composition is not uniform scaling.**

Scaling an entire 4:3 composition to fill a 16:9 or 9:16 canvas can: -
distort the perceived thickness of borders; - make typography too large
or too small; - crop important parts of a subject; - move annotations
away from their intended relationship; - compress page margins; -
stretch paper texture; - break subtitle placement; - create awkward
empty areas; - turn an asymmetrical composition into an accidental one.

The editor must treat aspect-ratio adaptation as a structured layout
operation over native objects.

The user should be able to create a master composition, generate output
profiles, and decide how each object behaves in each profile. The system
should provide useful automatic suggestions, but it must not silently
replace editorial decisions.

## 0.1 Core principle

> Preserve composition intent, not just pixel proportions.

A responsive conversion should preserve the meaning of relationships
between objects. Sometimes that means scaling. Sometimes it means
anchoring an object to a canvas edge, reframing the subject, changing
line breaks, moving annotations, adding negative space or composing a
separate layout override.

## 0.2 What this chapter covers

- composition profiles and output formats;
- canonical coordinate systems;
- responsive adaptation policies;
- anchors, pins, margins and constraints;
- safe areas and guides;
- Technical Archive adaptation;
- Printed Memory and page adaptation;
- Japanese typography and subtitle adaptation;
- subject reframing and media fitting;
- material/texture scale behaviour;
- animation and keyframe adaptation;
- profile-specific overrides;
- automated layout suggestions;
- layout validation and warnings;
- multi-format preview and export;
- serialization, caching and testing.

## 0.3 What this chapter does not prescribe

This chapter does not require a specific responsive-layout framework,
constraint solver, browser API or graphics backend. It defines the data
and behaviour the editor must support. An implementation may use
explicit layout calculations, constraint solving or hybrid rules,
provided the result is deterministic, inspectable and editable.

------------------------------------------------------------------------

# 1. Composition profiles

## 1.1 Composition versus output profile

A **composition** is the editable visual document: its objects,
hierarchy, relationships, timeline and source assets.

An **output profile** defines a particular rendering format and the
layout adaptation rules used to produce it.

One composition may have multiple output profiles:

``` text
Composition: Main Sequence
├── Profile: 4:3 Archive
├── Profile: 16:9 Widescreen
├── Profile: 9:16 Vertical
├── Profile: 1:1 Square
└── Profile: Custom Output
```

The profiles refer to the same underlying project content. They may
contain different layout overrides, but they should not become unrelated
duplicate projects.

## 1.2 Profile responsibilities

A profile stores: - profile ID; - display name; - output width and
height; - pixel aspect ratio; - frame rate reference or override where
allowed; - safe-area configuration; - layout adaptation rules; -
profile-specific object overrides; - preview settings; - export
settings; - optional colour/output settings.

The output profile should not store a second independent copy of every
object. It stores only rules and overrides.

## 1.3 Recommended initial profiles

The supplied reference material includes 4:3 frames at 960 × 720, 1280 ×
960 and 1920 × 1440. These make 4:3 an important reference format. The
editor should also support the following common working profiles:

  -----------------------------------------------------------------------------
  Profile           Example dimensions                Ratio Intended use
  --------------- -------------------- -------------------- -------------------
  4:3 Reference              960 × 720                  4:3 Archive-like
                                                            framing and
                                                            supplied reference
                                                            comparison

  4:3 High                 1440 × 1080                  4:3 Higher-resolution
  Resolution                                                4:3 export

  16:9 Standard            1920 × 1080                 16:9 Widescreen video
  HD

  9:16 Vertical            1080 × 1920                 9:16 Vertical video
  HD

  1:1 Square               1080 × 1080                  1:1 Square output

Custom                  User-defined                  Any Other delivery
                                                            requirements
  -----------------------------------------------------------------------------

These dimensions are convenient presets, not mandatory export settings.
The profile should allow custom dimensions and non-square pixel formats
if a future delivery workflow requires them.

## 1.4 Profile identity versus dimensions

Two profiles can have the same dimensions but different layout intent.
For example, one 1080 × 1920 profile may be intended for a
subtitle-heavy vertical edit, while another may be a simple centre-crop
of a landscape composition.

Therefore, profile ID and adaptation rules are independent of width and
height. Do not use the aspect ratio as the sole identifier.

## 1.5 Profile inheritance

A new profile may be created from: - a built-in aspect-ratio preset; -
an existing profile; - the master composition; - a duplicated profile.

When duplicating a profile: - generate a new profile ID; - copy layout
overrides; - retain references to the same source objects; - preserve
the user's choice of inherited versus overridden values; - allow the
user to reset individual overrides.

## 1.6 Master profile

The composition may designate one profile as the **master profile**.

The master profile is the reference for: - initial object placement; -
initial layout bounds; - source crop; - canonical composition design; -
default values before profile overrides.

The master profile is not necessarily the most common export ratio. It
is the layout from which the user considers the composition's visual
intent most clearly authored.

The editor should make the master profile visible and allow the user to
change it deliberately.

------------------------------------------------------------------------

# 2. Canonical coordinate system

## 2.1 Logical composition space

Each composition should have a canonical logical coordinate system.
Object geometry and hierarchy are authored in this space. Output
profiles then map that logical composition into their own canvas
dimensions.

A practical default is a normalized coordinate system where: - x = 0 is
the left edge; - x = 1 is the right edge; - y = 0 is the top edge; - y =
1 is the bottom edge.

A pixel-like logical canvas may also be used, provided the conversion is
explicit.

The choice of canonical coordinate system is an implementation decision.
The essential requirement is that profile adaptation must not confuse
source pixels, logical composition units and final output pixels.

## 2.2 Recommended hybrid representation

Use normalized coordinates for layout relationships and logical units or
pixels for local geometry and typography.

For example: - a page may occupy 80% of canvas width; - an annotation
may be anchored 4% from the left edge; - a border may have a stroke
width of 2 logical units; - type may use a selected font size with a
profile-specific scale policy; - grain may use a fixed output-pixel or
object-relative size.

This avoids forcing all properties into a single unit system.

## 2.3 Coordinate-space distinction

The layout system must preserve the coordinate spaces defined in Chapter
02:

- object-local;
- parent-local;
- composition;
- source;
- output/frame.

Responsive layout adds a profile context, but does not replace these
spaces.

A profile's layout solver produces object transforms or bounds in the
active output composition. Materials and masks continue to use their
explicitly declared coordinate space.

## 2.4 Logical canvas and output canvas

The logical canvas represents the composition's authored design space.
The output canvas represents the requested rendered dimensions.

The profile adaptation stage calculates a mapping:

``` text
Logical Composition
        |
        v
Profile Layout Rules
        |
        v
Adapted Object Bounds and Transforms
        |
        v
Output Canvas
```

Avoid applying an unexplained global scale after profile layout has
already been calculated. That can double-scale text, strokes or texture.

## 2.5 Pixel aspect ratio

The initial system may assume square pixels, but the document model
should store pixel aspect ratio explicitly.

All layout previews should display the intended display aspect ratio,
not only the stored raster dimensions, when non-square pixels are used.

## 2.6 Rounding and subpixel positions

Keep layout values at adequate precision. Do not round every adapted
position to an integer during layout solving.

The renderer may rasterize at subpixel coordinates. The UI may show
rounded values for convenience, but the saved geometry should retain
useful precision.

------------------------------------------------------------------------

# 3. Responsive adaptation policies

Each native object should choose an adaptation policy. The policy
describes how the object's bounds or transform change when the profile
changes.

A single global policy is insufficient. An ArchiveFrame, subtitle, paper
texture and footage crop have different responsibilities.

## 3.1 Policy overview

  -----------------------------------------------------------------------
  Policy                  Behaviour               Good candidates
  ----------------------- ----------------------- -----------------------
  `proportional`          Scales position and     Decorative composition
                          size relative to the    groups
                          canvas

  `fixed-size`            Retains authored size   Small marks, metadata
                                                  or icons

  `edge-anchored`         Maintains distance from Vertical annotation,
                          a selected canvas edge  corner marks

  `corner-anchored`       Maintains a corner      Calibration symbols,
                          relationship            page folios

  `centre-anchored`       Remains centred in the  Central title, subject
                          canvas or region

  `frame-relative`        Maintains position      Tracking marks,
                          relative to a named     frame-side annotations
                          frame

  `page-relative`         Maintains position      Page text, illustration
                          relative to a           and page borders
                          PrintedPage

  `subject-relative`      Maintains position      Subject marker, callout
                          relative to a
                          subject/footage object  

  `reflow`                Recomputes text or      Paragraphs and captions
                          layout inside new
                          bounds

  `reframe`               Changes source          Footage and
                          crop/position to        illustrations
                          preserve subject

  `manual`                Leaves authored values  Complex art-directed
                          unchanged and requests  elements
                          review

`hidden`                Object is disabled for  Profile-specific
                          this profile            decoration or metadata
  -----------------------------------------------------------------------

Policies must be stored as explicit values. Do not infer them from
object type alone.

## 3.2 Proportional adaptation

A proportional policy scales the object's position and dimensions
according to a defined reference region.

It may use: - uniform scale based on width; - uniform scale based on
height; - contain; - cover; - independent axis scaling, only when
distortion is acceptable.

Do not assume that the same scaling basis is correct for every object.

## 3.3 Fixed-size adaptation

A fixed-size object retains its logical or output size across profiles.

This is useful for: - small technical markers; - annotation details; -
fine border strokes; - compact metadata; - small decorative symbols.

The system must state whether "fixed" means fixed logical units, fixed
physical units or fixed output pixels.

## 3.4 Edge anchoring

An edge-anchored object maintains its distance from a selected edge.

Properties: - edge; - offset; - optional secondary alignment; - size
policy; - safe-area reference.

Examples: - red vertical annotation anchored near the left edge; -
calibration strip anchored to the right edge; - subtitle block anchored
to the bottom safe area.

## 3.5 Frame-relative adaptation

Some elements belong to a frame rather than to the entire canvas.

Examples: - a dashed guide inside an ArchiveFrame; - a label aligned
with its top-left corner; - a small cross at a frame boundary; - an
annotation offset from the frame's left side.

The object should reference the frame's stable object ID and store its
offset/relative position.

If the frame is removed or its ID becomes unavailable, the editor should
report a broken anchor and offer a repair. It must not silently
re-anchor to the canvas.

## 3.6 Page-relative adaptation

`PrintedPage` children should normally adapt within the page's own
coordinate system. The page may move or scale independently from the
canvas.

Page-relative child modes include: - proportional; - fixed-size; -
margin-anchored; - corner-anchored; - manual; - text-reflow.

This supports a printed page appearing as a smaller object within a
widescreen composition while its internal typography and illustration
remain coherent.

## 3.7 Subject-relative adaptation

An element may be anchored to a subject or footage layer.

Examples: - a marker next to a character; - a callout attached to a
visible detail; - a tracking guide that follows a manually animated
point.

The system should support a subject anchor point and an offset.
Automatic computer-vision tracking is not required for the first
implementation. Manual keyframes and explicit anchor references are
sufficient.

## 3.8 Reframe policy

A source image may need a different crop in each output profile.

The reframe policy stores: - source asset; - fit mode; - crop
rectangle; - focal point; - subject anchor; - scale/position override; -
optional animated crop data.

A reframe should not mutate the source asset or the master profile crop
unless the user explicitly edits the source-level settings.

## 3.9 Manual policy

Manual means: - retain the current authored values; - do not make an
invisible adjustment; - show a warning or review badge if the object
falls outside the target canvas or safe area.

Manual is important for unusual editorial compositions. The system
should not force a supposedly "smart" adaptation on an object whose
position is intentional.

## 3.10 Hidden policy

An object may be deliberately excluded from one profile.

Examples: - small metadata omitted from vertical output; - a secondary
calibration strip hidden in square output; - a decorative page number
excluded from a clean title profile.

Hidden state belongs to the profile override, not the global object
visibility value.

------------------------------------------------------------------------

# 4. Anchor and constraint system

## 4.1 Why anchors are needed

A fixed x/y position is not enough to describe a composition
relationship.

An annotation may need to remain 32 units from the left edge. A subtitle
may need to remain centred within the bottom safe area. A technical mark
may need to remain 10 units outside the frame's top-right corner.

Anchors describe these relationships.

## 4.2 Anchor definitions

Support: - canvas top-left; - canvas top-centre; - canvas top-right; -
canvas centre-left; - canvas centre; - canvas centre-right; - canvas
bottom-left; - canvas bottom-centre; - canvas bottom-right; - safe-area
anchors; - frame anchors; - page anchors; - subject anchors.

## 4.3 Anchor data

A conceptual anchor definition:

``` json
{
  "target": {
    "type": "canvas",
    "id": null,
    "point": "left-center"
  },
  "selfPoint": "center",
  "offset": {
    "x": 36,
    "y": 0,
    "unit": "profile-unit"
  },
  "adaptation": "fixed-size"
}
```

A frame-relative anchor should reference the frame object ID. A
page-relative anchor should reference the page ID.

## 4.4 Multiple constraints

An object may need more than one constraint: - anchor to left edge; -
align vertically to frame centre; - maintain width; - preserve aspect
ratio.

The layout solver must define a conflict policy. The user should not be
able to create contradictory constraints without a visible warning.

## 4.5 Priority levels

If constraints have priorities, use a small, understandable set: -
required; - strong; - preferred; - optional.

For example: - required: preserve source aspect ratio; - strong: keep
subtitle inside safe area; - preferred: keep annotation offset from
frame; - optional: align decorative mark to a guide.

When constraints conflict, report which one was relaxed.

## 4.6 Constraint resolution

The solver should: 1. resolve target bounds; 2. calculate anchor points;
3. apply offsets; 4. apply size and aspect-ratio rules; 5. apply
safe-area restrictions if configured; 6. validate the final bounds; 7.
record which constraints were satisfied or relaxed.

Do not silently change the object without leaving an inspectable result.

## 4.7 Constraint cycles

A layout graph must not contain cyclic dependencies such as: - object A
anchored to object B; - object B anchored to object A.

The editor should reject or break such cycles with a clear diagnostic.
Hierarchical parent relationships and anchor relationships should be
resolved in a predictable order.

------------------------------------------------------------------------

# 5. Safe areas, margins and guides

## 5.1 Safe areas

Safe areas are composition guides for titles, subtitles and important
content. They should be configurable per output profile.

Support: - title safe area; - subtitle safe area; - general content safe
area; - custom named safe areas.

Safe areas are guides by default, not automatic clipping masks.

## 5.2 Safe-area configuration

Each profile may define: - inset percentage or units; -
top/bottom/left/right independently; - optional named regions; - guide
visibility; - guide colour/style for editor display.

The output renderer should not include safe-area guides unless
explicitly requested.

## 5.3 Subtitle safe area

Subtitle blocks should be placed relative to the subtitle safe area when
selected. They should not use fixed distances from the bottom of the raw
canvas unless that is the intended design.

For vertical output, the subtitle safe area may need a different margin
policy from landscape output.

## 5.4 Title safe area

Title safe areas protect titles from clipping or uncomfortable edge
placement. eli_lab compositions may intentionally place annotations
close to an edge; the editor should warn rather than forbid such
placement.

## 5.5 Composition margins

A profile may define: - outer margin; - inner frame margin; - page
margin; - annotation margin; - subtitle margin.

These margins should be independent. A generic "padding" value is
insufficient for a composition with multiple visual systems.

## 5.6 Guide system

Provide editor-only guides: - centre lines; - thirds; - safe areas; -
margins; - baseline grid; - page grid; - frame alignment; - anchor
indicators; - subject focal point.

Each guide should be toggled independently and should never be baked
into export by default.

------------------------------------------------------------------------

# 6. Technical Archive adaptation

Technical Archive is built from a stable graphic structure around a
subject. The responsive system must preserve the distinction between the
subject, frame and surrounding annotations.

## 6.1 Component relationships

A typical assembly:

``` text
Technical Archive Group
├── Background Surface
├── ArchiveFrame
│   ├── Footage / Subject
│   ├── FrameMask
│   └── TrackingGuide
├── Left Annotation
├── Left Calibration Strip
├── Right Calibration Marks
├── HatchingPattern
└── Optional Metadata
```

Each child should declare its adaptation policy.

## 6.2 Outer frame policy

The outer frame should normally adapt to the output profile rather than
be stretched blindly.

Possible behaviours: - retain fixed inset from canvas edges; - scale
proportionally; - maintain a target frame ratio; - remain centred with
profile-specific dimensions; - use a manual override.

A 4:3 outer frame can remain 4:3 within a 16:9 canvas, leaving
additional negative space on the sides. This may be more faithful to the
visual language than stretching the frame to fill the widescreen canvas.

## 6.3 Preserve frame ratio

`ArchiveFrame` should support: - preserve original frame ratio; - adapt
to canvas ratio; - custom ratio; - manual bounds.

When preserving original ratio in a wider canvas, the editor may centre
the frame or anchor it according to profile rules. The empty region
becomes part of the composition and may be used for annotations or left
intentionally dark.

## 6.4 Inner frame and aperture

The inner frame should be relative to the outer frame unless explicitly
detached.

Its inset may be: - proportional; - fixed logical distance; -
profile-specific; - manual.

The footage aperture should remain separate from the outer frame. This
lets the user change source crop or subject scale without rebuilding the
frame geometry.

## 6.5 Left vertical annotation

Recommended default: - edge-anchored or frame-relative; - fixed writing
mode; - preserve column width; - size policy explicitly selected; -
safe-area warning rather than forced movement.

In a vertical output profile, the annotation may need a new placement or
a different visual hierarchy. Do not automatically rotate it or convert
it to horizontal text.

## 6.6 Calibration marks

Calibration marks may use: - frame-relative anchors; - edge anchoring; -
fixed-size policy; - profile-specific visibility.

A strip of ticks may be moved to a different edge in a vertical profile.
This should be a profile override, not a mutation of the master object.

## 6.7 Hatching pattern

The hatching strip should preserve: - stroke width policy; - angle; -
spacing policy; - bounds ratio; - clipping.

When the canvas ratio changes, the strip may remain a fixed-size
anchored component rather than expanding across the whole canvas.

## 6.8 Subject reframing

The subject should be adapted independently from the frame.

For each profile: - choose focal point; - choose fit/crop policy; -
adjust subject scale; - adjust subject position; - animate the adapted
transform if necessary.

Do not allow the subject to stretch to match the frame.

## 6.9 Recommended Technical Archive adaptation profiles

### 4:3

- frame uses most of the canvas;
- left annotation and right marks remain near their authored
    positions;
- subject crop uses the original design.

### 16:9

Options: 1. preserve the 4:3 frame and use side negative space; 2.
expand the outer technical frame while keeping the subject aperture 4:3;
3. create a wider aperture and recompose the subject.

The editor should preview these as alternative layout suggestions, not
automatically choose one.

### 9:16

Options: 1. create a vertical technical frame; 2. preserve a smaller 4:3
archival window within the vertical canvas; 3. place the annotation
above or below the frame; 4. move calibration marks to vertical edges;
5. reframe the subject for portrait orientation.

A 9:16 profile may be a new composition of the same parts, not a scaled
landscape layout.

### 1:1

- frame can remain centred;
- annotations may sit within a narrow margin;
- the subject crop may require repositioning;
- calibration strips may become shorter or move to corners.

------------------------------------------------------------------------

# 7. Printed Memory adaptation

Printed Memory is page-led. Its page structure should remain internally
coherent when the page is resized or placed in a different canvas.

## 7.1 Page versus canvas

A `PrintedPage` is not necessarily the entire composition canvas.

For example: - in a 4:3 output, the page may occupy most of the
canvas; - in a 16:9 output, the same page may sit centred with negative
space; - in a 9:16 output, the page may be enlarged, reframed or re-laid
out; - in a square output, the page may use custom margins.

The page's own aspect ratio and the output canvas aspect ratio must be
independent.

## 7.2 Page adaptation modes

Support:

**Preserve page** - maintain page ratio; - scale uniformly; - position
by anchor; - retain internal layout.

**Fit page** - fit entire page within output bounds; - preserve ratio; -
leave unused canvas space.

**Fill page region** - fill a target region and crop only where
allowed; - never stretch the page.

**Reflow page** - adjust text and selected child layouts inside a new
page size; - retain illustration proportions; - require review.

**Manual page** - preserve layout and request user intervention where it
no longer fits.

## 7.3 Illustration adaptation

Illustrations should: - preserve source aspect ratio; - use an explicit
crop/focal point; - remain inside their `IllustrationFrame`; - support
profile-specific crop adjustments.

Do not crop an illustration automatically just to make the page fill the
canvas.

## 7.4 Page borders

`PrintedBorder` should follow page geometry. It may: - scale
proportionally; - preserve stroke width; - use fixed page-local
margins; - receive a profile-specific adjustment.

Paper edge wear follows the physical page boundary, not the overall
video canvas.

## 7.5 Paper materials

Paper fibres and stains should remain page-local. When the page is
scaled, the user chooses whether texture scale follows: - the page; - a
fixed physical scale; - output pixels.

The default for a scanned-paper simulation should usually be page-local
with proportional texture mapping.

## 7.6 Page typography

`PageText` should support: - page-local anchors; - margin-relative
placement; - proportional position; - fixed font size; - proportional
font size; - text reflow; - manual line-break preservation.

Japanese vertical page text should not be rotated or converted to
horizontal text when the output profile changes.

## 7.7 Page reflow

Reflow is a deliberate operation, not a side effect of resizing.

When reflow is selected: 1. calculate new page bounds; 2. preserve
object-specific anchors; 3. re-evaluate text boxes; 4. apply Japanese
line-break rules; 5. preserve manual line breaks where possible; 6. fit
illustration slots according to their crop policies; 7. report overflow
or collision; 8. allow the user to review and adjust.

## 7.8 Multiple-page compositions

A sequence of page compositions may use: - one page per shot; - several
pages within a single wide canvas; - page fragments; - layered page
overlays.

The responsive system should preserve page object identity and
relationships when adapting each output profile.

------------------------------------------------------------------------

# 8. Typography and text adaptation

Chapter 04 defines Japanese text layout. This section defines how it
adapts across profiles.

## 8.1 Text adaptation policies

Each text object should select: - fixed size; - proportional size; -
fixed box; - reflow; - anchored position; - manual profile override; -
hidden in profile.

These choices may be combined. For example, a title can be edge-anchored
and fixed-size, while a paragraph is page-relative and reflowable.

## 8.2 Preserve writing mode

Changing aspect ratio must not change: - horizontal to vertical
writing; - vertical to horizontal writing; - column direction; -
punctuation orientation; - text order.

These are editorial decisions and must remain stable unless the user
changes them.

## 8.3 Vertical annotation adaptation

A vertical Japanese annotation should preserve: - glyph order; - column
direction; - writing mode; - text orientation; - line/column spacing; -
typography style.

Possible profile-specific changes: - column position; - font size; -
column length; - offset from frame; - visibility; - alternate line
breaks.

## 8.4 Title adaptation

A title may: - scale uniformly; - retain fixed font size; - change line
breaks; - use a profile-specific text box; - change alignment; - move to
a different region.

The system must preserve the original title text and source line breaks
in the master profile.

## 8.5 Subtitle adaptation

Subtitles should be anchored to the profile's subtitle safe area or to a
deliberate custom position.

The adaptation should preserve: - event start/end; - language; - text
content; - authored line breaks where possible; - style reference; -
animation timing.

Profile-specific overrides may change: - position; - font size; - line
width; - line breaks; - alignment; - outline/shadow strength.

A subtitle must not be shortened or rewritten by responsive adaptation.

## 8.6 Overflow handling

If text no longer fits: - show a warning; - identify the affected
profile; - show overflow bounds; - suggest possible policies; - preserve
the text; - do not silently shrink or truncate.

## 8.7 Bilingual subtitle layout

For bilingual subtitles, allow: - stacked language lines; - separate
blocks; - side-by-side blocks where space permits; - profile-specific
choice.

Do not assume that a bilingual layout that works in 16:9 will work in
9:16.

------------------------------------------------------------------------

# 9. Subject reframing and source media fitting

## 9.1 Source aspect ratio versus display bounds

An imported image/video has intrinsic dimensions. An `IllustrationFrame`
or video object has layout bounds. The source is fitted into the bounds
through a declared policy.

These properties must remain distinct: - source dimensions; - layout
bounds; - fit mode; - crop rectangle; - focal point; - transform
scale; - profile override.

## 9.2 Fit modes

- `contain`: show the full source and leave unused region;
- `cover`: fill the target region and crop overflow;
- `stretch`: distort to fill, only by explicit choice;
- `none`: use intrinsic size;
- `custom`: user-authored crop/transform.

## 9.3 Focal point

A focal point indicates the region of the source that should remain
important during crop changes.

Store: - normalized source x/y; - optional focal radius or region; -
profile-specific focal override; - optional animation.

Focal point is a guide, not automatic semantic detection.

## 9.4 Subject point

A subject anchor may be: - centre; - eye/face point where manually
indicated; - custom point; - named landmark.

Do not infer sensitive or semantic subject attributes from imagery. The
editor only needs a user-controlled point or region.

## 9.5 Manual reframing

The user should be able to: - view source bounds; - view crop bounds; -
drag the crop; - move the source within a frame; - scale; - set focal
point; - save profile override; - compare against master.

## 9.6 Animated reframing

When source framing is animated, the profile must decide whether the
animation: - scales with the new profile; - retains timing but uses
profile-specific start/end values; - is recalculated relative to the
adapted crop; - uses independent profile keyframes.

The default should preserve time and animation structure while allowing
profile-specific transform overrides. Do not blindly apply landscape
coordinates to a portrait crop.

------------------------------------------------------------------------

# 10. Responsive adaptation of materials and strokes

## 10.1 Materials are not all scaled equally

Different material elements need different policies.

Examples: - page fibres may scale with the page; - film grain may retain
output-pixel size; - a frame stroke may remain a fixed logical width; -
halftone screen frequency may scale with the illustration; - dust
particles may retain size or scale with the surface; - vignette may
adapt to the output canvas; - printed border wear follows the page.

## 10.2 Material scale policies

Support: - proportional; - fixed logical size; - fixed output-pixel
size; - source-resolution size; - page-local scale; - custom.

The selected policy should be stored on the material instance or effect
instance.

## 10.3 Stroke scaling

For vector graphic strokes, support: - scale with object; - non-scaling
stroke; - profile-specific stroke width.

A 2-unit line on a 4:3 canvas may become visually too heavy or too thin
in a 9:16 composition if its scale policy is not explicit.

## 10.4 Halftone adaptation

Halftone should provide a scale policy: - dots scale with the source; -
dots maintain physical size; - screen frequency adapts to output size.

The system should preview the dot structure at final output dimensions
to prevent moiré or disappearance.

## 10.5 Grain adaptation

Grain can be: - source-local; - composition-local; - output-local.

The profile should not silently change the selected behaviour. If output
resolution changes, the editor should make the resulting grain size
visible in preview.

## 10.6 Page edge and border effects

Page edges, edge wear and printed borders should follow the page object.
They should not be regenerated around the full output canvas unless that
is the selected material target.

------------------------------------------------------------------------

# 11. Responsive animation and timeline behaviour

## 11.1 Shared timeline, profile-specific layout

All profiles should share: - sequence duration; - shot timing; -
subtitle event timing; - scene markers; - animation timing; - transition
timing.

A profile may override animated values, but should not silently change
the narrative timing.

## 11.2 Coordinate-dependent animation

Animations that target positions or dimensions need profile-aware
evaluation.

For example: - a subject zoom may use normalized scale; - a title move
may use a profile anchor; - a subtitle fade changes opacity and is
generally independent of canvas dimensions; - a camera pan may require
profile-specific path coordinates.

## 11.3 Keyframe adaptation modes

Support: - absolute logical values; - normalized values; - anchored
values; - profile-specific keyframes; - manual override.

For a position animation, normalized or anchor-relative values may adapt
better than fixed pixel coordinates. The editor should let the user
choose and show the current mode.

## 11.4 Preserve animation timing

When creating a new profile: - duplicate the animation structure; -
retain keyframe times; - retain interpolation; - adapt spatial values
according to policy; - report any spatial target that requires manual
review.

Do not change the speed or duration of an animation simply because the
aspect ratio changed.

## 11.5 Subtitle animations

Subtitle entrance and exit timings should remain unchanged between
profiles by default.

Only layout properties such as position, size or line arrangement should
adapt unless the user explicitly changes animation timing.

## 11.6 Page camera moves

A page exploration move may require a different path in a portrait
profile. The profile may have its own path override while retaining the
same narrative start/end time.

The editor should provide a side-by-side comparison of the path in each
profile.

------------------------------------------------------------------------

# 12. Profile-specific overrides and inheritance

## 12.1 Why overrides are needed

Automatic policies cannot solve every art-direction problem. A portrait
output may need a different annotation position, a shorter calibration
strip or a newly arranged page.

Overrides allow that while retaining a single project.

## 12.2 Override model

A profile override may include: - transform; - bounds; - crop; -
visibility; - adaptation policy; - typography settings; - material
scale; - mask geometry; - animation spatial values; - z-order or
grouping where explicitly supported.

Avoid duplicating the entire object record for each profile.

## 12.3 Inheritance states

Each profile property should have one of: - inherited from master; -
inherited from object default; - profile override; - disabled/hidden; -
unresolved/broken.

The inspector should show these states.

## 12.4 Reset and detach

Provide: - reset override; - reset all overrides for object; - detach
from master; - copy layout from another profile; - compare with master.

## 12.5 Override precedence

Recommended precedence:

1. object base properties;
2. master profile layout values;
3. selected profile adaptation rules;
4. explicit selected-profile overrides;
5. animation evaluation at current time.

The precise order between animated values and profile overrides must be
property-aware. For example, a profile-specific animated position should
override the master animation's position, while a shared opacity
animation may remain common to all profiles.

Define precedence for every animated property type and test it.

## 12.6 Profile inheritance graph

Profiles may inherit from the master profile or another profile, but
avoid deep inheritance chains. A shallow model is easier to inspect and
debug.

Recommended initial rule: - all profiles inherit from the master; -
optional "copy from profile" is an explicit copy operation; - no
multi-level cascading inheritance in the first implementation.

------------------------------------------------------------------------

# 13. Automated layout suggestions

## 13.1 Suggestions, not automatic authorship

The editor may suggest: - preserve original frame ratio; - move
annotation to edge; - centre page; - crop subject around focal point; -
reduce title size; - reflow caption; - move subtitles into safe area; -
hide metadata; - shorten calibration strip.

These are suggestions. The user must accept them before the project
changes.

## 13.2 Suggestion categories

- overflow;
- collision;
- excessive empty region;
- subject crop;
- text fit;
- safe-area violation;
- frame imbalance;
- stroke/texture scale;
- missing profile override.

## 13.3 Layout diagnostics

Each warning should identify: - affected object; - profile; - current
issue; - constraints involved; - suggested fix; - whether the suggested
fix is reversible.

Do not show generic warnings such as "layout may be wrong" without a
concrete cause.

## 13.4 Collision detection

At minimum, provide bounds-based collision warnings for: - subtitle
versus title; - annotation versus frame; - page text versus
illustration; - text versus safe area; - graphic mark versus subject.

Bounds-based warnings are imperfect because visual ink bounds and
transparent regions may differ. The editor should make the warning
reviewable rather than automatically rearranging everything.

## 13.5 Negative space analysis

The editor may visualize: - occupied regions; - empty regions; - margin
balance; - frame centre; - visual axis.

Do not turn negative-space analysis into a score that automatically
optimizes every composition. The visual language relies on intentional
asymmetry.

------------------------------------------------------------------------

# 14. Multi-format preview workspace

## 14.1 Purpose

A profile system is only useful if users can review the results
together.

Provide a dedicated multi-format preview mode showing: - master
profile; - selected secondary profile; - optionally a grid of all
profiles; - profile names and dimensions; - warnings and override
status.

## 14.2 Preview modes

**Single profile** - focus on one composition at a time.

**Side-by-side** - compare two formats at the same timeline time.

**Grid** - inspect all profile outputs simultaneously.

**Timeline comparison** - compare the same time across profiles while
playback advances.

**Before/after adaptation** - compare master profile with the adapted
profile.

## 14.3 Shared playhead

All previews must share one playhead. Scrubbing one profile should
update all others.

This is necessary to verify: - subtitle continuity; - shot framing; -
animation; - transitions; - profile-specific crop.

## 14.4 Selection synchronisation

Selecting an object in one profile should identify the same object in
other profiles. Profile-specific bounds and overrides should be visible.

## 14.5 Override indicators

Each object should be able to show: - inherited; - adapted
automatically; - manually overridden; - hidden; - warning.

Use unobtrusive indicators. Do not fill the preview canvas with debug
badges.

## 14.6 Preview quality and scaling

Different previews may render at different display sizes, but the layout
calculations should use the actual profile dimensions.

A small visual thumbnail must not become the layout coordinate system.

------------------------------------------------------------------------

# 15. Export and profile validation

## 15.1 Export profile selection

The export dialog should allow: - one profile; - selected profiles; -
all profiles; - custom one-off output.

It should show: - output dimensions; - aspect ratio; - frame rate; -
duration; - codec/container options supported by the export pipeline; -
profile warnings; - missing assets/fonts.

Codec specifics belong to the rendering/export chapter, but the profile
must pass its dimensions and layout state into that pipeline.

## 15.2 Validation before export

For each selected profile: - resolve all object bounds; - detect objects
outside canvas; - detect text overflow; - check safe-area warnings; -
validate frame/page constraints; - validate source media fit; - validate
missing anchors; - detect missing assets/fonts; - identify unsupported
effects; - confirm profile-specific animations.

The exporter should not silently proceed with broken dependencies.

## 15.3 Warning severity

Use clear severity: - **Error:** output cannot be rendered correctly. -
**Warning:** likely unintended visual issue requiring review. -
**Information:** adaptation or override that the user may wish to
inspect.

The user may be allowed to proceed through warnings, but not through
unresolved fatal errors.

## 15.4 Batch export

Batch export should: - preserve profile names; - create one output per
profile; - report failures per profile; - avoid stopping all outputs
because one profile has a recoverable layout warning; - preserve the
exact profile settings used for each output.

Do not create separate duplicate project documents for batch export.

## 15.5 Export snapshots

For reproducibility, record: - project version; - profile ID; - profile
dimensions; - profile overrides; - renderer version; - source asset
references; - font dependency state; - output settings; - export time; -
warnings accepted.

This is an export record, not a duplicate editable project.

------------------------------------------------------------------------

# 16. Data model and serialization

## 16.1 Output profile schema

Conceptual example:

``` json
{
  "id": "profile_vertical",
  "name": "Vertical 9:16",
  "width": 1080,
  "height": 1920,
  "pixelAspectRatio": 1,
  "safeAreas": {
    "title": { "top": 0.06, "right": 0.06, "bottom": 0.06, "left": 0.06 },
    "subtitle": { "top": 0.1, "right": 0.07, "bottom": 0.12, "left": 0.07 }
  },
  "adaptation": {
    "defaultPolicy": "manual"
  },
  "overrides": {
    "object_footage": {
      "policy": "reframe",
      "focalPoint": { "x": 0.52, "y": 0.38 },
      "crop": { "x": 0.2, "y": 0, "width": 0.6, "height": 1 }
    },
    "object_annotation": {
      "policy": "edge-anchored",
      "anchor": "top-left",
      "position": { "x": 0.06, "y": 0.12 }
    }
  }
}
```

The values are illustrative. The implementation should use the canonical
object and coordinate conventions defined in Chapter 02.

## 16.2 Per-object adaptation schema

A native object may declare its default adaptation:

``` json
{
  "responsive": {
    "defaultPolicy": "fixed-size",
    "referenceProfileId": "profile_4x3",
    "anchor": {
      "type": "frame",
      "targetId": "archive_frame",
      "point": "left-center"
    },
    "offset": {
      "x": -24,
      "y": 0,
      "unit": "logical"
    },
    "sizePolicy": "fixed-logical"
  }
}
```

## 16.3 Profile override storage

Overrides should be keyed by stable profile and object IDs. Removing a
profile should not damage the master object.

When duplicating a profile, copy the override map and assign a new
profile ID.

## 16.4 Migration

When profile schemas change: - preserve dimensions; - preserve profile
IDs; - migrate known policies; - retain unknown override data where
safe; - report unsupported policies; - avoid resetting manual layouts.

------------------------------------------------------------------------

# 17. Responsive composition presets

The editor should include a small set of starting profiles that
demonstrate different adaptation strategies.

## 17.1 `Archive — Preserve 4:3 Window`

Purpose: - keep the central technical frame at 4:3; - use additional
widescreen/vertical space as negative space or annotation region.

Rules: - preserve frame ratio; - centre or anchor frame by profile; -
keep frame stroke policy explicit; - reframe footage independently; -
reposition or hide calibration elements as needed.

## 17.2 `Archive — Expand Frame`

Purpose: - expand the technical frame to occupy a different canvas
ratio.

Rules: - outer frame adapts to output canvas; - inner aperture may
remain fixed-ratio; - subject is reframed, never stretched; -
annotations are independently anchored; - border and marker scale are
reviewed.

## 17.3 `Archive — Portrait Composition`

Purpose: - create a deliberate 9:16 layout.

Rules: - vertical frame or smaller preserved 4:3 window; - subject
reframe; - annotation reposition; - calibration marks move to suitable
edges; - subtitle safe area updated; - hatching strip placed
deliberately; - no automatic rotation of text.

## 17.4 `Printed Memory — Page on Canvas`

Purpose: - place a preserved page inside another canvas.

Rules: - page ratio retained; - paper and page border remain
page-local; - children follow page; - canvas may contain negative
space; - subtitle or technical annotation may remain composition-local.

## 17.5 `Printed Memory — Reflowed Page`

Purpose: - create a new page layout for a new ratio.

Rules: - new page bounds; - text reflow or manual line breaks; -
illustration frames adapted independently; - page margins
re-evaluated; - borders follow the new page; - requires review before
export.

## 17.6 `Subtitle-led Vertical`

Purpose: - produce vertical output while preserving narrative subtitle
hierarchy.

Rules: - subtitle safe area uses vertical profile; - text size and line
breaks are profile-specific; - image reframing prioritizes subject; -
title and subtitle are separate objects; - subtitle timing remains
identical to master; - scene timing is unchanged.

------------------------------------------------------------------------

# 18. Implementation sequence

Implement in dependency order.

## R1 --- Profile data model

Deliver: - profile registry; - dimensions; - master profile; - profile
IDs; - save/load; - profile-specific override container.

Acceptance: - create, rename, duplicate and delete profiles; - profile
state survives save/load; - master composition content remains shared.

## R2 --- Canonical coordinates and adaptation policies

Deliver: - normalized/logical mapping; - proportional; - fixed-size; -
edge/corner/centre anchors; - frame-relative; - page-relative; -
manual; - hidden.

Acceptance: - objects behave predictably across profiles; - transforms
remain non-destructive; - anchor references survive save/load.

## R3 --- Safe areas and layout guides

Deliver: - title/subtitle/content safe areas; - margins; - anchor
guides; - canvas and frame guides; - editor-only guide visibility.

Acceptance: - guides do not render by default; - profile safe areas
remain independent; - subtitles can anchor to their safe area.

## R4 --- Technical Archive adaptation

Deliver: - ArchiveFrame ratio policy; - independent subject crop; -
annotation anchors; - calibration mark adaptation; - hatching policy; -
profile-specific overrides.

Acceptance: - subject can be reframed without changing frame; - 4:3
frame can remain inside 16:9; - portrait layout can be manually
composed.

## R5 --- Printed Memory adaptation

Deliver: - page preserve/fit/reflow/manual; - page-local child
coordinates; - illustration crop policies; - border/paper behaviour; -
page text adaptation.

Acceptance: - paper texture follows page; - page ratio is preserved
unless changed deliberately; - reflow reports overflow and collisions.

## R6 --- Typography and subtitle adaptation

Deliver: - fixed/proportional text size; - anchors; - reflow; - subtitle
safe areas; - profile-specific line breaks; - font and material scaling.

Acceptance: - writing mode is preserved; - subtitle timing is
unchanged; - overflow is reported; - no text is silently truncated.

## R7 --- Animation adaptation

Deliver: - normalized and anchored position animation; -
profile-specific spatial overrides; - preserved timing; - camera path
adaptation; - profile-specific subject framing.

Acceptance: - all profiles share the same timeline; - spatial animations
adapt without timing drift; - frame and subject motion remain
independent.

## R8 --- Multi-format preview

Deliver: - side-by-side; - grid; - shared playhead; - synchronized
selection; - profile warnings; - override indicators.

Acceptance: - same time visible across profiles; - differences are
inspectable; - profile-specific edits remain isolated.

## R9 --- Validation and batch export integration

Deliver: - layout validation; - warning severity; - profile selection; -
export snapshot; - per-profile result reporting.

Acceptance: - unresolved errors block invalid output; - warnings are
reviewable; - batch output uses the selected profile states.

------------------------------------------------------------------------

# 19. Testing and verification

## 19.1 Test dimensions

At minimum, test: - 960 × 720; - 1280 × 960; - 1920 × 1080; - 1080 ×
1920; - 1080 × 1080; - one non-standard custom ratio.

## 19.2 Object adaptation tests

Test each policy: - proportional; - fixed-size; - edge-anchored; -
corner-anchored; - centre-anchored; - frame-relative; - page-relative; -
subject-relative; - reflow; - reframe; - manual; - hidden.

## 19.3 Technical Archive regression set

Use a fixed composition containing: - near-black background; -
ArchiveFrame; - central subject; - left vertical Japanese annotation; -
calibration strip; - right-side marks; - hatching pattern; - optional
subtitle.

Verify every profile.

## 19.4 Printed Memory regression set

Use a fixed composition containing: - warm paper; - PrintedPage; -
printed border; - illustration frame; - vertical page text; - caption; -
paper fibres; - halftone illustration.

Verify: - preserve page; - fit page; - reflow page; - manual page.

## 19.5 Subtitle regression set

Include: - one-line Japanese subtitle; - multi-line Japanese subtitle; -
bilingual subtitle; - subtitle crossing a shot cut; - long text; -
subtitle near safe-area boundary; - vertical editorial text that is not
a subtitle.

Verify that timing remains identical across profiles.

## 19.6 Animation regression set

Test: - slow zoom; - pan; - subject framing shift; - subtitle fade; -
vertical column reveal; - persistent subtitle across cut; - page camera
movement; - profile-specific crop keyframes.

## 19.7 Round-trip test

``` text
Create master composition
    -> create output profiles
    -> set adaptation policies
    -> add profile overrides
    -> save
    -> close/reopen
    -> compare all profiles
    -> edit one profile
    -> verify master and other profiles
    -> export selected profiles
```

The master and unrelated profiles must remain unchanged when one profile
is edited.

------------------------------------------------------------------------

# 20. Failure patterns and corrections

  -----------------------------------------------------------------------
  Failure                 Likely cause            Correction
  ----------------------- ----------------------- -----------------------
  Entire composition      Global scaling used as  Use per-object policies
  stretches               the only adaptation     and anchors
                          method

  4:3 frame becomes too   Frame ratio not         Preserve frame ratio or
  wide                    preserved               use a manual override

  Subject is cropped      No focal point or       Add reframe controls
  incorrectly             profile-specific crop   and profile focal point

  Japanese annotation     Writing mode treated as Preserve vertical
  rotates                 a transform             typesetting and
                                                  reposition
                                                  independently

  Border becomes too      Stroke scale policy is  Choose fixed or
  thick                   implicit                proportional stroke
                                                  behaviour

  Paper fibres slide      Texture uses canvas     Use page-local
                          coordinates             coordinates

  Subtitle moves outside  Fixed canvas            Anchor to profile
  safe area               coordinates used        subtitle safe area

  Text shrinks            Automatic fit-to-box    Use overflow warning
  unexpectedly                                    and explicit fitting

  Page becomes stretched  Page fill uses          Preserve page ratio
                          non-uniform scaling

  Widescreen has awkward  No composition review   Offer preserve-frame
  empty space             or alternative layout   and expand-frame
                                                  suggestions

  Vertical composition    No deliberate portrait  Create a
  looks like cropped      layout                  profile-specific
  landscape                                       composition arrangement

  Animation shifts at     Pixel keyframes copied  Use normalized/anchored
  profile change          directly                values or profile
                                                  overrides

  One profile edit        Overrides mutate shared Separate profile
  changes every profile   base properties         override data

Guides appear in export Editor guides included  Keep guides editor-only
                          in render graph         by default
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 21. Chapter 06 acceptance contract

### Profile system

- [ ] One composition can contain multiple output profiles.
- [ ] Profiles have stable IDs independent of dimensions.
- [ ] A master profile is identified.
- [ ] Duplicating a profile copies overrides without duplicating
    source objects.
- [ ] Profile state survives save/load.

### Coordinate and adaptation system

- [ ] Logical and output coordinates are distinct.
- [ ] Proportional, fixed, anchor, frame-relative, page-relative,
    subject-relative, reflow, reframe, manual and hidden policies exist.
- [ ] Constraint relationships are inspectable.
- [ ] Cyclic anchors are detected.
- [ ] Profile overrides are explicit.

### Technical Archive

- [ ] Frame ratio can be preserved.
- [ ] Subject crop is independent of frame.
- [ ] Annotation writing mode is preserved.
- [ ] Calibration marks and hatching have independent policies.
- [ ] Portrait adaptation can be art-directed.

### Printed Memory

- [ ] Page ratio can be preserved.
- [ ] Page-local objects stay attached to the page.
- [ ] Paper texture follows the selected coordinate space.
- [ ] Illustration crop is independent of page geometry.
- [ ] Reflow is deliberate and reports overflow.

### Typography and subtitles

- [ ] Text adaptation is per object.
- [ ] Japanese writing mode remains unchanged.
- [ ] Text overflow is reported.
- [ ] Subtitle timing is identical across profiles.
- [ ] Subtitle placement can use profile safe areas.
- [ ] Profile-specific line breaks and positions are supported.

### Animation

- [ ] Timeline timing is shared across profiles.
- [ ] Spatial animation can use normalized or anchored coordinates.
- [ ] Profile-specific spatial overrides are supported.
- [ ] Subject and frame animation remain independent.
- [ ] Preview uses the selected profile's adapted values.

### Preview and export

- [ ] Side-by-side and grid preview exist.
- [ ] All previews share a playhead.
- [ ] Object selection is synchronized.
- [ ] Layout warnings identify specific objects and profiles.
- [ ] Export validates selected profiles.
- [ ] Export records the profile state used.

------------------------------------------------------------------------

# 22. Chapter 06 summary and handoff to Chapter 07

Chapter 06 defines responsive composition as a system of explicit
relationships and profile-specific layout rules.

The editor should not treat a new aspect ratio as a request to resize
the entire image. It should understand that: - a technical frame may
retain its 4:3 shape inside a widescreen canvas; - a vertical Japanese
annotation may remain vertical but move to another edge; - a page may
preserve its own ratio within a larger composition; - a subtitle may
remain anchored to a profile's safe area; - a subject may need a new
crop without changing the frame; - a texture may follow a page while
film grain remains output-local; - animation timing should stay shared
while spatial paths adapt.

The most important architectural decision is the separation of **master
composition data**, **output profiles**, **adaptation policies** and
**profile-specific overrides**. This makes multiple outputs possible
without producing disconnected duplicates of the same project.

The next chapter should define editing grammar and transitions in
greater depth:

- hard cuts and their narrative role;
- shot and scene continuity;
- cross dissolves and exposure fades;
- paper and mask reveals;
- frame-preserving content changes;
- subtitle bridges;
- visual match cuts;
- page sequences;
- transition scope and handles;
- montage patterns;
- transition timing and curves;
- transition UI and test cases.

**Chapter 07 --- Transitions, Montage and Editing Grammar.**
