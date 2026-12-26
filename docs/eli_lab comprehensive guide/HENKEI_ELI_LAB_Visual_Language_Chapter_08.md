# eli_lab Visual Language

## Production Bible --- Chapter 08: Rendering Pipeline, Compositing and Export Architecture

**Document status:** Rendering architecture and implementation
specification\
**Version:** 1.0 --- 26 December 2026\
**Parent application:** HENKEI video editor\
**Visual-language scope:** eli_lab Visual Language, Chapters 01--07\
**Primary objective:** Define a deterministic, non-destructive rendering
pipeline that evaluates HENKEI's editable scenes, object instances,
imported assets, typography, materials, animation, transitions and
output profiles into consistent preview and final renders.

------------------------------------------------------------------------

# 0. Scope, HENKEI integration and architectural constraints

This chapter defines the rendering responsibilities required to support
the eli_lab Visual Language inside **HENKEI**.

It is not a proposal for a separate renderer, a second scene graph, a
replacement project format or an independent video-editing application.
All rendering capabilities must integrate with HENKEI's existing
document, scene, object, asset, preset, property-inspector, animation
and editing systems.

The previous chapters describe what HENKEI should be able to create.
Chapter 08 defines how those editable structures become pixels over
time.

The renderer must support: - native scene and object evaluation; -
editable scene-source and scene-instance relationships; - imported
raster, vector, image-sequence and video assets where HENKEI already
supports them; - intrinsic geometry and correct bounds; - transforms,
masks, crops and clipping; - Japanese typography and text layout; -
paper, film, print and reproduction materials; - layered effects and
blend modes; - keyframes and narrative motion; - scene transitions and
persistent overlays; - responsive output profiles; - deterministic frame
rendering; - preview, still export and video export; - dependency
validation, caching and recovery.

## 0.1 Binding HENKEI constraints

1. **Preserve HENKEI's current rendering approach.** Inspect the
    existing renderer and its proven source/reference implementation
    before changing render architecture.
2. **Do not build a parallel render engine** alongside the current one
    without a demonstrated architectural need.
3. **Do not create a second scene graph.** Reuse HENKEI's established
    scene/object relationships.
4. **Do not create a second asset registry.** Reuse canonical HENKEI
    asset records, source references and import metadata.
5. **Do not flatten editable scenes or presets by default.** Rendered
    caches may be used internally, but the editable source must remain
    intact.
6. **Preserve source/instance identity.** A rendered scene instance
    must still point to its editable original.
7. **Preserve the "Open original" flow.** Rendering or caching must not
    replace source content with a baked result.
8. **Preserve instance-level inspector restoration.** Returning from
    source editing must restore the correct instance context.
9. **Reuse existing bounds and geometry services** where available. Do
    not create another independent boundary calculation system.
10. **Keep render evaluation deterministic.** Repeated evaluation of the
    same project state and time should produce the same output.
11. **Preview and export must share rendering semantics.** Quality
    settings may differ; object behaviour must not.
12. **Inspect before implementing.** Map the concepts in this chapter to
    actual HENKEI modules and APIs before adding or refactoring code.

## 0.2 Existing architecture first

This chapter is an implementation contract, not a claim that HENKEI
already has every named subsystem or module.

Before changing code, inspect and document: - the existing scene
traversal and render entry point; - the established composition and
object coordinate model; - the renderer's current drawing/compositing
technology; - how imported assets are decoded and represented; - how
intrinsic dimensions are stored; - how bounds, masks and clipping
currently work; - how text is rendered and measured; - how effects are
evaluated; - how animation/time is represented; - how scene instances
and original-source editing work; - how preview refresh and caching are
handled; - whether final video export is already implemented or still a
future capability.

Use the smallest compatible extension. If HENKEI has a proven renderer,
improve its internals without replacing its public interfaces
unnecessarily.

## 0.3 Rendering is not document editing

The document model remains authoritative. The renderer evaluates it but
does not mutate it.

Rendering must not: - rewrite object geometry; - replace source
assets; - change scene-instance overrides; - alter animation data; -
convert editable text into the only stored representation; - overwrite
source images with processed images; - save preview caches as the new
source; - alter profile values as a side effect of previewing.

A render is an output of the document at a particular time, profile and
quality level.

## 0.4 Core rendering principle

> One editable document, one consistent evaluation model, multiple
> render targets.

The canvas preview, timeline playback, still export and final video
output should agree about what the document means at a given time. The
renderer may use different resolutions, sampling quality or execution
paths, but those are rendering-quality choices---not different
interpretations of the project.

## 0.5 Scope of audio

Chapter 05 explicitly excludes audio-reactive visual behaviour as a core
requirement. Chapter 08 therefore does not define a system that maps
audio amplitude, frequency bands or beats to visual object properties.

Audio may be decoded or played as a conventional media track where
HENKEI supports it. It may be included in final video muxing if that is
part of the existing export pipeline. It is not an input to visual
evaluation by default.

------------------------------------------------------------------------

# 1. Rendering architecture overview

## 1.1 Logical pipeline

The recommended logical stages are:

``` text
HENKEI Project Document
        |
        v
Document / Dependency Validation
        |
        v
Profile Resolution
        |
        v
Timeline / Time Evaluation
        |
        v
Scene and Instance Resolution
        |
        v
Object Graph Evaluation
        |
        v
Asset Resolution and Decode
        |
        v
Geometry / Bounds / Transform Evaluation
        |
        v
Text Layout and Material Evaluation
        |
        v
Object Render Nodes
        |
        v
Masks / Effects / Blend Operations
        |
        v
Group and Scene Compositing
        |
        v
Transition Evaluation
        |
        v
Final Composition Surface
        |
        +--------------------+
        |                    |
        v                    v
     Preview             Export Frame
                             |
                             v
                       Video / Image Output
```

This is a responsibility map. The actual implementation may combine
stages or execute them in a different order when required by HENKEI's
current renderer. The contracts between stages must remain clear.

## 1.2 Core subsystems

### A. Document resolver

Reads the current project state and resolves references without mutating
the document.

### B. Profile resolver

Applies the selected output profile and its layout overrides.

### C. Time evaluator

Maps timeline time to scene time, source time, animation values,
subtitle events and transition progress.

### D. Scene resolver

Expands scene instances using their editable source references and
instance overrides.

### E. Object evaluator

Resolves enabled state, transforms, bounds, masks, effects and material
assignments for each native object.

### F. Asset resolver

Provides decoded media, intrinsic dimensions, colour metadata and
source-frame access.

### G. Text/layout evaluator

Resolves font readiness, shaping, Japanese writing modes, line breaking,
glyph positions and text bounds.

### H. Material/effect evaluator

Evaluates paper, grain, dust, scratches, halftone, photocopy, ink and
other processing stages.

### I. Compositor

Combines object and group outputs in the correct order.

### J. Render target

Presents output in the HENKEI canvas, produces still images or supplies
frames to video export.

### K. Cache manager

Tracks reusable intermediate results and invalidates them when
dependencies change.

## 1.3 Preview and export are render targets

Preview and export should be treated as different consumers of the same
evaluated document.

Preview may: - render at reduced resolution; - simplify expensive
textures; - use lower supersampling; - skip hidden objects; - display
editor selection overlays separately; - prioritize responsiveness.

Export may: - render at target resolution; - use full material
quality; - wait for all fonts and assets; - evaluate exact frame
times; - include all renderable layers; - produce deterministic output.

Neither target should reinterpret the object model.

------------------------------------------------------------------------

# 2. Evaluation model: document state versus rendered state

## 2.1 Authored state

Authored state is the data saved in the HENKEI project: - objects; -
scenes; - source/instance relationships; - properties; - assets; -
transforms; - materials; - effects; - animation; - output profiles; -
transitions; - subtitles and timed text.

It is persistent and editable.

## 2.2 Evaluated state

Evaluated state is the resolved result at a particular: - project
revision; - composition; - time; - output profile; - render quality.

It includes: - evaluated transforms; - evaluated visibility; -
source-time mapping; - active scene instances; - animated properties; -
active subtitle events; - transition progress; - resolved bounds; -
material parameters; - resolved asset frames.

It should be transient or cached, not saved over the authored document.

## 2.3 Render state key

A render state should be identifiable by a key containing the relevant
dependencies:

``` text
Project revision
+ Composition / sequence ID
+ Evaluation time or frame
+ Output profile ID
+ Render quality
+ Renderer capability/version
+ Relevant asset versions
+ Relevant font versions
```

Changing an unrelated editor panel state should not invalidate the
render.

## 2.4 Pure evaluation where practical

Evaluation should be deterministic and side-effect-free where practical:

``` text
evaluate(document, time, profile, quality)
    -> evaluatedScene
```

The result should not mutate the document. It may consult asset and
cache services, but the requested visual state must be derivable from
the same inputs.

This makes scrubbing, rendering, testing and future background export
more reliable.

## 2.5 Editor state is not render state

The renderer should not accidentally include: - selection outlines; -
transform handles; - anchor guides; - safe-area guides; - hover
states; - inspector highlights; - object bounds; - temporary drag
previews.

Those belong to HENKEI's editor overlay layer and should be rendered
separately from the final composition.

An explicit "render guides" option may exist for technical output, but
it must not be the default.

------------------------------------------------------------------------

# 3. Scene and instance resolution

## 3.1 Render editable scene sources through instances

When a parent composition references a scene instance, the renderer must
resolve: 1. the source scene definition; 2. the current instance's
overrides; 3. the parent composition context; 4. the current
time/profile; 5. any scene-level animation or internal effects.

The resulting render is a derived surface. The source scene remains
editable.

## 3.2 Source versus instance evaluation

A scene source may contain: - native objects; - groups; - materials; -
masks; - animation; - internal composition settings.

A scene instance may contribute: - position; - scale; - rotation; -
visibility; - opacity; - crop; - timing or playback range; -
profile-specific overrides; - local effects where HENKEI permits them.

The evaluation system must merge source properties and instance
overrides according to HENKEI's established precedence rules.

## 3.3 Nested scenes

If HENKEI supports scenes nested inside scenes, the resolver must: -
traverse references safely; - detect circular scene inclusion; -
preserve source identity; - compose transforms correctly; - evaluate
nested time offsets; - respect profile overrides; - avoid repeatedly
decoding or rendering unchanged nested content.

If nesting is not currently supported, do not add it merely because this
document describes the render responsibility. Keep the existing product
constraints.

## 3.4 Source editing and render caches

A render cache must never replace the source scene.

When the user opens a scene original: - the editor navigates to the
source document/context; - the source object hierarchy remains
available; - cached parent renders may become stale; - source changes
invalidate only dependent cached results; - returning to the parent
restores instance-level inspector context; - the renderer resolves the
updated source with the instance overrides.

This is a critical Smart Object requirement.

## 3.5 Instance isolation

Two instances of the same source scene may have different transforms,
crops or profile overrides. They must not share mutable evaluated state.

They may share immutable decoded assets, source geometry and valid
source-level caches. Instance-specific properties and render outputs
must remain isolated.

------------------------------------------------------------------------

# 4. Time evaluation and frame determinism

## 4.1 One time authority

All renderable systems should use one shared time-evaluation
convention: - project/timeline time; - scene-local time; - source-media
time; - animation-local time; - transition-local time.

Avoid separate clocks inside text, materials, transitions and scene
playback.

## 4.2 Time mapping

For a normal-speed clip:

``` text
sourceTime =
    sourceIn
    + (timelineTime - clipStart) × playbackRate
```

A scene instance may add a local time offset or playback range according
to HENKEI's current model.

The mapping must be explicit and testable.

## 4.3 Frame-rate representation

Use the rational frame-rate model established in Chapter 02.

A frame index should map to a deterministic presentation time. Avoid
repeated addition of an imprecise floating-point frame duration as the
only source of time.

## 4.4 Frame evaluation

A frame render should be requested by a stable time/frame identifier.
For video export, every requested frame must be evaluated at its
intended presentation time.

A render job should not depend on the sequence of previous preview
frames. Scrubbing directly to frame 500 should produce the same visual
state as playing from frame 499 to 500, apart from explicitly stateful
systems that have a documented deterministic evaluation method.

## 4.5 Temporal effects

Temporal materials such as grain, dust and flicker must use the shared
render time and deterministic seed model from Chapter 03.

They must not depend on: - wall-clock time; - preview repaint count; -
browser refresh rate; - animation frame callback count; - order in which
frames happened to be rendered.

## 4.6 Stateful simulations

The first implementation should prefer stateless time evaluation for
procedural visual behaviour.

If a future effect requires simulation state: - define how to seek to
arbitrary time; - define deterministic initialization; - support cache
checkpoints or deterministic replay; - do not make the render depend on
the order in which the user scrubbed.

------------------------------------------------------------------------

# 5. Asset resolution and media decoding

## 5.1 Use HENKEI's canonical asset records

The renderer should resolve media through HENKEI's existing asset
registry and canonical asset records.

Do not make render objects depend on arbitrary UI file paths where
HENKEI already has an asset ID/reference model.

## 5.2 Asset readiness states

An asset resolver should distinguish: - ready; - loading; - partially
available; - missing; - unsupported; - decode failed; - relink required.

A placeholder preview may be shown while an asset is loading, but final
export should not silently substitute an empty image.

## 5.3 Intrinsic geometry

Use the intrinsic dimensions stored or decoded by HENKEI's asset
pipeline.

For imported raster or video media: - source width; - source height; -
pixel aspect ratio where available; - orientation metadata where
relevant; - alpha availability; - colour profile metadata where
available; - frame rate/duration for video.

For SVG: - sanitized source; - width and height where valid; -
viewBox; - intrinsic ratio; - supported features or unsupported-feature
diagnostics.

For vector or generated objects: - intrinsic bounds should come from
their canonical geometry.

The renderer must use the same geometry/bounds interpretation as the
editor. Do not independently infer image dimensions or object boundaries
inside every render node.

## 5.4 Image decoding

Decoded image data should be cached by source asset version and decode
configuration.

The asset pipeline should: - decode once where possible; - preserve the
original source; - provide a usable render representation; - report
failed formats; - handle alpha correctly; - avoid accidental colour
changes; - expose intrinsic dimensions before layout where possible.

## 5.5 Video frame access

If HENKEI supports video sources, the frame provider should: - map
requested source time to the correct frame; - handle non-zero source
in-points; - respect source frame rate; - decode neighbouring frames
where required; - reuse decoded frames; - handle seeking; - report
unavailable frames; - avoid using the last preview frame as an export
substitute.

The renderer must be able to request an arbitrary source time
deterministically.

## 5.6 SVG and vector content

Vector assets should preserve vector geometry where the renderer
supports it.

If rasterization is required: - select a resolution appropriate to the
output scale; - cache by asset version and rasterization size; -
preserve the source vector; - report unsupported SVG features; - avoid
low-resolution raster caches being reused at much larger output sizes.

## 5.7 Asset replacement

When a source changes: - retain object identity; - update decoded source
version; - recalculate intrinsic geometry; - invalidate dependent
caches; - preserve compatible crop/transform/effects; - report
incompatible assumptions.

Do not allow a replacement asset to silently inherit a stretch transform
that distorts its aspect ratio.

------------------------------------------------------------------------

# 6. Geometry, bounds and transforms

## 6.1 Shared geometry service

Rendering, selection, hit-testing, cropping, snapping and inspector
display should use a shared geometry/bounds service.

The renderer must not invent a separate object boundary model.

## 6.2 Bounds stages

Preserve the distinctions: - intrinsic bounds; - local geometry
bounds; - parent-space bounds; - world/composition bounds; - visible
bounds after crop and mask; - render bounds including stroke/effect
expansion.

A material effect may expand a visible boundary. For example, a stroke,
ink spread or shadow can extend beyond the original geometry.

## 6.3 Transform composition

The renderer should use the same transform composition convention as
HENKEI's editor:

``` text
WorldTransform(child) =
    WorldTransform(parent) × LocalTransform(child)
```

The actual matrix multiplication order must match the existing engine.
Do not introduce a new convention in the renderer.

## 6.4 Anchor and pivot

Rotation and scaling should use the object's stored anchor/pivot.

Changing the pivot in the editor should not cause the render result to
drift unexpectedly. Preview handles and final rendering must agree.

## 6.5 Crop and fit modes

Support the established fit behaviour: - contain; - cover; - stretch
only when explicitly selected; - intrinsic/no-scale; - custom crop.

The crop and source transform should remain separate properties.

## 6.6 Non-rectangular bounds

Not every object has a rectangular visible region. Imported assets,
vector paths, masks, text, rough frames and procedural shapes may need
different bounds models.

Use HENKEI's shared bounds capability and explicit intrinsic geometry.
Do not assume every object is a rectangle simply because it has a
selection box.

## 6.7 Alpha-aware boundaries

For raster assets with transparency, distinguish: - full source
rectangle; - alpha-visible region; - user-defined crop; - mask boundary.

Alpha-aware bounds may be cached. They must not replace source
dimensions or become the only geometry representation.

------------------------------------------------------------------------

# 7. Render graph and object nodes

## 7.1 Object render node

Each native object should produce a renderable result through its
registered rendering responsibility.

A conceptual render node receives: - object definition; - evaluated
properties; - resolved assets; - profile; - current time; - parent
context; - material/effect inputs; - render quality.

It returns: - visual surface or vector draw operations; - local
bounds; - dependency list; - cache metadata; - diagnostics.

The editor should not need to know how an `ArchiveFrame` or
`PaperSurface` is drawn internally.

## 7.2 Shared registry

If HENKEI has or introduces an object registry, rendering capabilities
should be registered there or in a closely related renderer registry.

Avoid separate hard-coded lists in: - canvas rendering; - export; -
property inspector; - object creation; - preset loading.

A type should have one canonical identity and clearly defined
capabilities.

## 7.3 Core visual object renderers

The eli_lab visual-language object family includes: - `ArchiveFrame`; -
`PrintedBorder`; - `CalibrationMarks`; - `HatchingPattern`; -
`SignalVisualizer` in static/authored mode where required; -
`AnnotationText`; - `PaperSurface`; - `PrintedPage`; -
`IllustrationFrame`; - `FrameMask`; - `FilmTexture`; -
`PrintTreatment`; - `EditorialCard`; - `TextBlock`; - `SubtitleBlock`; -
imported `LetteringArtwork`.

These names describe responsibilities from previous chapters. Map them
to HENKEI's actual object types and existing renderer modules before
adding anything.

## 7.4 Container objects

A `PrintedPage` or scene/group may primarily arrange children rather
than draw a new surface itself.

The renderer should distinguish: - structural containers; - visual
primitives; - source-media objects; - effect/material nodes; - text
objects; - masks; - transition evaluators.

Do not render a container's own bounds as a visible rectangle unless its
appearance says to do so.

## 7.5 Object enable and visibility

The render evaluator must distinguish: - object disabled; - object
hidden; - object locked; - object outside its active time; - object
excluded by selected output profile; - object not visible due to zero
opacity; - object not currently resolvable.

Locked objects may still render. Editor lock state is not normally a
render visibility state.

## 7.6 Unsupported object types

If a project contains an unsupported object: - retain it in the
document; - show a warning; - render a placeholder only in preview where
safe; - block or warn on export according to severity; - do not silently
delete or convert the object.

------------------------------------------------------------------------

# 8. Compositing model

## 8.1 Layer order

The rendered order must match the order shown by HENKEI's object
hierarchy or timeline representation.

There must be one documented convention for front-to-back ordering.
Reordering in the editor must update rendering immediately and
deterministically.

## 8.2 Per-object compositing

An object may contribute: - rendered colour; - alpha; - opacity; - blend
mode; - mask; - effect output.

The compositing stage should define how these are combined. Use a
consistent alpha convention throughout the render pipeline.

## 8.3 Alpha representation

The implementation must document whether intermediate surfaces use: -
straight/unassociated alpha; or - premultiplied/associated alpha.

Do not mix conventions silently. Incorrect conversions can create dark
or bright fringes around transparent assets and masks.

## 8.4 Group compositing

Support the group behaviours established in Chapter 02: -
pass-through; - isolated/offscreen group; - group opacity; - group blend
mode; - group mask; - group effects.

Group opacity applied after child compositing is not equivalent to
reducing the opacity of every child before compositing. The renderer and
UI must use the selected group semantics consistently.

## 8.5 Blend modes

The initial blend-mode set may include: - Normal; - Multiply; -
Screen; - Overlay; - Soft Light; - Hard Light; - Darken; - Lighten; -
Difference.

Not every backend will implement all modes identically. Maintain a
capability table and visual tests.

## 8.6 Colour management

Define: - source profile handling; - working colour space; - compositing
space; - effect-processing space where relevant; - output colour
space; - transfer function/gamma handling.

Avoid applying some effects in linear values and others in
display-referred values without documenting the difference.

For a stylized print treatment, display-referred tonal behaviour may be
intentional. For physically meaningful compositing, linear-light
processing may be appropriate.

## 8.7 Layer isolation

A group may need to be rendered to an intermediate surface for: - group
opacity; - mask; - blend; - material pass; - transition scope.

The compositor should isolate only where required. Unnecessary
full-resolution intermediate surfaces can be expensive.

## 8.8 Clipping and masks

A mask may apply at: - source space; - object space; - parent space; -
composition space; - output space.

The mask resolver must use the coordinate-space declarations from
Chapter 02. The renderer should not infer mask space from the selected
UI panel or current parent.

------------------------------------------------------------------------

# 9. Typography render pipeline

## 9.1 Text is evaluated before compositing

Text rendering depends on: - Unicode content; - language; - font
resolution; - shaping; - writing mode; - text orientation; - Japanese
line breaking; - glyph positions; - text-box bounds; - appearance; -
animation; - material treatment.

The renderer should consume the resolved text-layout result rather than
reimplementing Japanese layout separately in export.

## 9.2 Font readiness

Before final export: - confirm required fonts are loaded/resolved; -
validate fallback; - identify missing glyphs; - wait for layout
measurement; - resolve all text bounds; - fail or warn according to the
project's dependency policy.

Do not export a frame with an accidental fallback font because the
intended font had not loaded yet.

## 9.3 Vertical Japanese layout

The preview and export renderers must preserve: - vertical-rl or
vertical-lr layout; - mixed/upright/sideways text orientation; -
punctuation placement; - tate-chu-yoko; - kinsoku line-break policy; -
manual line breaks; - font fallback.

If the current rendering approach uses browser layout, test its exact
behaviour in both preview and export. Do not assume a DOM screenshot and
an offscreen render have identical font readiness or layout semantics.

## 9.4 Glyph rasterization

Text may be rendered through: - browser/native text rendering; - vector
glyph paths; - shaped glyph atlas; - rasterized intermediate surfaces.

The first implementation should reuse HENKEI's proven text rendering
path. A custom glyph renderer should be introduced only when needed for
deterministic export, per-glyph animation or material effects that the
current path cannot provide.

## 9.5 Text material pass

Text may receive: - fill; - stroke; - shadow; - ink spread; - density
variation; - selected grain/print texture.

The render graph must allow text-safe scope. Subtitles should not
inherit page distress by accident.

## 9.6 Static lettering artwork

Imported lettering artwork follows the normal asset pipeline. If an
editable transcription exists, it is metadata or a separate text object,
not a replacement for the original graphic.

------------------------------------------------------------------------

# 10. Material and effect evaluation

## 10.1 Use the Chapter 03 material contracts

The render pipeline should integrate the material/effect definitions
from Chapter 03: - film grain; - paper fibres and surface variation; -
dust; - scratches; - halftone; - photocopy; - ink spread; - density
variation; - misregistration; - edge wear; - stains; - vignette; -
flicker.

Do not build an independent material engine inside the export code.

## 10.2 Effect scope

An effect may target: - source; - object; - group; - page; - scene; -
final composition.

The target scope must be explicit.

Examples: - page fibres affect the `PrintedPage`; - grain may affect a
footage source; - a photocopy treatment may affect one illustration; -
subtitles may remain clean; - output-local dust may sit above the entire
composition.

## 10.3 Effect order

Effect order must be serialized and displayed in the inspector.

A renderer may fuse compatible operations for performance, but the final
result must match the declared order.

## 10.4 Coordinate spaces

The renderer must honour: - object-local; - parent-local; -
composition-local; - source-local; - output/frame-local texture and mask
spaces.

A material cache must include the coordinate-space mapping and relevant
scale policy.

## 10.5 Deterministic random fields

All procedural effects must use stable seeds and shared time evaluation.
Preview repaint count must not change random fields.

## 10.6 Preview quality

Preview may reduce: - grain sample density; - particle counts; -
halftone supersampling; - texture resolution; - effect intermediate
resolution.

It must not alter: - seed derivation; - coordinate-space semantics; -
object bounds; - effect ordering; - transition timing; - profile
adaptation.

## 10.7 Material cache invalidation

A paper fibre cache should not be invalidated because an unrelated
subtitle changes. A text-layout cache should not be invalidated because
a background grain amount changes.

Track dependencies at object/effect level.

------------------------------------------------------------------------

# 11. Transition rendering

## 11.1 Transitions are evaluated relationships

As established in Chapter 07, transitions operate on editable
scene/object instances. They are not baked clips and must not replace
the source scenes.

## 11.2 Transition evaluation inputs

A transition evaluator needs: - outgoing instance/source reference; -
incoming instance/source reference; - current timeline time; -
transition start and duration; - transition type; - affected scope; -
persistent layer set; - profile-specific geometry; - transition
parameters.

## 11.3 Hard cuts

A hard cut should require no expensive transition surface. At the cut
time, the active content changes according to the sequence model.

Persistent overlays can continue independently.

## 11.4 Cross dissolve

A dissolve evaluates both outgoing and incoming render states over the
overlap interval.

Requirements: - resolve both sources at their correct local times; -
render each using the same profile and quality semantics; - composite
according to the transition curve; - keep persistent overlays outside
the dissolve where requested; - release intermediate surfaces when no
longer needed.

## 11.5 Fade to black or paper

A fade evaluates the outgoing scene against a transition target
surface: - black; - specified paper colour; - selected `PaperSurface`.

The target may be an editable material reference. Do not create a
flattened image as the only representation.

## 11.6 Mask reveal

A mask reveal uses the existing geometry/mask system. It should: -
evaluate animated mask bounds; - respect profile-specific geometry; -
use correct feather and coordinate space; - preserve incoming scene
object identity.

## 11.7 Frame-preserving content change

When a transition changes only the content inside an `ArchiveFrame`: -
the outer frame is evaluated once as the persistent source object or
group; - outgoing/incoming content is evaluated within the aperture; -
persistent calibration/annotation groups remain according to scope; -
the composition is not flattened.

## 11.8 Subtitle bridge

A subtitle event spanning a cut is evaluated in sequence time. It should
not be re-created by the transition. Its content, timing and animation
remain independent.

## 11.9 Nested transitions

If a source scene has internal animation/transition behaviour and its
parent instance is also part of a transition: - evaluate internal scene
time; - render the source scene; - apply instance overrides; - apply
parent transition; - composite persistent parent elements.

Define this ordering and test it. Avoid ambiguous nested blend
behaviour.

------------------------------------------------------------------------

# 12. Responsive profile rendering

## 12.1 Resolve profile before geometry

The selected output profile should be resolved before final object
geometry, crop and text layout are evaluated.

The pipeline should: 1. load master composition and profile; 2. apply
profile adaptation policies; 3. apply profile-specific overrides; 4.
evaluate time/animation; 5. calculate output-space geometry; 6. render.

The exact interaction between animation and profile overrides must
follow Chapter 06 precedence rules.

## 12.2 Shared timing, profile-specific layout

The same sequence time should be rendered across all profiles. Spatial
values may differ by profile, but scene timing and subtitle timing
remain shared unless the user explicitly chooses otherwise.

## 12.3 Profile-specific crops

Source frames should be decoded from the same asset, then cropped/framed
according to the active profile.

Do not create separate source assets for each aspect ratio merely to
solve layout.

## 12.4 Profile-specific typography

Resolve the selected profile's text bounds, line breaks and size
policies before text rasterization.

The text layout should not be rasterized at the master profile size and
stretched to another aspect ratio.

## 12.5 Profile-specific materials

Material scale policy must be applied after the profile mapping is
known. A fixed-output-pixel grain or halftone screen should use the
actual output resolution.

## 12.6 Multi-profile preview

The same evaluated time should be sent to each profile renderer. Reuse
source decodes and other profile-independent caches where safe, but keep
profile-specific geometry and output surfaces separate.

------------------------------------------------------------------------

# 13. Preview renderer

## 13.1 Purpose

The preview renderer serves HENKEI's interactive canvas and playback
experience.

It must prioritize: - responsiveness; - stable selection and direct
manipulation; - accurate geometry; - fast invalidation; - clear
loading/error states; - sufficiently representative material and
typography appearance.

## 13.2 Preview tiers

Recommended quality tiers:

### Interactive

Used during dragging and direct manipulation. - reduced texture
detail; - simplified expensive effects; - fast geometry; - approximate
but stable sampling.

### Balanced

Used during ordinary canvas preview and playback. - representative
material quality; - readable typography; - stable temporal effects; -
useful visual comparison to export.

### High Quality

Used for detailed review and still preview. - high-resolution
intermediates where needed; - improved halftone sampling; - full text
rasterization quality; - reduced approximation.

These are quality modes, not different render semantics.

## 13.3 Dirty-region updates

Where practical, changes should invalidate only affected regions or
dependent render nodes.

Examples: - move one annotation: update its bounds and affected
composite region; - change paper fibres: update the paper/page and its
dependent group; - change a footage source: invalidate its decode and
downstream composite; - edit subtitle content: re-layout the text and
affected overlay; - change one profile's crop: invalidate that profile's
media/render nodes only.

A full-canvas redraw may remain the fallback where the existing renderer
makes partial updates unsafe.

## 13.4 Editor overlays

Editor-only overlays should be a separate layer: - selected bounds; -
pivot/anchor handles; - crop handles; - safe-area guides; - profile
guides; - transform gizmos; - hover/selection highlights.

These must not enter final export by default.

## 13.5 Preview failure states

Show useful placeholders for: - decoding; - missing asset; - missing
font; - unsupported effect; - invalid mask; - render failure.

A placeholder must not be mistaken for successful final output.

------------------------------------------------------------------------

# 14. Final rendering and export frame pipeline

## 14.1 Export is not a screenshot of the editor

Final export should use the same document evaluation and render-node
semantics as preview, but it must not depend on: - editor zoom; - canvas
CSS dimensions; - selected object; - currently open panel; - visible
guides; - browser UI scale; - preview frame cache from an unrelated
time.

## 14.2 Frame render request

A final frame request should identify: - project/document revision; -
composition/sequence; - frame index or exact presentation time; - output
profile; - output dimensions; - quality settings; - colour
configuration; - renderer version.

## 14.3 Export preparation

Before frame rendering: 1. validate the project; 2. resolve all assets;
3. resolve all fonts; 4. validate profile overrides; 5. resolve
scene/source dependencies; 6. validate transitions and masks; 7. confirm
unsupported effects; 8. prepare decoder/render resources; 9. create the
export job snapshot.

The export snapshot should be immutable for the duration of that job.
Editing the project during a long export should not silently change
later frames in the same export.

## 14.4 Frame sequence

For each requested output frame: 1. calculate presentation time; 2.
evaluate profile layout; 3. evaluate timeline/scene/instance state; 4.
resolve source frame times; 5. evaluate animation and subtitles; 6.
render native objects; 7. apply materials/effects; 8. composite groups;
9. evaluate transitions; 10. render final output surface; 11. convert to
target colour/format; 12. submit to the encoder or image writer.

The exact order should be reconciled with HENKEI's current renderer,
particularly where transition and group compositing interact. The
requirement is stable, documented semantics.

## 14.5 Still export

Still export should use the same frame-render request path. It should
allow: - current frame; - chosen frame/time; - selected profile; - full
output dimensions; - transparent output where supported; - optional
guides only when explicitly requested.

Do not implement a second still renderer.

## 14.6 Video export

If HENKEI supports or plans video export, the frame renderer should
provide a deterministic sequence of output frames to the encoding layer.

Keep separate responsibilities: - frame composition/rendering; - pixel
readback or frame transfer; - video encoding; - audio muxing if
needed; - file writing; - export progress and error handling.

The encoding layer should not reinterpret scene objects or effects.

## 14.7 Audio muxing boundary

Conventional audio export may combine the rendered video stream with
selected audio tracks. It should not alter visual evaluation.
Audio-reactive visual mapping is outside this chapter.

------------------------------------------------------------------------

# 15. Colour pipeline and output fidelity

## 15.1 Colour profile handling

The rendering system should define: - input asset profile handling; -
working colour space; - compositing space; - effect processing
assumptions; - output profile.

Do not assume every imported image is sRGB. Where profile metadata
exists, preserve or convert consistently.

## 15.2 Alpha handling

Define one intermediate alpha convention and enforce it across: - image
decode; - text surfaces; - masks; - effect outputs; - group surfaces; -
transitions; - export.

Test transparent edges for halos.

## 15.3 Bit depth

The editor may begin with an 8-bit output path if that matches current
runtime and export capabilities. The data model should not unnecessarily
assume all future rendering is limited to 8-bit intermediates.

Where the backend supports higher precision, use it for operations that
benefit from it, particularly repeated blending or colour-sensitive
material processing.

## 15.4 Pixel aspect ratio

Use profile pixel-aspect settings in final output calculations. The
renderer should distinguish raster dimensions from display dimensions.

## 15.5 Resampling

Define resampling behaviour for: - source scale; - crop; - transform; -
downsampling; - texture generation; - final export.

Avoid using low-resolution preview surfaces as final source material.

## 15.6 Colour regression

Maintain test assets with: - saturated colours; - grayscale; -
transparency; - paper textures; - red annotations; - fine black/white
lines; - halftone patterns.

Compare preview and export with documented tolerances.

------------------------------------------------------------------------

# 16. Caching architecture

## 16.1 Cache principles

Cache derived data, never replace source data with cache output.

Cache entries should be: - keyed by complete dependencies; - invalidated
by relevant changes; - safe to discard; - reproducible; - separable
between preview and final quality.

## 16.2 Cache layers

Recommended cache categories:

### Asset cache

Decoded image/video frames, vector source data and metadata.

### Geometry cache

Vector paths, pattern geometry, bounds and transformed geometry.

### Text cache

Font resolution, shaping, line layout, glyph positions and raster
surfaces.

### Material cache

Paper texture, grain fields, dust particle layout, scratch geometry and
halftone screens.

### Object render cache

Rendered output of a stable object at a profile/time/quality where
valid.

### Group/scene cache

Composite surfaces of stable scene groups or scene sources.

### Final frame cache

Optional rendered frame cache for preview or repeated export work.

## 16.3 Cache key dependencies

A key should include only the values that affect that cache: - source
asset version; - object/source revision; - object properties; - profile
mapping; - output dimensions; - time/frame for temporal nodes; -
quality; - material parameters; - seed; - font/version/layout
settings; - renderer/effect implementation version.

## 16.4 Invalidation graph

When a property changes, invalidate dependent nodes downstream.

Examples: - annotation text changes → text layout → text surface →
containing group → final composite; - paper fibre amount changes → paper
material surface → page group → final composite; - footage source
changes → asset decode → footage node → mask/composite → final frame; -
subtitle timing changes → active subtitle set → text/overlay
composite; - output profile changes → profile layout → dependent
transforms/crops/text/material scale → final frame.

Do not invalidate unrelated scenes or profiles.

## 16.5 Source edit invalidation

When an original scene is edited: - increment or update its source
revision; - invalidate source-level dependent caches; - locate all
instances referencing that source; - invalidate their dependent
composites; - preserve each instance's overrides; - leave unrelated
scenes untouched.

## 16.6 Cache memory limits

The cache manager should: - set memory budgets; - evict least-useful
derived surfaces; - avoid retaining every timeline frame; - reuse
decoded sources; - distinguish temporary preview data from persistent
derived assets; - release resources when a project closes.

Persistent caches must be versioned and safe to rebuild.

------------------------------------------------------------------------

# 17. Performance strategy

## 17.1 Profile before refactoring

Measure the current HENKEI renderer before optimizing it. Profile: -
scene traversal; - asset decode; - bounds calculation; - text layout; -
material effects; - group compositing; - transition rendering; - canvas
presentation; - export frame evaluation.

Do not guess that a particular filter or drawing API is the bottleneck.

## 17.2 Main performance costs

Potential expensive operations: - repeated media decoding; - large
offscreen surfaces; - multiple full-resolution group composites; -
high-resolution texture generation; - halftone supersampling; - large
dust/scratch fields; - repeated text shaping; - effect stacks with
multiple intermediate images; - nested scene evaluation; - unnecessary
full-canvas invalidation.

## 17.3 Incremental evaluation

Use dependency-aware evaluation: - unchanged source scene remains
cached; - unchanged text layout remains cached; - unchanged paper
material remains cached; - instance transform changes should not force
source decode; - transition progress changes should reuse source scene
renders when safe; - profile-only changes should not invalidate
profile-independent assets.

## 17.4 Resolution scaling

Preview may use a reduced render scale. The system must distinguish: -
project logical dimensions; - preview surface dimensions; - output
dimensions; - texture source dimensions.

All transform and material computations should use the appropriate
coordinate space, not the current displayed canvas size.

## 17.5 Render tiles

For expensive effects or very large surfaces, a tiled renderer may be
considered if supported by the existing architecture.

Tiles require: - overlap margins for blur/spread; - consistent texture
sampling across tile boundaries; - stable procedural coordinates; -
correct masks and transforms; - no visible seams.

Do not introduce tiling before profiling demonstrates a need.

## 17.6 Asynchronous work

Asset decoding and expensive preview renders may run asynchronously if
HENKEI's architecture supports it.

Requirements: - stale render results must not overwrite newer document
states; - requests should be cancellable; - object IDs and project
revision should be checked on completion; - UI selection should remain
responsive; - export jobs should use an immutable snapshot.

## 17.7 No false preview success

If the preview uses a simplified effect: - show that it is simplified
where it matters; - ensure the final effect has been validated; - do not
claim a high-quality preview if an effect is missing or unsupported.

------------------------------------------------------------------------

# 18. Failure handling and diagnostics

## 18.1 Error categories

Distinguish: - missing asset; - decode failure; - unsupported asset
feature; - missing font; - missing glyph; - invalid geometry; - broken
scene reference; - unsupported effect; - invalid mask; - render
allocation failure; - output encoding failure; - profile layout error.

## 18.2 Render diagnostics

A diagnostic should identify: - project; - scene/instance; - object
ID; - effect ID where relevant; - render time/frame; - profile; -
failure category; - recoverability; - suggested action.

Avoid generic messages that say only "render failed."

## 18.3 Preview placeholders

Preview can show: - checkerboard or missing-media indicator; -
missing-font fallback indicator; - unsupported-effect badge; -
decode/loading state.

These are editor representations, not final-render substitutions.

## 18.4 Export failure policy

On a fatal error: - stop before writing invalid final output where
possible; - preserve the project; - report the exact failed dependency
or frame; - allow retry after correction; - do not overwrite a valid
previous export without explicit confirmation.

## 18.5 Partial export

If the encoder fails after some frames: - identify the completed
range; - preserve logs; - do not present the incomplete file as a
successful final output; - allow a controlled retry or resume only if
the export implementation can guarantee frame consistency.

------------------------------------------------------------------------

# 19. Validation and testing strategy

## 19.1 Unit tests

Test: - time mapping; - rational frame conversion; - transform
composition; - bounds; - asset cache keys; - profile mapping; - effect
ordering; - deterministic seeds; - transition progress; - alpha
conversion; - colour conversion; - text-layout cache invalidation.

## 19.2 Object render tests

Maintain isolated render tests for: - ArchiveFrame; - PrintedBorder; -
CalibrationMarks; - HatchingPattern; - AnnotationText; - PrintedPage; -
IllustrationFrame; - FrameMask; - FilmTexture; - PrintTreatment; -
SubtitleBlock; - imported source media.

## 19.3 Scene/instance tests

Test: 1. create source scene; 2. instantiate source; 3. render instance;
4. change instance transform; 5. verify source is unchanged; 6. open
original; 7. edit source; 8. return to parent; 9. verify inspector
restoration; 10. verify dependent cache invalidation; 11. render all
instances; 12. verify overrides remain intact.

## 19.4 Preview/export parity tests

Render the same time/profile through: - canvas preview at high
quality; - still export; - video frame export.

Compare: - geometry; - text placement; - material scale; - masks; -
compositing; - transitions; - subtitles; - colour.

Allow documented sampling tolerances, not unexplained semantic
differences.

## 19.5 Determinism tests

Render the same frame: - twice consecutively; - after scrubbing
elsewhere; - after closing/reopening the project; - after cache
eviction; - in a fresh session.

The output should match within the documented backend tolerance.

## 19.6 Multi-profile tests

Render the same time in: - 4:3; - 16:9; - 9:16; - square; - custom.

Verify: - same narrative time; - correct profile overrides; - Japanese
text layout; - subject crop; - frame/page adaptation; - texture scale; -
transition masks; - subtitle safe area.

## 19.7 Performance tests

Measure: - initial preview; - cached preview; - property update; - scene
switch; - source edit invalidation; - transition overlap; -
full-resolution still render; - representative video sequence; - memory
use over a long project.

Record actual measurements before choosing optimization targets.

------------------------------------------------------------------------

# 20. Implementation sequence for HENKEI

This is an integration sequence, not an instruction to replace the
renderer.

## P0 --- Renderer audit and architecture map

Inspect the current HENKEI implementation: - render entry point; - scene
traversal; - object drawing; - asset resolution; - bounds/geometry; -
text; - effects/materials; - animation; - transitions; - preview
presentation; - export.

Deliver: - architecture diagram of actual modules; - current supported
object/effect list; - known render limitations; - performance
measurements; - mapping of Chapters 01--07 responsibilities to actual
HENKEI systems.

Acceptance: - no unsupported assumption about current renderer; - no
duplicate subsystem planned without justification; - source/instance
rendering flow is documented.

## P1 --- Shared evaluation contract

Deliver: - one time authority; - profile resolution; - evaluated-state
structure; - deterministic property evaluation; - separation of editor
overlays and final composition.

Acceptance: - same time/profile resolves the same object state; - editor
selection does not enter final output.

## P2 --- Asset and intrinsic geometry integration

Deliver: - canonical asset lookup; - intrinsic geometry access; - decode
state; - source-time frame access where supported; - asset-version
invalidation.

Acceptance: - renderer and editor use the same source dimensions and
bounds; - replacing media updates dependent geometry without flattening.

## P3 --- Shared object render and geometry pipeline

Deliver: - object render registry/capability mapping; - transforms; -
bounds; - crop; - masks; - group compositing; - stable layer ordering.

Acceptance: - selection bounds match render geometry; - scene hierarchy
renders in the expected order; - masks and crop behave consistently.

## P4 --- Typography integration

Deliver: - font readiness; - Japanese text layout; - text render
surface; - subtitle event rendering; - text-safe materials; - layout
cache.

Acceptance: - preview and export agree on glyphs, line breaks and
placement; - no accidental fallback in final output.

## P5 --- Material and effect integration

Deliver: - shared effect stack; - paper/film/print modules; -
coordinate-space mapping; - deterministic seed evaluation; -
preview-quality controls.

Acceptance: - effects remain non-destructive; - preview and export
semantics match; - unrelated edits do not invalidate all material
caches.

## P6 --- Transition and profile integration

Deliver: - scene/instance-safe transitions; - persistent overlay
handling; - profile-aware transition geometry; - shared subtitle
timing; - transition cache dependencies.

Acceptance: - editable source scenes remain intact; - "Open original"
and instance inspector restoration work; - transitions render in all
supported profiles.

## P7 --- Export frame path

Deliver: - immutable export snapshot; - exact frame-time evaluation; -
full-quality render mode; - still export integration; - video frame
provider if supported; - structured diagnostics.

Acceptance: - final frames are deterministic; - export does not depend
on editor UI state; - missing dependencies are reported before or during
export.

## P8 --- Profiling and optimization

Deliver: - measured performance baseline; - dependency-aware caching; -
memory budgets; - async render cancellation where supported; - visual
regression suite; - documented preview quality differences.

Acceptance: - measurable improvement without visual/semantic
regressions; - no stale frame overwrites; - memory use remains bounded.

------------------------------------------------------------------------

# 21. Risks and decisions to avoid

## 21.1 Replacing a proven renderer too early

**Risk:** Building a new compositing engine before understanding the
current one.

**Consequence:** Regressions, duplicated features, loss of existing
optimizations and integration complexity.

**Decision:** Audit and extend the current renderer first. Replace only
a demonstrated failing component, with a measured migration plan.

## 21.2 Two different render implementations

**Risk:** Canvas preview and export use separate effect logic.

**Consequence:** Different text placement, masks, colours and timing.

**Decision:** Use one evaluation/compositing model with different render
targets and quality settings.

## 21.3 Flattening smart objects

**Risk:** Scene instances become cached images as their persistent
representation.

**Consequence:** "Open original" and instance properties lose meaning.

**Decision:** Caches are derived outputs only. Scene source and instance
relationships remain canonical.

## 21.4 Asset registry duplication

**Risk:** Export uses a separate path-based asset model.

**Consequence:** Missing assets, inconsistent dimensions and broken
relinking.

**Decision:** Reuse HENKEI's canonical asset records.

## 21.5 Renderer-owned geometry

**Risk:** Renderers calculate bounds independently from editor
selection.

**Consequence:** Objects draw in one place and select in another.

**Decision:** Share geometry and bounds services.

## 21.6 Non-deterministic temporal effects

**Risk:** Random output depends on repaint count or playback order.

**Consequence:** Scrubbing and export disagree.

**Decision:** Use deterministic time sampling and stable seeds.

## 21.7 Unbounded render caches

**Risk:** Every preview frame and intermediate remains in memory.

**Consequence:** Long sessions degrade or crash.

**Decision:** Use cache budgets and eviction.

## 21.8 Export that reads live mutable state

**Risk:** Editing the project during export changes later frames.

**Consequence:** One output contains inconsistent project revisions.

**Decision:** Export from an immutable project snapshot.

------------------------------------------------------------------------

# 22. Chapter 08 acceptance contract

## HENKEI integration

- [ ] Existing renderer is audited before architectural changes.
- [ ] Current scene/object model is reused.
- [ ] Current canonical asset records are reused.
- [ ] Source and instance identities remain intact.
- [ ] "Open original" remains functional.
- [ ] Instance-level inspector restoration remains functional.
- [ ] Render caches never replace editable source scenes.

## Evaluation

- [ ] Authored and evaluated states are separate.
- [ ] One shared time model is used.
- [ ] Profile adaptation is resolved before output geometry.
- [ ] Rendering at an arbitrary time is deterministic.
- [ ] Editor overlays are separate from final content.

## Assets and geometry

- [ ] Intrinsic dimensions come from canonical asset records/import
    metadata.
- [ ] Source decode and render representation are distinct.
- [ ] Bounds and transforms use shared geometry logic.
- [ ] Crop, mask and fit modes are non-destructive.
- [ ] Broken dependencies are diagnosed.

## Compositing

- [ ] Layer order matches the editor hierarchy.
- [ ] Alpha convention is documented and consistent.
- [ ] Group isolation/pass-through is correct.
- [ ] Blend modes are tested.
- [ ] Masks use explicit coordinate spaces.
- [ ] Colour processing stages are documented.

## Text and materials

- [ ] Japanese layout is shared by preview and export.
- [ ] Fonts are resolved before final render.
- [ ] Text remains editable.
- [ ] Materials/effects are non-destructive.
- [ ] Procedural seeds are deterministic.
- [ ] Coordinate-space behaviour is preserved.

## Transitions and profiles

- [ ] Transitions evaluate editable scene instances.
- [ ] Persistent overlays remain independent.
- [ ] Subtitle bridges remain timed independently.
- [ ] Profile-specific geometry is honoured.
- [ ] No transition flattens source scenes.

## Preview and export

- [ ] Preview and export share rendering semantics.
- [ ] Preview quality changes sampling only.
- [ ] Export uses an immutable snapshot.
- [ ] Still export uses the same frame path.
- [ ] Video output, if supported, uses deterministic frame requests.
- [ ] Failures identify the project object and render time.
- [ ] Cache memory is bounded.

------------------------------------------------------------------------

# 23. Chapter 08 summary and handoff to Chapter 09

Chapter 08 defines the rendering architecture that connects the editable
HENKEI project to its final visual output.

The central requirement is not to build a completely new renderer. It is
to establish and preserve one consistent evaluation pipeline across the
existing HENKEI architecture.

The renderer must understand: - native editable scenes and their
instances; - canonical asset records and intrinsic dimensions; - shared
geometry and bounds; - transforms, crops and masks; - Japanese
typography; - physical-media materials; - compositing and blend modes; -
narrative timing and transitions; - responsive output profiles; -
deterministic frame evaluation.

The most important HENKEI-specific rule is that **rendered results are
derived from editable scene and object data; they never replace that
data**. Preview caches, transition intermediates and export frames are
disposable products of the renderer. Source scenes, instance overrides,
assets and property relationships remain authoritative.

The next chapter should define the complete native preset library and
reusable visual assemblies: - Technical Archive compositions; - Printed
Memory page assemblies; - ArchiveFrame configurations; - calibration and
hatching systems; - subtitle and annotation styles; - paper and film
materials; - photocopy and halftone treatments; - scene preset
packaging; - exposed parameters and overrides; - source/instance
behaviour; - dependency reporting; - preset browser and insertion
workflow; - saving selected objects/scenes as reusable presets.

**Chapter 09 --- HENKEI Native Preset Library, Reusable Assemblies and
Visual-Language Toolkit.**
