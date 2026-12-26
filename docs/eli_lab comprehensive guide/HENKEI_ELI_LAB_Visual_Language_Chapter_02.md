# eli_lab Visual Language

## Production Bible --- Chapter 02: Native Object Architecture, Property Contracts and Composition Data Model

**Document status:** Engineering specification\
**Version:** 1.0 --- 26 December 2026\
**Depends on:** Chapter 01 --- Visual Grammar, Materials, Composition
and Motion\
**Intended use:** Architecture and implementation guide for the eli_lab
video editor\
**Primary objective:** Define how the visual language becomes editable,
reusable, serializable and renderable native objects.

------------------------------------------------------------------------

# 0. Purpose and architectural position

Chapter 01 established the visual language: Technical Archive, Printed
Memory, their shared graphic vocabulary, material behaviours,
typography, composition rules and motion language.

This chapter defines the object system that makes those visual decisions
editable in the video editor.

The central requirement is:

> A composition must remain a structured document made from native
> objects, not become a flattened image when a preset is applied.

A user must be able to create a Technical Archive composition, reopen it
later, select the outer frame, change its roughness, edit the Japanese
annotation, replace the footage, adjust the waveform, change the paper
or film material, and render again without reconstructing the
composition.

The architecture therefore needs to preserve:

- object identity;
- parent/child relationships;
- layer order;
- source asset references;
- local and global transforms;
- material assignments;
- effect-stack order;
- masks and clipping;
- typography content and layout;
- animation data;
- procedural seeds;
- preset provenance;
- editor-facing metadata.

This chapter specifies the document model and the contracts between
editor UI, project data, render evaluation and reusable presets. It does
not prescribe a particular programming framework. The architecture
should remain usable in a local browser-native editor and should not
depend on a hosted service or a mandatory server runtime.

## 0.1 Architectural principles

1. **Native objects first.** Every meaningful visual element should be
    represented as an object with editable properties.
2. **Non-destructive processing.** Source media must remain intact.
    Effects and material treatments are separate processing stages.
3. **Stable identity.** Objects need persistent IDs that survive
    save/load, duplication rules and preset instantiation.
4. **Explicit coordinate spaces.** A texture or mark must know whether
    it follows an object, group, composition, source or output frame.
5. **Deterministic rendering.** Procedural effects must be reproducible
    from stored parameters and seeds.
6. **Separation of content and presentation.** The data model describes
    what an object is; the UI decides how to display its controls.
7. **Separation of editor and renderer.** The same project document
    should be evaluated by the preview renderer and final renderer.
8. **Graceful degradation.** Missing fonts, assets or unsupported
    effects should be reported, not silently discarded.
9. **Preset editability.** A preset instantiates a hierarchy of native
    objects and materials.
10. **Compositional flexibility.** The system should not force every
    project into one fixed template or one fixed layer stack.

## 0.2 Normative language

The words **must**, **should** and **may** are used deliberately:

- **MUST**: required for correctness or interoperability.
- **SHOULD**: strongly recommended; deviations need a reason.
- **MAY**: optional extension.

------------------------------------------------------------------------

# 1. System overview

## 1.1 Main subsystems

The Visual Language subsystem is composed of six cooperating systems.

### A. Document model

Stores the composition, object tree, asset references, materials, masks,
animation and preset metadata.

### B. Native object registry

Defines the object types supported by the editor, their property
schemas, defaults, capabilities and validation rules.

### C. Evaluation engine

Resolves parent transforms, animation, procedural parameters,
visibility, masks and time-dependent values for a requested frame.

### D. Compositing engine

Combines rendered object outputs in the correct order using opacity,
blend modes, masks and group behaviour.

### E. Editor presentation

Provides selection, hierarchy, property inspection, direct manipulation,
object creation, grouping and preset editing.

### F. Persistence and migration

Serializes documents, validates them, preserves unknown compatible data
where possible and migrates older document versions.

## 1.2 Data flow

A recommended data flow is:

``` text
Project Document
      |
      v
Document Validator
      |
      v
Object Registry ---- Asset Registry
      |                    |
      v                    v
Scene / Object Graph   Asset Resolution
      |                    |
      +---------+----------+
                |
                v
        Time Evaluation
     (transforms, keyframes,
      behaviours, parameters)
                |
                v
        Object Render Nodes
                |
                v
        Masks and Effects
                |
                v
        Group Compositing
                |
                v
        Final Composition
                |
          +-----+------+
          |            |
          v            v
       Preview      Export
```

The diagram describes logical responsibilities, not necessarily separate
processes or threads. A small local editor may implement several stages
in one module initially, provided the boundaries remain explicit.

## 1.3 One document, multiple views

The timeline, canvas, property inspector, asset browser and preset
editor must all refer to the same underlying object identities.

Selecting an object on the canvas should select the same object in the
hierarchy. Selecting it in the hierarchy should reveal its properties.
Editing a material in the material inspector should update every object
that references that material, unless the user chooses to make the
material local or unique.

Avoid maintaining independent copies of object state in each panel. UI
state may hold selection, expanded folders and temporary interaction
state, but the document remains the source of truth for project content.

------------------------------------------------------------------------

# 2. Project document model

## 2.1 Document root

A project document should contain:

- schema version;
- project identity;
- project name;
- composition settings;
- root object or scene collection;
- asset registry;
- material registry;
- reusable styles or tokens;
- animation data where not embedded in objects;
- preset metadata where relevant;
- editor metadata that does not affect rendering.

A conceptual JSON structure:

``` json
{
  "schemaVersion": 1,
  "project": {
    "id": "project_...",
    "name": "Untitled composition"
  },
  "composition": {
    "id": "composition_main",
    "width": 960,
    "height": 720,
    "frameRate": { "numerator": 30, "denominator": 1 },
    "duration": 12,
    "background": { "type": "solid", "color": "#080808" }
  },
  "assets": {},
  "materials": {},
  "objects": [],
  "editor": {
    "activeObjectId": null,
    "view": {}
  }
}
```

This is a conceptual example. The implementation may choose different
field names, but the separation of concerns should remain.

## 2.2 Composition settings

Composition properties should include:

  Property             Meaning
  -------------------- -----------------------------
  `id`                 Stable composition identity
  `width`              Logical output width
  `height`             Logical output height
  `frameRate`          Rational frame rate
  `duration`           Composition duration
  `pixelAspectRatio`   Pixel aspect ratio
  `background`         Base surface or colour
  `colorSpace`         Working/output colour space
  `safeAreas`          Optional guide regions
  `aspectProfile`      Optional responsive profile

Frame rate should be stored as a rational numerator/denominator rather
than a floating-point number alone. This avoids accumulated timing
errors for common fractional frame rates.

Duration may be stored in seconds, but timeline evaluation should use a
consistent internal time representation. Frame-index-based evaluation
should be available for deterministic video rendering.

## 2.3 Object tree

Objects should be stored in an ordered hierarchy.

An object may contain: - common properties; - type-specific
properties; - children; - transform; - appearance; - masks; - effects; -
animation; - editor metadata.

A simple object hierarchy:

``` text
Composition
├── Background
├── Technical Archive Group
│   ├── ArchiveFrame
│   ├── Footage
│   ├── FrameMask
│   ├── AnnotationText
│   ├── CalibrationMarks
│   ├── SignalVisualizer
│   └── HatchingPattern
└── Global Texture Group
    ├── FilmGrain
    └── Dust
```

The hierarchy is an ownership and transform relationship, not merely a
visual list. The editor must make it clear whether a child inherits a
parent's transform, opacity, visibility or effects.

## 2.4 Stable object IDs

Every object MUST have a unique, persistent ID within the project.

Requirements: - IDs must not depend on display names. - Renaming an
object must not change its ID. - Reordering an object must not change
its ID. - Saving and reopening must preserve IDs. - Duplicating an
object must generate a new ID for the duplicate. - Copy/paste into the
same document must avoid collisions. - Preset instantiation must
generate new IDs for instantiated objects while retaining internal
references. - Linked instances, if supported later, must distinguish
instance identity from source-definition identity.

A UUID or similarly collision-resistant identifier is appropriate.
Human-readable prefixes may be used for debugging, but must not be the
sole uniqueness mechanism.

## 2.5 Object names and labels

Every object should have: - `id`: stable identity; - `type`: registered
type identifier; - `name`: user-editable label; - `enabled`: whether it
participates in evaluation; - `visible`: whether it is composited; -
`locked`: whether direct editing is prevented; - `children`: ordered
child list, where applicable.

The `name` is for the user. The `type` is for the system. They must not
be conflated.

## 2.6 Z-order and child ordering

Within a parent, child array order should define compositing order. The
exact convention---first is backmost or first is topmost---must be
chosen once and documented consistently.

The UI should show the same order as the renderer. Reordering must not
mutate object IDs or references.

Do not use numeric z-index values as the only source of truth if a
stable ordered child list can represent the same information. Numeric
values can become difficult to maintain after repeated reordering.

------------------------------------------------------------------------

# 3. Common object contract

All native objects should share a common contract. Type-specific fields
extend it.

## 3.1 Common properties

  Property      Type      Purpose
  ------------- --------- ------------------------------------
  `id`          string    Persistent identity
  `type`        string    Registry type
  `name`        string    User-facing label
  `enabled`     boolean   Evaluation switch
  `visible`     boolean   Compositing visibility
  `locked`      boolean   Direct-edit protection
  `transform`   object    Position, scale, rotation, anchor
  `opacity`     number    Object opacity
  `blendMode`   enum      Compositing operation
  `children`    array     Ordered child objects
  `masks`       array     Attached masks
  `effects`     array     Ordered non-destructive processing
  `animation`   object    Keyframes and behaviours
  `editor`      object    Non-rendering editor metadata

A type may declare some properties unsupported. For example, a purely
structural container may not have its own source media. Unsupported
properties should not be silently accepted and ignored.

## 3.2 Transform contract

The common transform should contain:

``` json
{
  "position": { "x": 0, "y": 0 },
  "scale": { "x": 1, "y": 1 },
  "rotation": 0,
  "anchor": { "x": 0.5, "y": 0.5 },
  "skew": { "x": 0, "y": 0 }
}
```

Definitions: - `position`: object origin in its parent coordinate
space; - `scale`: independent horizontal and vertical scale; -
`rotation`: rotation around the anchor; - `anchor`: normalized pivot
location relative to the object's local bounds; - `skew`: optional
horizontal and vertical skew.

The editor should expose width and height where the object has intrinsic
bounds, but should avoid storing redundant values that can disagree with
scale and source dimensions.

For objects with intrinsic dimensions, the system should distinguish: -
intrinsic size; - layout bounds; - transform scale; - visible crop.

These are different concepts.

## 3.3 Bounds contract

Every renderable object should expose a bounds result:

``` text
getIntrinsicBounds()
getLocalBounds()
getWorldBounds()
getVisibleBounds()
```

The conceptual meanings:

- **Intrinsic bounds:** natural size of the source or generated
    object.
- **Local bounds:** bounds in the object's own coordinate system.
- **World bounds:** bounds after parent and object transforms.
- **Visible bounds:** bounds after crop, mask and clipping.

Not every object has intrinsic dimensions. A line, waveform or
procedural pattern may derive bounds from its own parameters.

Bounds should be calculated through a shared geometry service.
Individual tools should not invent their own inconsistent boundary
calculations.

## 3.4 Appearance contract

Common appearance properties: - fill; - stroke; - opacity; - blend
mode; - optional material reference; - optional local overrides.

The editor should distinguish: - an object's geometric stroke; - a
material applied to the object; - an effect that changes its rendered
output.

For example, an `ArchiveFrame` can have a white stroke, reference a
rough-ink material and use a subtle edge variation effect. Those are
separate concepts.

## 3.5 Effects contract

Effects should be an ordered list. Each effect should have: - stable
effect ID; - effect type; - enabled state; - parameters; - blend or
compositing behaviour if applicable; - optional mask; - editor metadata.

Effect order matters. A photocopy threshold before grain differs from
grain before threshold. The UI must show the order and support
reordering.

## 3.6 Animation contract

Animation should support: - keyframed values; - interpolation type; -
easing; - hold/step behaviour; - optional procedural behaviour; -
enabled state; - start and end time; - deterministic seed where random
behaviour is used.

Static objects should not require animation data. Absence of animation
means the object remains at its authored values.

------------------------------------------------------------------------

# 4. Coordinate spaces and transform evaluation

This section is critical. Incorrect coordinate-space handling is one of
the fastest ways to make an editor feel unreliable.

## 4.1 Required coordinate spaces

The system should distinguish at least five spaces.

### Object-local space

Coordinates relative to the object's own origin and bounds.

Examples: - the internal points of a hand-drawn frame; - a text glyph
layout; - a paper fibre texture attached to a page; - the waveform
points inside a signal object.

### Parent-local space

Coordinates relative to the immediate parent object or group.

Examples: - a title inside a page; - calibration marks inside an
ArchiveFrame assembly; - an illustration slot inside a PrintedPage.

### Composition space

Coordinates relative to the overall project canvas.

Examples: - a full-frame overlay; - a composition-fixed dust texture; -
a title placed relative to the full output frame.

### Source space

Coordinates relative to the original source asset before its transform
and crop.

Examples: - a mask attached to the source image; - a texture treatment
that follows source pixels; - a source-relative annotation or tracking
point.

### Output/frame space

Coordinates relative to the final rasterized output frame.

Examples: - final output grain; - output-safe-area guides; - a final
compositing treatment applied after scene composition.

## 4.2 Coordinate-space declaration

Every spatial material, mask and effect that depends on coordinates
should declare its space explicitly.

Suggested enum:

``` text
object
parent
composition
source
output
```

Do not infer coordinate space from the object's current parent.
Reparenting should not silently change whether a paper texture moves
with the paper.

## 4.3 Transform hierarchy

A child object's world transform is the composition of its parent
transforms and its own local transform.

Conceptually:

``` text
WorldTransform(child) =
    WorldTransform(parent) × LocalTransform(child)
```

The implementation should use a consistent matrix representation and a
consistent multiplication order. The editor's direct manipulation tools,
bounds service and renderer must use the same convention.

## 4.4 Anchor and pivot behaviour

The anchor determines the pivot for rotation and scaling. It should be
stored in normalized local coordinates where possible.

Examples: - centre: `(0.5, 0.5)`; - top-left: `(0, 0)`; - bottom-centre:
`(0.5, 1)`.

The editor should provide common anchor presets and direct anchor
editing.

Changing the anchor should not unexpectedly move the object on screen.
The transform system should preserve the visible position when the pivot
changes, unless the user explicitly chooses a pivot-changing mode that
moves the object.

## 4.5 Intrinsic size versus layout size

An imported image may have an intrinsic size of 1920 × 1080, but be
placed in a 400 × 300 frame. Those values should not be conflated.

Store or derive: - intrinsic source dimensions; - display/layout
dimensions; - crop rectangle; - transform scale; - aspect-ratio policy.

For a generated vector object, intrinsic dimensions may be derived from
its geometry or explicit design bounds.

## 4.6 Aspect-ratio policies

Objects with source media should declare a fit policy:

- `contain`: fit inside bounds without cropping;
- `cover`: fill bounds and crop overflow;
- `stretch`: independently scale axes;
- `none`: preserve intrinsic size;
- `custom`: use an explicit crop/transform.

The default for photographic or illustrated assets should generally
preserve aspect ratio. `stretch` should require an explicit user choice.

## 4.7 Bounds and hit testing

Hit testing should use the same geometry and transform data as
rendering.

Support: - geometric bounds; - alpha-aware bounds where practical; -
stroke-aware bounds; - mask-aware visible bounds; - selectable handles
independent of visual bounds.

An object with a transparent source image may have a large file
rectangle but a much smaller visible subject. The editor should allow
the user to choose between source rectangle selection and
visible-content selection.

## 4.8 Reparenting

When moving an object to a different parent, the editor should offer or
define a consistent behaviour:

- preserve world transform;
- preserve local transform.

The default for a user-initiated drag into a group should usually
preserve the visible world position. The operation should be undoable
and should not alter the source asset.

------------------------------------------------------------------------

# 5. Object type specifications

This section defines the initial native object family. These are
implementation contracts, not fixed visual templates.

## 5.1 `ArchiveFrame`

### Responsibility

Creates the main technical frame assembly used by Technical Archive
compositions.

### Core properties

  Property           Type                        Description
  ------------------ --------------------------- -------------------------------
  `bounds`           rectangle                   Outer frame bounds
  `inset`            number or per-edge values   Inner frame offset
  `strokeColor`      colour                      Frame line colour
  `strokeWidth`      number                      Main line width
  `secondaryFrame`   object                      Optional inner frame
  `cornerStyle`      enum                        Square, rough, broken, custom
  `edgeStyle`        enum                        Geometric or hand-worked
  `roughness`        number                      Edge variation amount
  `roughnessScale`   number                      Variation frequency
  `seed`             integer                     Stable procedural seed
  `opacity`          number                      Frame opacity

### Behaviour

- The frame defines geometry, not footage.
- It may contain child objects such as marks and annotations.
- The inner frame is independently configurable.
- Roughness is deterministic.
- Resizing the frame should update its bounds without flattening its
    geometry.
- Frame stroke thickness should have a clear scaling policy: scale
    with object, remain composition-relative, or use a selectable mode.

### Editor controls

- outer bounds handles;
- inset handles;
- stroke width;
- secondary-frame toggle;
- edge-style selector;
- roughness and seed;
- colour and opacity;
- alignment and snapping.

### Validation

- bounds must have non-negative dimensions;
- stroke width must be non-negative;
- roughness must be clamped to a documented range;
- seed must be serializable;
- invalid inset values should be clamped or reported.

## 5.2 `PrintedBorder`

### Responsibility

Represents a border that behaves like printed ink on a page or
reproduced image.

### Properties

- bounds;
- border thickness;
- ink colour;
- ink density;
- edge softness;
- spread;
- wear amount;
- per-edge variation;
- corner wear;
- registration offset;
- seed;
- optional paper interaction.

### Difference from `ArchiveFrame`

`PrintedBorder` should emphasize ink and surface interaction.
`ArchiveFrame` should emphasize technical geometry and measurement
structure.

## 5.3 `CalibrationMarks`

### Responsibility

Generates repeated technical symbols such as ticks, crosses and
registration marks.

### Properties

- symbol type;
- count;
- spacing;
- direction;
- origin;
- line length;
- stroke width;
- colour;
- opacity;
- rotation;
- jitter amount;
- seed;
- clipping bounds;
- optional per-item variation.

### Behaviour

A pattern is a single editable object. Individual marks may optionally
be expanded into independent child objects. Expanding should preserve
their appearance and generate stable IDs.

### Editor controls

- drag pattern origin;
- drag endpoint or spacing handle;
- count field;
- direction control;
- symbol picker;
- variation controls;
- expand-to-objects command.

## 5.4 `HatchingPattern`

### Responsibility

Creates repeating diagonal or otherwise patterned line groups.

### Properties

- bounds;
- angle;
- spacing;
- line length;
- stroke width;
- colour;
- opacity;
- endpoint style;
- clipping mode;
- irregular spacing;
- roughness;
- seed.

### Behaviour

The pattern should be clipped to its own bounds. Resizing should
regenerate the pattern deterministically. The pattern should support
composition-relative and object-relative scaling.

## 5.5 `SignalVisualizer`

### Responsibility

Displays an authored or audio-derived waveform/signal graphic.

### Source modes

- static vector;
- audio amplitude;
- audio waveform window;
- keyframed path;
- imported signal data.

### Properties

- bounds;
- baseline;
- amplitude;
- frequency or point density;
- line width;
- colour;
- opacity;
- smoothing;
- source reference;
- channel mode;
- time offset;
- analysis window;
- display mode;
- animation settings.

### Behaviour

The object must be useful even without an audio source. A static
authored signal should be editable as a visual shape.

Audio-reactive output should be deterministic for a given audio asset,
analysis configuration and time.

### Editor controls

- source selector;
- audio source selector;
- amplitude;
- smoothing;
- line style;
- baseline;
- time offset;
- preview analysis;
- manual override.

## 5.6 `AnnotationText`

### Responsibility

Displays editorial annotation, including Japanese vertical text.

### Properties

- text content;
- writing mode;
- direction;
- font family;
- font weight;
- font size;
- line height;
- character spacing;
- paragraph spacing;
- alignment;
- fill;
- stroke;
- text box bounds;
- overflow behaviour;
- glyph-level overrides;
- optional material/effect stack.

### Writing modes

- horizontal;
- vertical right-to-left;
- vertical left-to-right where needed;
- imported vector/image artwork.

### Behaviour

Text content and layout must remain editable. If the chosen font is
unavailable, the editor should report the missing font and use a visible
fallback without silently rewriting the font reference.

### Important distinction

Vertical typesetting is a layout mode, not a rotation transform. The
text object may still be rotated after its vertical layout is computed,
but that is a separate operation.

## 5.7 `PaperSurface`

### Responsibility

Provides a paper material for Printed Memory compositions.

### Properties

- paper preset/type;
- base colour;
- texture asset reference;
- texture scale;
- texture rotation;
- fibre amount;
- speckle amount;
- tonal variation;
- age/discoloration;
- edge wear;
- opacity;
- coordinate space;
- seed.

### Behaviour

The paper surface should be attachable to a `PrintedPage` or used as a
standalone background. Its texture coordinate space must be explicit.

A paper surface should not automatically distort every child object.
Paper interaction such as ink spread should be a separate
material/effect relationship.

## 5.8 `PrintedPage`

### Responsibility

Acts as a page-level composition container.

### Properties

- page bounds;
- paper material reference;
- margin system;
- border reference or settings;
- layout preset;
- clipping behaviour;
- page background;
- optional metadata.

### Children

- illustration frames;
- text blocks;
- captions;
- page marks;
- printed borders;
- optional page-local decorative objects.

### Behaviour

Children are positioned in page-local coordinates. Resizing the page
should preserve the selected adaptation policy for each child.

Suggested child adaptation modes: - proportional; - edge-anchored; -
fixed-size; - text-reflow; - manual.

## 5.9 `IllustrationFrame`

### Responsibility

Places a source image or video inside a controlled image region.

### Properties

- source asset ID;
- bounds;
- crop rectangle;
- fit mode;
- alignment;
- source rotation;
- corner or border treatment;
- mask reference;
- image treatment stack;
- optional colour override.

### Behaviour

Source media remains referenced, not copied into a flattened page.
Replacing the source should preserve the frame's bounds and treatment
settings unless the user chooses to reset them.

## 5.10 `FrameMask`

### Responsibility

Defines a clipping or matte region for footage, illustrations or other
objects.

### Mask modes

- rectangle;
- rounded rectangle;
- ellipse;
- polygon;
- path;
- imported alpha;
- luminance;
- text-derived mask.

### Properties

- geometry/source;
- coordinate space;
- inversion;
- feather;
- expansion/contraction;
- opacity;
- transform;
- animated path where supported.

Masks should be reusable where safe, but linked-mask behaviour must be
explicit.

## 5.11 `FilmTexture`

### Responsibility

Provides film-like surface texture, including grain, dust, scratches and
flicker.

The object may be implemented as a material group with subcomponents, or
as a texture stack with independently editable modules.

Subcomponents: - grain; - dust; - scratches; - flicker; - optional
vignette.

Each subcomponent has independent enable state and parameters.

### Properties

- affected layer/group;
- coordinate space;
- blend mode;
- opacity;
- seed;
- temporal mode;
- grain parameters;
- dust parameters;
- scratch parameters;
- flicker parameters.

### Behaviour

The texture object must not force every component to use the same
temporal behaviour. Grain can be temporal while paper fibres remain
static. Dust can drift while scratches remain fixed.

## 5.12 `PrintTreatment`

### Responsibility

Provides print reproduction treatments.

Modules: - halftone; - photocopy; - ink spread; - density variation; -
print misregistration; - optional paper interaction.

Each module should be separately enabled, ordered and parameterized.

## 5.13 `EditorialCard`

### Responsibility

Provides a reusable title, metadata or credit composition.

### Properties

- card bounds;
- surface mode;
- title text;
- secondary text;
- alignment;
- typography styles;
- border;
- material;
- optional metadata rows;
- padding;
- layout preset.

It should be composed from native text and shape objects internally or
expose equivalent editable child objects. A flattened title-card image
should not be the default representation.

## 5.14 `TextBlock` and `SubtitleBlock`

`TextBlock` is static or composition-relative text. `SubtitleBlock` is
time-based and has in/out timing.

A subtitle should not inherit page-local positioning unless it is
intentionally embedded in a page composition.

------------------------------------------------------------------------

# 6. Asset references and source preservation

## 6.1 Asset registry

The project should maintain a registry of source assets. Objects refer
to assets by stable ID rather than embedding file paths in every
property.

An asset record should include: - asset ID; - source URI or
project-relative path; - media type; - original filename; - intrinsic
width and height where applicable; - duration and frame rate for
video; - alpha availability; - colour profile metadata where
available; - import metadata; - optional thumbnail/cache references; -
missing/offline status.

## 6.2 Source asset versus placed instance

An asset is a source. An object such as `IllustrationFrame` or a footage
layer is an instance of that source in a composition.

One asset may be used by many objects. Changing the source file should
have an explicit relink/update workflow and must not unexpectedly reset
per-instance crop or treatment.

## 6.3 Replacing media

When replacing a source: - preserve object ID; - preserve transform; -
preserve crop if compatible; - preserve masks where possible; - preserve
effects; - preserve animation; - update intrinsic dimensions; -
recalculate bounds; - report incompatible properties.

If the new asset has a different aspect ratio, the editor should ask or
apply a clearly defined fit policy. It should not silently stretch the
image.

## 6.4 Missing assets

A missing asset should remain represented in the document. The editor
should show: - missing asset name; - expected path or URI; - media
type; - objects that reference it; - relink action.

Do not delete objects or replace missing media with blank data during
load.

## 6.5 Embedded versus linked assets

The editor may support: - project-relative linked assets; - embedded
assets; - external references.

The project format should record the mode explicitly. If the target
editor is local-first, project portability should be a major concern. A
project package or collect-assets operation can be added later, but the
object model should not assume all files are embedded.

------------------------------------------------------------------------

# 7. Masks, clipping and compositing

## 7.1 Mask attachment modes

A mask can be: - attached to one object; - shared by multiple objects; -
applied to a group; - used as a track matte.

The UI should clearly show the mask's owner and affected objects.

## 7.2 Mask coordinate spaces

A mask should declare whether it follows: - source; - object; -
parent; - composition; - output.

A source-space mask should remain attached to the source pixels when the
image is transformed. A composition-space mask should remain fixed on
the canvas.

## 7.3 Compositing order

A typical object pipeline:

``` text
Source / Geometry
      |
      v
Intrinsic Transform
      |
      v
Source-Space Effects
      |
      v
Crop and Mask
      |
      v
Object / Parent Transform
      |
      v
Object-Space Effects
      |
      v
Opacity and Blend
      |
      v
Parent / Group Compositing
```

The exact pipeline can differ for vector and raster objects, but the
effect stages must be explicit. The editor should indicate whether an
effect operates before or after a transform.

## 7.4 Group compositing

A group may composite its children into an intermediate surface before
applying group opacity or blend mode. This differs from applying opacity
independently to every child.

Support and document at least: - pass-through group; - isolated group; -
group opacity; - group blend mode; - group mask; - group effects.

Do not make these modes indistinguishable in the UI.

## 7.5 Blend mode inheritance

A child should not inherit a parent's blend mode unless the group mode
explicitly defines that behaviour. Group blending should be evaluated at
the group boundary.

------------------------------------------------------------------------

# 8. Property schema and validation

## 8.1 Schema-driven inspector

Each object type should register: - type ID; - display name; -
category; - icon or UI symbol; - default factory; - property schema; -
validation function; - renderer capability; - bounds capability; -
supported masks; - supported effects; - inspector grouping metadata.

The property inspector should be generated from the schema where
practical, but complex controls may use custom UI components.

This avoids maintaining a separate, inconsistent property definition in
every inspector panel.

## 8.2 Property metadata

A property definition should be able to declare: - label; -
description; - data type; - default value; - minimum/maximum; - unit; -
step; - enum options; - whether animatable; - whether keyframeable; -
whether exposed in quick controls; - whether advanced; - whether
read-only; - visibility conditions; - validation.

## 8.3 Units

Use explicit units for: - pixels; - degrees; - seconds; - frames; -
normalized values; - percentages; - colour values.

Avoid storing ambiguous numbers where one module assumes pixels and
another assumes normalized coordinates.

## 8.4 Validation levels

Validation should occur at three levels:

**Document validation** - schema version; - IDs; - object tree
integrity; - references; - required fields.

**Object validation** - type-specific property ranges; - required source
references; - bounds; - supported feature combinations.

**Render validation** - available renderer; - available fonts; -
available assets; - supported blend modes; - valid effect order; -
output constraints.

The editor should distinguish a warning from a fatal error. A missing
font may permit preview with fallback; a corrupt document structure may
prevent safe editing.

## 8.5 Unknown properties and forward compatibility

When loading a document with properties unknown to the current editor
version: - preserve unknown data where possible; - do not silently
delete it on save; - mark unsupported objects or effects; - provide a
clear warning; - avoid pretending that the result is fully editable if
it is not.

This is important for a living project format and future chapters of the
Visual Language system.

------------------------------------------------------------------------

# 9. Animation and evaluated properties

## 9.1 Static base values

Every animatable property has a base value. If no keyframes or
behaviours affect it, the base value is used.

## 9.2 Keyframes

A keyframe should store: - time; - value; - interpolation; - easing or
control handles; - optional hold state.

Time should be represented consistently. The implementation may store
frame indices, rational time or high-precision seconds, but conversion
must be deterministic.

## 9.3 Animation targets

Animation should address properties through stable paths or property
IDs, not UI labels.

Examples: - `transform.position.x`; - `transform.scale.x`; -
`opacity`; - `roughness`; - `waveform.amplitude`; -
`paperSurface.fibreAmount`.

Property paths should remain stable across UI label changes.

## 9.4 Procedural behaviours

A behaviour is a reusable rule that modifies one or more evaluated
properties over time.

Examples: - slow zoom; - flicker; - waveform pulse; - dust drift; -
subtle frame wobble.

A behaviour should declare: - behaviour type; - target property or
object; - parameters; - start/end time; - seed; - blend/override mode; -
enabled state.

## 9.5 Precedence

A clear precedence model is required. Recommended order:

1. base property value;
2. keyframe evaluation;
3. procedural behaviour;
4. explicit user override or automation layer, if supported.

If multiple behaviours affect the same property, the editor must define
whether they add, multiply, replace or blend. The UI should show
conflicts.

## 9.6 Audio-linked properties

Audio-reactive properties should be driven through an analysis result or
envelope, not by repeatedly decoding the full audio source for every
visual object.

A shared audio-analysis cache can provide: - amplitude envelope; - peak
envelope; - frequency bands; - onset/transient events; - waveform
samples.

The signal object can consume those values while other objects may use
the same analysis to drive opacity, scale or displacement.

------------------------------------------------------------------------

# 10. Preset and reusable assembly architecture

## 10.1 Preset definition

A preset is a serialized object hierarchy with: - preset ID; - name; -
description; - version; - category; - preview image; - required
assets/fonts; - default parameters; - object tree; - exposed controls; -
adaptation rules.

## 10.2 Preset instantiation

When a preset is added to a composition: - generate new object IDs; -
remap internal references; - preserve hierarchy; - preserve material
links within the instance; - resolve external asset references; - apply
composition adaptation; - expose designated parameters.

A preset should not share object IDs with its source definition.

## 10.3 Exposed parameters

A preset may expose a small number of controls: - frame colour; -
annotation text; - annotation colour; - subject slot; - paper type; -
grain amount; - border roughness; - waveform visibility.

Exposed parameters are a convenience layer. They must map to real
underlying object properties. Advanced users should be able to open the
preset and edit the full hierarchy.

## 10.4 Linked instances and detached instances

If linked presets are introduced later, distinguish: - **linked
instance:** retains a connection to a reusable source definition; -
**detached instance:** becomes a fully local editable copy.

Do not implement linked instances as an invisible shared-state shortcut.
Their update and override behaviour must be explicit.

## 10.5 Saving a selection as a preset

The user should be able to select a group of objects and save it as a
preset.

The operation should: - preserve hierarchy; - include required
materials; - include or declare required assets; - record external font
dependencies; - identify exposed properties; - generate a preview; -
allow a new name and category.

------------------------------------------------------------------------

# 11. Editor UI and interaction contract

## 11.1 Hierarchy panel

The hierarchy should show: - object type; - user name; - visibility; -
lock state; - parent/child structure; - missing-source indicator; -
effect or mask indicators where useful.

It should support: - selection; - multi-selection; - reorder; -
group/ungroup; - rename; - duplicate; - delete; - lock/unlock; -
show/hide; - save selection as preset.

## 11.2 Canvas selection

The canvas should distinguish: - visual bounds; - layout bounds; -
intrinsic source bounds; - crop bounds; - mask bounds; - transform
handles.

The selected object's handles should correspond to the same geometry
used by the bounds service.

For objects inside a group, the editor should provide a clear way to
select the child without accidentally moving the group.

## 11.3 Property inspector

Recommended property groups:

1. Identity
2. Transform
3. Bounds and crop
4. Appearance
5. Material
6. Masks
7. Effects
8. Animation
9. Advanced

Not every object uses every group. The inspector should show relevant
properties and avoid empty sections.

## 11.4 Quick controls versus advanced controls

Common operations should be directly accessible: - frame colour; - line
width; - annotation content; - paper type; - grain amount; - subject
crop; - waveform visibility.

Advanced controls should remain available without overwhelming the
default inspector: - texture coordinate space; - procedural seed; -
per-edge roughness; - temporal noise mode; - effect processing stage; -
custom interpolation; - blend isolation.

## 11.5 Direct manipulation

Direct canvas interaction should support: - moving; - scaling; -
rotating; - changing frame insets; - editing pattern bounds; - adjusting
text box bounds; - moving waveform baseline; - adjusting crop; - editing
mask points where supported.

The UI should not use a separate geometry model from the renderer.

## 11.6 Undo and redo

Every document mutation should be undoable. A single drag should
normally be one undo step, not hundreds of intermediate updates.

Property edits should support sensible grouping: - continuous slider
drag = one undo transaction; - text edit = one committed transaction; -
object creation = one transaction; - preset instantiation = one
transaction; - group/ungroup = one transaction.

Undo history should preserve stable object identities where possible.

------------------------------------------------------------------------

# 12. Serialization, save/load and migration

## 12.1 Serialization requirements

The serialized document must preserve: - project and composition
settings; - object IDs and types; - hierarchy and order; - all editable
properties; - source references; - materials; - masks; - effects and
their order; - animation; - procedural seeds; - preset metadata; -
required dependency information.

Editor-only state may be stored separately or in a clearly separated
namespace.

## 12.2 Versioning

Every document must include a schema version. Object types and complex
effect modules may also have their own version fields.

A migration should: - identify the source version; - transform known
fields; - preserve data not understood by the migration where safe; -
report changes; - avoid destructive defaults; - produce a valid current
document.

## 12.3 Save safety

The editor should: - avoid partially overwriting a valid project; -
validate before saving; - provide recovery or backup behaviour where
available; - preserve the last valid state if a save fails; - report
asset and font dependency problems separately from document corruption.

## 12.4 Round-trip integrity

A core acceptance test is:

``` text
Create objects
  -> edit properties
  -> save
  -> close/reload
  -> inspect hierarchy
  -> inspect properties
  -> render
```

The result should preserve the same object identities, geometry,
materials, masks, animation and visual output within expected renderer
tolerances.

## 12.5 Preset round-trip

A second acceptance test:

``` text
Create a group
  -> save as preset
  -> instantiate preset in another composition
  -> edit child object
  -> save project
  -> reopen project
```

The instance must remain independently editable and must not mutate the
original preset definition unless the user explicitly edits the preset
source.

------------------------------------------------------------------------

# 13. Rendering and performance contracts

## 13.1 Shared evaluation

Preview and export should use the same object evaluation logic. They may
use different rendering resolutions or quality settings, but should not
use different property semantics.

## 13.2 Caching

Potential cache boundaries: - source decode; - vector geometry; - text
layout; - static material texture; - procedural texture tile; - mask; -
effect intermediate; - group composite.

Cache invalidation should be based on relevant property changes.
Changing an annotation's colour should not force a full decode of
unrelated source video.

## 13.3 Preview quality

The editor may use reduced preview quality for expensive effects, but it
must communicate when preview differs from final render.

Examples: - lower grain sampling; - reduced dust particle count; -
simplified halftone; - lower-resolution intermediate textures.

The final render should use the full configured quality.

## 13.4 Deterministic output

Given the same: - project document; - source assets; - fonts; - renderer
version; - output settings; - frame/time; - procedural seeds;

the output should be reproducible within the limits of the rendering
backend.

## 13.5 Performance safeguards

- Avoid recomputing static geometry every frame.
- Cache text layout until text or typography properties change.
- Cache procedural patterns where parameters are unchanged.
- Use bounded texture sizes.
- Avoid unbounded intermediate surfaces.
- Use dirty-region or dependency-based invalidation where practical.
- Keep source media decoding separate from visual-language object
    evaluation.
- Do not regenerate random texture placement on every UI repaint.

------------------------------------------------------------------------

# 14. Suggested object registry

A registry entry should describe an object type to the editor and
renderer.

Conceptual structure:

``` js
{
  type: "archive-frame",
  version: 1,
  label: "Archive Frame",
  category: "composition",
  capabilities: {
    transform: true,
    bounds: true,
    children: true,
    masks: true,
    animation: true
  },
  createDefault(context) {
    // Return a new object with valid defaults.
  },
  validate(object, context) {
    // Return structured errors and warnings.
  },
  getBounds(object, context) {
    // Return local geometry bounds.
  },
  evaluate(object, time, context) {
    // Resolve animated and procedural values.
  },
  render(object, evaluated, context) {
    // Produce render output.
  }
}
```

The exact code API is an implementation decision. The important
requirement is that the editor should not need hard-coded knowledge of
every object's property layout in every panel.

## 14.1 Registry capabilities

Possible capability flags: - transform; - intrinsic bounds; - generated
bounds; - children; - masks; - effects; - material; - animation; - audio
input; - text; - source asset; - vector editing; - direct manipulation.

The UI can use these capabilities to expose appropriate controls.

------------------------------------------------------------------------

# 15. Initial implementation sequence

Implement in dependency order. Avoid building all object types before
the shared contracts are stable.

## Stage 1 --- Document and identity foundation

Deliver: - project document root; - stable IDs; - ordered object
hierarchy; - common object contract; - serialization; - schema
validation; - undo/redo integration.

Acceptance: - create, rename, reorder, duplicate and delete generic
objects; - save and reopen without identity loss; - preserve unknown
metadata safely.

## Stage 2 --- Geometry and coordinate spaces

Deliver: - transform representation; - parent transform composition; -
intrinsic/local/world/visible bounds; - anchor behaviour; - aspect-ratio
policies; - hit testing; - reparenting with world-transform
preservation.

Acceptance: - nested objects render and select correctly; - moving a
parent updates children consistently; - changing anchor does not
unexpectedly shift the visible object; - masks and bounds agree with the
rendered result.

## Stage 3 --- Compositing and masks

Deliver: - opacity; - blend modes; - group isolation/pass-through; -
mask attachment; - coordinate-space declarations; - effect order.

Acceptance: - object and group opacity behave predictably; -
source-space and composition-space masks remain distinct; - save/load
preserves compositing order.

## Stage 4 --- First native objects

Implement: 1. `ArchiveFrame` 2. `PrintedBorder` 3. `CalibrationMarks` 4.
`HatchingPattern` 5. `AnnotationText` 6. `PrintedPage` 7.
`IllustrationFrame`

Acceptance: - each is independently selectable; - each exposes
meaningful properties; - each survives save/load; - each can be grouped
and reused; - bounds and direct manipulation work.

## Stage 5 --- Materials and processing

Implement: - `PaperSurface`; - `FilmTexture`; - `PrintTreatment`; -
non-destructive effect stack; - deterministic seeds; - coordinate-space
handling.

Acceptance: - texture behaves correctly when objects move; - static and
temporal noise are distinct; - changing one effect does not flatten or
destroy the source; - preview and export agree.

## Stage 6 --- Signal and animation

Implement: - `SignalVisualizer`; - keyframes; - procedural behaviours; -
audio-analysis interface; - deterministic time evaluation.

Acceptance: - static waveform works without audio; - audio-driven
waveform is repeatable; - frame-by-frame evaluation is stable; - object
animation remains editable.

## Stage 7 --- Presets and responsive adaptation

Implement: - preset serialization; - instantiation with ID remapping; -
exposed parameters; - composition adaptation; -
save-selection-as-preset.

Acceptance: - presets instantiate native objects; - instances can be
edited independently; - adaptation preserves proportions and
hierarchy; - missing dependencies are reported.

------------------------------------------------------------------------

# 16. Testing strategy

## 16.1 Unit tests

Test: - ID generation; - object defaults; - property validation; -
transform matrices; - bounds; - coordinate conversion; - mask
geometry; - seed determinism; - preset ID remapping; - serialization and
migration.

## 16.2 Integration tests

Test: - nested object rendering; - group compositing; - text inside a
page; - frame with calibration marks; - footage inside a mask; - paper
surface with illustration and text; - texture stack with multiple
coordinate spaces; - animation at fixed frame/time; - preset
instantiation and save/load.

## 16.3 Visual regression tests

Maintain representative reference compositions: - Technical Archive with
a central subject and red vertical annotation; - Technical Archive with
a small subject and dashed guide; - Printed Memory warm-paper title
page; - Printed Memory cold photocopy illustration; - Hybrid page with
technical marks.

Compare preview and export renders at fixed dimensions and fixed seeds.

Visual regression should allow controlled tolerances for renderer
changes, but differences must be reviewable.

## 16.4 Manual acceptance tests

A user should be able to: 1. create a Technical Archive preset; 2.
replace its footage; 3. edit its annotation; 4. move a calibration
strip; 5. change grain without changing paper fibres; 6. save the
composition; 7. reopen it; 8. change aspect ratio; 9. render a test; 10.
reopen the saved preset and confirm the source definition remains
unchanged.

------------------------------------------------------------------------

# 17. Risks and architectural decisions to avoid

## 17.1 Flattening presets

**Risk:** A preset is stored as one image or pre-rendered clip.

**Consequence:** No meaningful editing of text, borders, materials or
child objects.

**Decision:** Presets must instantiate native object hierarchies.

## 17.2 One generic shape object for everything

**Risk:** All frames, borders, masks and patterns become generic
rectangles with many unrelated flags.

**Consequence:** The inspector becomes confusing and semantics are lost.

**Decision:** Share geometry primitives internally, but expose
meaningful native object types.

## 17.3 Implicit coordinate spaces

**Risk:** Texture and mask behaviour changes when an object is moved or
reparented.

**Consequence:** Unpredictable composition and difficult debugging.

**Decision:** Coordinate space is explicit data.

## 17.4 Randomness without seeds

**Risk:** Preview changes every time the UI repaints.

**Consequence:** Unstable renders, visual flicker and impossible
regression tests.

**Decision:** Every procedural system supports deterministic seeds.

## 17.5 Duplicated geometry implementations

**Risk:** Selection bounds, render bounds and crop bounds disagree.

**Consequence:** Objects are difficult to select and manipulate.

**Decision:** Use a shared geometry and bounds service.

## 17.6 Effects that silently flatten

**Risk:** Applying photocopy or grain converts the source into a new
raster asset.

**Consequence:** Loss of source editability and difficult revisions.

**Decision:** Effects remain non-destructive unless the user explicitly
chooses to bake them.

## 17.7 Hard-coded inspector UI

**Risk:** Each object has separate hand-maintained property controls
with inconsistent units and validation.

**Consequence:** Difficult maintenance and inconsistent UX.

**Decision:** Use registry metadata and property schemas, with custom
controls only where needed.

## 17.8 Responsive layout as simple scaling

**Risk:** The entire composition is scaled to fit another aspect ratio.

**Consequence:** Japanese text, borders and margins become distorted or
poorly proportioned.

**Decision:** Use explicit adaptation policies per object and group.

------------------------------------------------------------------------

# 18. Decisions that should remain configurable

The following decisions should not be hard-coded into the visual
language:

- whether frame strokes scale with the object or remain
    composition-relative;
- whether a texture is object-local or composition-local;
- whether a group is isolated or pass-through;
- whether a preset instance is linked or detached;
- whether a mask follows the source or the composition;
- whether a waveform is symbolic or audio-derived;
- whether grain is static or temporal;
- whether page children scale proportionally or reflow;
- whether a border is geometric or hand-worked;
- whether the final texture pass affects the whole composition or
    selected layers.

These are creative and technical choices. The editor should provide
sensible defaults but preserve user control.

------------------------------------------------------------------------

# 19. Chapter 02 acceptance contract

Chapter 02 is considered implemented when the editor can demonstrate the
following:

### Document integrity

- [ ] Native objects have stable IDs.
- [ ] Object hierarchy and ordering survive save/load.
- [ ] Assets are referenced independently from placed instances.
- [ ] Unknown compatible metadata is preserved.

### Geometry

- [ ] Local, parent, composition, source and output spaces are
    distinct.
- [ ] Parent transforms compose correctly.
- [ ] Intrinsic, local, world and visible bounds are available.
- [ ] Hit testing agrees with rendered geometry.
- [ ] Reparenting can preserve world position.

### Object system

- [ ] ArchiveFrame is editable.
- [ ] PrintedBorder is distinct from ArchiveFrame.
- [ ] CalibrationMarks and HatchingPattern are reusable.
- [ ] AnnotationText supports Japanese vertical layout.
- [ ] PrintedPage owns page-local children.
- [ ] IllustrationFrame preserves its source reference.
- [ ] SignalVisualizer works in static and audio-derived modes.

### Materials and effects

- [ ] PaperSurface has explicit coordinate space.
- [ ] FilmTexture separates grain, dust and scratches.
- [ ] PrintTreatment is non-destructive.
- [ ] Procedural output is deterministic.
- [ ] Effect order is visible and editable.

### Editor interaction

- [ ] Canvas and hierarchy selection stay synchronized.
- [ ] Inspector properties are schema-driven where practical.
- [ ] Direct manipulation uses shared geometry.
- [ ] Undo/redo groups interactions sensibly.

### Presets

- [ ] Presets instantiate editable native objects.
- [ ] Object IDs are remapped on instantiation.
- [ ] Required assets and fonts are declared.
- [ ] Instances can be edited independently.
- [ ] Responsive adaptation is object-aware.

### Rendering

- [ ] Preview and export share evaluation semantics.
- [ ] Texture and mask behaviour is stable.
- [ ] Cache invalidation is dependency-aware.
- [ ] Fixed seeds produce reproducible output.

------------------------------------------------------------------------

# 20. Chapter 02 summary and handoff to Chapter 03

The Visual Language subsystem should be built around a structured
document model, a native object registry, explicit coordinate spaces,
shared geometry and bounds services, non-destructive effects,
deterministic procedural systems and editable preset hierarchies.

The most important architectural decision is to separate **object
identity**, **geometry**, **material**, **effect**, **animation** and
**compositing**. They interact, but they are not the same thing.

`ArchiveFrame` is not just a rectangle. `PrintedPage` is not just a
background. `FilmTexture` is not just a noise image. `SignalVisualizer`
is not just a waveform PNG. Each is a native object with a meaningful
responsibility and a defined editing contract.

The next chapter should focus on the material engine in implementation
depth:

- grain generation and temporal sampling;
- paper texture and coordinate mapping;
- dust and scratch particle systems;
- halftone screen generation;
- photocopy tonal pipeline;
- ink spread and density variation;
- print misregistration;
- material compositing;
- deterministic seeds;
- caching and preview quality;
- visual test cases and practical parameter ranges.

**Chapter 03 --- Material Engine: Grain, Paper, Ink, Halftone and
Reproduction Effects.**
