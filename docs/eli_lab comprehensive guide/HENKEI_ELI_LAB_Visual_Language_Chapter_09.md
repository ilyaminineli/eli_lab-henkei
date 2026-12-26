# eli_lab Visual Language

## Production Bible --- Chapter 09: Native Preset Library, Reusable Assemblies and Visual-Language Toolkit

**Document status:** Product, interaction and implementation
specification\
**Version:** 1.0 --- 26 December 2026\
**Parent application:** HENKEI video editor\
**Visual-language scope:** eli_lab Visual Language, Chapters 01--08\
**Primary objective:** Define a reusable, editable library of eli_lab
visual-language objects, assemblies, materials, typography styles, scene
compositions and narrative editing patterns inside HENKEI's existing
preset and asset workflows.

------------------------------------------------------------------------

# 0. Purpose and HENKEI integration rules

The previous chapters describe the visual grammar, native object
architecture, material engine, Japanese typography, narrative motion,
responsive composition, editing grammar and rendering pipeline required
to support the eli_lab video style.

Chapter 09 turns those systems into a practical toolkit that can be used
while creating a video.

The goal is not to provide a collection of flattened templates. The goal
is to let a HENKEI user insert an editable Archive Frame, Printed Page,
calibration strip, paper surface, title treatment, subtitle style or
complete scene composition, then continue editing its internal
structure.

This chapter is explicitly for **HENKEI**. It must integrate with
HENKEI's existing scene, preset, asset, object, property-inspector and
source-editing architecture.

## 0.1 Binding integration rules

1. Reuse HENKEI's existing preset and scene storage mechanisms where
    available.
2. Do not create a second asset browser, scene library or preset
    registry if HENKEI already has those systems.
3. Do not create a disconnected "eli_lab editor" or separate project
    format.
4. A preset must instantiate editable native objects or an editable
    scene source, not a flattened image by default.
5. Scene presets must preserve HENKEI's source/instance relationship.
6. "Open original" must remain available for reusable scene sources and
    scene presets.
7. Returning from original-source editing must restore the
    instance-level inspector and parent editing context.
8. Source changes, instance overrides and local variations must remain
    distinguishable.
9. Use HENKEI's canonical asset records and dependency mechanisms.
10. Use HENKEI's existing property-inspector and object-selection model.
11. Do not silently fork or duplicate a source scene when the user only
    wants another instance.
12. Do not assume HENKEI needs the exact class names or schemas in this
    document. Map the responsibilities to existing HENKEI concepts
    first.
13. Before implementing, inspect the current branch and existing
    preset/scene architecture. Extend what is already present rather
    than building a parallel system.

## 0.2 Preset is not one thing

The word "preset" is often overloaded. HENKEI's visual-language toolkit
needs several distinct reusable content types:

- **Object preset:** defaults for one native object, such as an
    ArchiveFrame.
- **Assembly preset:** a reusable group of native objects, such as a
    calibration strip or a complete ArchiveFrame assembly.
- **Material preset:** a reusable surface/effect configuration, such
    as Warm Archival Paper.
- **Typography style:** reusable text formatting and layout
    properties.
- **Motion behaviour preset:** a reusable, editable behaviour such as
    Slow Zoom or Column Reveal.
- **Transition preset:** a reusable relationship/transition
    configuration between visual states.
- **Layout/profile preset:** output-format or composition-adaptation
    rules.
- **Scene preset:** a complete editable scene/composition with its own
    hierarchy and source identity.
- **Workflow/recipe preset:** a guided starting arrangement for a
    specific production task.

These types may share HENKEI's preset infrastructure, but they must
retain different semantics. A material preset should not be treated like
a scene source. A scene preset should not be reduced to a bag of default
property values.

## 0.3 Source definition and instance

Every reusable element must answer one important question:

**Does insertion create a new independent editable object tree, or does
it create an instance linked to an original source?**

Both behaviours are useful, but they must be explicit.

- An **independent assembly** creates new object IDs and a local
    editable copy.
- A **scene instance** references an editable source scene and can
    carry instance-level overrides.
- A **linked material instance** references a reusable material
    definition with optional local overrides.
- A **style application** applies typography properties to an existing
    text object.
- A **detached copy** breaks the link and becomes locally editable.

Do not implement these as indistinguishable copy/paste operations.

## 0.4 Relationship to "Open original"

For scene-based presets: - the preset has an editable source; -
insertion creates an instance of that source; - selecting the instance
exposes instance-level properties; - "Open original" navigates to the
source scene; - the source retains its internal objects and
dependencies; - returning restores the parent selection and instance
inspector; - multiple instances remain connected to the same source
unless explicitly detached.

This behaviour is a core feature of the preset architecture, not an
optional enhancement.

------------------------------------------------------------------------

# 1. Preset taxonomy and library structure

## 1.1 Recommended library categories

The HENKEI preset browser should organize the visual-language toolkit by
practical use.

``` text
eli_lab Visual Language
├── 01 — Technical Archive
│   ├── Frames
│   ├── Calibration and marks
│   ├── Annotation assemblies
│   ├── Signal and instrumentation
│   └── Complete scene presets
├── 02 — Printed Memory
│   ├── Paper surfaces
│   ├── Page structures
│   ├── Printed borders
│   ├── Illustration layouts
│   └── Complete scene presets
├── 03 — Typography
│   ├── Vertical annotations
│   ├── Technical metadata
│   ├── Editorial titles
│   ├── Page captions
│   └── Subtitle styles
├── 04 — Materials
│   ├── Paper
│   ├── Film grain
│   ├── Dust and scratches
│   ├── Halftone
│   ├── Photocopy
│   └── Ink and misregistration
├── 05 — Motion
│   ├── Holds
│   ├── Slow framing
│   ├── Text reveals
│   ├── Page movement
│   └── Material instability
├── 06 — Transitions
│   ├── Hard cut helpers
│   ├── Dissolves and fades
│   ├── Mask reveals
│   ├── Frame-preserving changes
│   └── Subtitle bridges
├── 07 — Composition Profiles
│   ├── 4:3
│   ├── 16:9
│   ├── 9:16
│   ├── Square
│   └── Custom
└── 08 — Production Recipes
    ├── Technical character shot
    ├── Printed illustration page
    ├── Subtitle-led narrative scene
    └── Archive montage
```

This is a recommended user-facing organization. It should be mapped into
HENKEI's existing browser and category system rather than introduced as
a second library UI.

## 1.2 Browse by object or task

Users may not know the internal preset type they need. Support two
routes:

**Browse by component** - ArchiveFrame; - PrintedPage; - PaperSurface; -
AnnotationText; - CalibrationMarks; - FilmTexture.

**Browse by task** - create an archival character shot; - make a printed
illustration page; - add vertical Japanese annotation; - create a
subtitle-led scene; - make a restrained page transition; - adapt a 4:3
composition to 9:16.

Task-based entries should assemble existing native presets and
workflows. They must not create hidden, separate implementations of the
components.

## 1.3 Search and filtering

Support filters for: - category; - preset type; - aspect ratio
compatibility; - object compatibility; - material requirements; - text
orientation; - animation support; - editable source availability; -
user-created versus built-in; - favourites/recently used.

Search should include: - preset name; - description; - tags; - object
types; - material types; - supported use cases.

## 1.4 Preview cards

A preset preview should communicate: - what it creates; - which native
objects it contains; - whether it is a source/instance or local
assembly; - whether it has external dependencies; - whether it is
editable; - which aspect ratios it supports.

Avoid a preview image that looks attractive but hides important
limitations. For a scene preset, show both a visual thumbnail and a
compact object/dependency summary.

------------------------------------------------------------------------

# 2. Preset data contract

## 2.1 Shared metadata

Every reusable preset definition should have: - stable preset ID; -
preset type; - name; - version; - description; - category; - tags; -
preview/thumbnail reference; - author/source metadata where useful; -
creation/update metadata; - compatibility information; - dependency
declaration; - default values or source definition; - exposed
parameters; - validation status.

These are conceptual requirements. If HENKEI already stores some of this
in its scene or preset records, reuse those fields.

## 2.2 Preset ID and display name

Preset identity must not depend on its display name.

- Renaming a preset must preserve its ID.
- Updating a preset version must preserve the logical preset identity.
- Duplicating a preset as a new definition must create a new ID.
- Instantiating a preset must create or reference the appropriate
    object/instance IDs.
- Imported preset IDs must be namespaced or collision-checked.

## 2.3 Versioning

A preset should declare a version. Versioning allows HENKEI to: -
migrate older property formats; - identify incompatible definitions; -
distinguish an updated source from an older saved copy; - report
dependency changes; - preserve backward compatibility where possible.

Versioning must not silently change a user's existing scene appearance.
Updating a built-in preset definition should not automatically overwrite
all existing local instances unless HENKEI has an explicit linked-update
operation.

## 2.4 Compatibility

A preset should declare: - minimum supported HENKEI capability/schema; -
required native object types; - required effect/material capabilities; -
required fonts; - required source assets; - supported profile modes; -
optional renderer features.

Do not declare compatibility merely because a thumbnail can be
displayed. The actual object hierarchy and dependencies must be
validated.

## 2.5 Preset preview data

A preview image is a derived visual representation. It is not the source
of the preset.

The preview may be: - a rendered still; - a contact sheet; - a small
animated preview where supported; - a UI-generated schematic for object
assemblies.

If the preview is missing, HENKEI should still be able to display the
preset name and metadata.

------------------------------------------------------------------------

# 3. Reusable object presets

Object presets supply good initial values for one native object type.
They do not define a full scene hierarchy.

## 3.1 `ArchiveFrame` object presets

Recommended starting variants:

### ArchiveFrame --- Fine Technical

- narrow off-white stroke;
- precise rectangular bounds;
- subtle secondary inset;
- low roughness;
- square corners.

### ArchiveFrame --- Hand-worked

- uneven edge variation;
- restrained stroke-width fluctuation;
- slightly imperfect corners;
- deterministic seed;
- no per-frame random geometry regeneration.

### ArchiveFrame --- Double Register

- outer and secondary frame;
- independently adjustable inset;
- subtle line-weight difference;
- optional registration marks.

### ArchiveFrame --- Open Aperture

- incomplete or interrupted border;
- optional corner brackets;
- clear central aperture;
- support for a separate footage mask.

Each preset should expose core controls after insertion: - frame
bounds; - line colour; - stroke width; - inset; - edge style; -
roughness; - seed; - secondary-frame visibility.

## 3.2 `PrintedBorder` object presets

- PrintedBorder --- Fine Ink;
- PrintedBorder --- Uneven Density;
- PrintedBorder --- Rough Copy;
- PrintedBorder --- Worn Edge;
- PrintedBorder --- Double Print.

Each should expose: - bounds; - border width; - ink colour; - density; -
spread; - edge softness; - wear; - seed.

Keep these distinct from `ArchiveFrame` presets. Their visual purpose
and material properties differ.

## 3.3 `CalibrationMarks` object presets

- Calibration --- Minimal Crosses;
- Calibration --- Fine Tick Column;
- Calibration --- Right Edge Register;
- Calibration --- Sparse Measurement;
- Calibration --- Mixed Symbols.

Expose: - symbol type; - count; - spacing; - direction; - stroke; -
colour; - opacity; - origin; - deterministic variation.

## 3.4 `HatchingPattern` object presets

- Hatching --- Short Diagonal;
- Hatching --- Dense Register;
- Hatching --- Sparse Corner;
- Hatching --- Irregular Hand-cut.

Expose: - line angle; - spacing; - stroke width; - bounds; - length; -
roughness; - seed.

## 3.5 `IllustrationFrame` object presets

- Illustration --- Single Plate;
- Illustration --- Inset Panel;
- Illustration --- Full Bleed;
- Illustration --- Cropped Detail;
- Illustration --- Double Border.

Expose: - source; - crop; - fit; - focal point; - bounds; - border; -
mask; - optional print treatment.

------------------------------------------------------------------------

# 4. Reusable assemblies

Assemblies are groups of native objects packaged together as reusable
editable units.

They are not complete scenes. They are useful inside many different
compositions.

## 4.1 Assembly behaviour

An assembly should: - preserve child object identities within its
definition; - create fresh IDs when inserted as an independent copy; -
preserve hierarchy; - expose selected high-level parameters; - allow the
user to open or expand its internal objects; - support saving a modified
assembly as a new preset; - retain dependencies and material references.

If HENKEI already has a group/prefab/assembly concept, reuse it.

## 4.2 Assembly type A --- Technical Frame Assembly

Contents: - `ArchiveFrame`; - optional secondary frame; - optional
`FrameMask`; - optional `CalibrationMarks`; - optional
`HatchingPattern`; - named footage aperture or source slot.

Exposed parameters: - frame bounds; - stroke colour/width; - inset; -
roughness; - aperture bounds; - calibration visibility; - hatching
visibility; - overall preset scale policy.

Internal object editing: - open assembly contents; - select each
child; - edit properties; - move or delete marks; - add new native
objects; - save as a new assembly version.

## 4.3 Assembly type B --- Vertical Annotation Rail

Contents: - `AnnotationText`; - optional adjacent `CalibrationMarks`; -
optional alignment guide; - optional accent line.

Exposed parameters: - text content; - writing mode; - font/style; -
colour; - size; - edge anchor; - text offset; - rail visibility.

The rail should be usable on a technical frame or independently on a
printed page.

## 4.4 Assembly type C --- Calibration Strip

Contents: - repeated ticks; - crosses; - measurement line; - optional
small label.

Exposed parameters: - count; - spacing; - direction; - symbol profile; -
line colour; - opacity; - strip bounds.

This should be one reusable assembly, not a manually duplicated
collection of unrelated marks.

## 4.5 Assembly type D --- Hatching Corner

Contents: - `HatchingPattern`; - optional clipping shape; - optional
registration mark.

Exposed parameters: - angle; - density; - stroke; - bounds; -
roughness; - placement anchor.

## 4.6 Assembly type E --- Printed Page Skeleton

Contents: - `PrintedPage`; - `PaperSurface`; - `PrintedBorder`; - one or
more `IllustrationFrame` slots; - title/caption text regions; - optional
page metadata.

Exposed parameters: - page dimensions; - paper material; - border
style; - illustration slot count/layout; - text region visibility; -
margins.

The page skeleton should remain structurally editable. Replacing the
illustration should not remove the page or text structure.

## 4.7 Assembly type F --- Subtitle Presentation

Contents: - subtitle/text style; - optional background patch; - optional
outline/shadow settings; - safe-area/anchor defaults.

This is a presentation assembly or style configuration. Its timing
remains controlled by the existing subtitle event system, not by the
assembly itself.

## 4.8 Assembly nesting

Assemblies may contain other assemblies only if HENKEI's existing
hierarchy and source/instance model supports this safely.

Avoid deep nesting that makes selection or "Open original" ambiguous.
The editor should show the hierarchy and offer a direct way to select
child objects.

## 4.9 Breaking apart an assembly

Support an explicit operation: - **Edit contents:** preserves assembly
grouping and parameter mapping. - **Ungroup/convert to objects:**
exposes the child objects as ordinary local objects. - **Detach
instance:** creates an independent editable copy if the assembly is
linked to a reusable source.

These operations are different and should have different labels.

------------------------------------------------------------------------

# 5. Complete scene presets

A scene preset represents a complete editable composition or scene
source. This is where HENKEI's "Open original" capability is especially
important.

## 5.1 Scene preset contract

A scene preset should contain: - editable scene source; - native object
hierarchy; - source asset references; - material references; -
masks/effects; - layout settings; - optional internal animation; -
supported profile metadata; - exposed instance parameters; - dependency
manifest; - preview output.

It should not be a single rendered image with hidden or missing internal
content.

## 5.2 Scene preset A --- Technical Archive / Character

Suggested hierarchy:

``` text
Technical Archive / Character
├── Background Surface
├── ArchiveFrame
│   ├── Footage Aperture
│   ├── Subject Source Slot
│   └── Optional Tracking Guide
├── Vertical Annotation Rail
├── Right Calibration Strip
├── Hatching Corner
└── Optional Metadata
```

Instance-level exposed parameters: - subject source; - subject
scale/position; - annotation content; - annotation colour; - frame
colour; - roughness; - calibration visibility; - output profile.

The source scene defines the structure and default style. Each instance
can provide a different subject or local crop without changing the
source structure.

## 5.3 Scene preset B --- Technical Archive / Minimal

A quieter technical scene: - black textured background; - simple
frame; - central subject slot; - few calibration marks; - optional red
annotation; - deliberate negative space.

This should avoid the temptation to fill every corner with
instrumentation.

## 5.4 Scene preset C --- Technical Archive / Subject Study

A composition for a sequence of different subject framings: - fixed
ArchiveFrame; - subject source slot; - optional focal point; -
independent crop and scale; - annotation rail; - calibration marks.

The scene should make it easy to change the inner subject while the
surrounding graphic system remains stable.

## 5.5 Scene preset D --- Printed Memory / Single Page

Suggested hierarchy:

``` text
Printed Memory / Single Page
├── PaperSurface
├── PrintedPage
│   ├── PrintedBorder
│   ├── IllustrationFrame
│   ├── TitleText
│   ├── CaptionText
│   └── Optional Page Annotation
└── Optional Material Overlay
```

Exposed parameters: - paper type; - illustration source; - image crop; -
title/caption; - border style; - page scale; - material intensity.

## 5.6 Scene preset E --- Printed Memory / Multi-panel Page

A page with multiple illustration frames: - shared paper material; -
page border; - two or more image panels; - separate captions; - optional
page heading.

Each panel should remain an independent `IllustrationFrame` or
equivalent native object. Do not flatten the page.

## 5.7 Scene preset F --- Printed Memory / Title Page

A sparse page for: - Japanese title; - optional secondary line; -
author/project label if required; - paper surface; - simple printed
border; - substantial negative space.

The title must remain editable text or an explicitly imported lettering
asset.

## 5.8 Scene preset G --- Subtitle-led Narrative Scene

A scene designed around a narrative image and independent subtitle
presentation: - source footage or still-image slot; - optional subtle
frame; - subtitle region/style; - safe-area defaults; - optional subject
crop; - no compulsory transition; - no audio-reactive visual system.

The subtitle events themselves remain part of HENKEI's temporal editing
model. A scene preset may expose a suitable text presentation style and
placement.

## 5.9 Scene preset H --- Blank Archival Surface

A reusable empty state: - black archival surface or selected paper; -
optional border; - no mandatory subject; - no mandatory text.

This is useful for pauses, transitions and title sequences. It should
remain an editable scene.

## 5.10 Scene preset I --- End Card / Minimal Dedication

A sparse closing composition: - near-black or paper background; - one
editable line of text; - optional small graphic mark; - generous
negative space; - optional fade/hold behaviour.

Avoid automatic logo, social handle or metadata insertion unless the
user explicitly configures it.

------------------------------------------------------------------------

# 6. Material preset library

Material presets package the Chapter 03 material definitions into useful
starting configurations.

## 6.1 Paper materials

Recommended initial set:

### Paper --- Warm Archival

- cream base;
- subtle low-frequency tone variation;
- fine fibres;
- sparse speckles;
- minimal stains;
- page-local coordinates.

### Paper --- Cold Photocopy

- grey-white base;
- visible fine grain;
- restrained tonal unevenness;
- photocopy-friendly contrast;
- page-local coordinates.

### Paper --- Pale Editorial

- nearly uniform pale surface;
- very subtle fibres;
- clean enough for readable text;
- minimal edge wear.

### Paper --- Worn Archive

- stronger tonal variation;
- more visible fibres/speckles;
- optional edge treatment;
- restrained stain field.

## 6.2 Film and surface materials

- Film --- Fine Monochrome Grain;
- Film --- Medium Archive Grain;
- Surface --- Sparse Dust;
- Surface --- Drifting Dust;
- Film --- Fine Scratches;
- Film --- Subtle Exposure Instability.

These should not automatically combine every phenomenon. Dust, grain,
scratches and flicker remain separate modules.

## 6.3 Print materials

- Print --- Soft Halftone;
- Print --- Coarse Halftone;
- Print --- Round Dot Screen;
- Print --- Line Screen;
- Copy --- Soft Monochrome;
- Copy --- High Contrast;
- Copy --- Multi-generation;
- Ink --- Uneven Density;
- Ink --- Soft Spread;
- Print --- Subtle Misregistration.

## 6.4 Material application

The browser should make it clear whether the selected preset: - replaces
the current material; - adds an effect to the current stack; - creates a
new material instance; - overrides selected parameters; - applies to the
selected object or group.

Applying a material must not unexpectedly affect every object in the
project unless the user chooses a shared material definition.

------------------------------------------------------------------------

# 7. Typography style library

Typography presets should be style configurations that can be applied to
editable text objects.

## 7.1 Annotation --- Red Vertical

Use: - Japanese vertical-rl; - red accent; - strong but controlled
weight; - narrow text region; - deliberate edge anchoring; - clear glyph
spacing; - minimal distress by default.

Exposed controls: - content; - font; - size; - red tone; - column
position; - offset; - character spacing; - orientation.

## 7.2 Metadata --- Technical White

Use: - small white/off-white text; - restrained opacity; - compact
layout; - optional mono or narrow typeface; - clean edges; - small line
spacing.

Exposed controls: - content; - font/weight; - size; - alignment; -
opacity; - placement.

## 7.3 Title --- Printed Japanese

Use: - clear title hierarchy; - Japanese horizontal or vertical
layout; - suitable font weight; - optional ink treatment; - deliberate
margins; - preserved line breaks.

## 7.4 Caption --- Paper Editorial

Use: - page-local placement; - readable size; - controlled line
length; - optional Japanese vertical/horizontal mode; - optional
low-contrast ink treatment.

## 7.5 Subtitle --- Clean Narrative

Use: - legible text; - appropriate safe-area placement; - controlled
line breaks; - optional outline or shadow; - no aggressive distress; -
no automatic motion beyond explicit entrance/exit.

## 7.6 Subtitle --- Printed Caption

Use for text intentionally integrated into a page: - page-local
coordinates; - print-aware colour; - optional ink treatment; - editorial
alignment.

This is distinct from a sequence-level subtitle event.

## 7.7 Closing Line --- Minimal

Use: - one line or short phrase; - generous negative space; - restrained
typography; - centred or deliberately offset placement; - optional long
hold.

## 7.8 Style inheritance

Applying a style should preserve editable text content. The object
should show which values are inherited and which have local overrides.

------------------------------------------------------------------------

# 8. Motion behaviour and transition preset library

## 8.1 Motion presets

The initial motion library should support the narrative motion system
from Chapter 05.

### Motion --- Static Hold

- no transform change;
- optional explicit visibility hold;
- duration controlled by HENKEI's timeline/sequence.

### Motion --- Slow Subject Zoom

- targets footage or illustration only;
- frame and annotation remain fixed;
- editable start/end scale;
- editable duration and curve.

### Motion --- Slow Pan

- target source or page camera;
- editable path;
- independent of subtitle timing.

### Motion --- Framing Shift

- changes subject position/scale within an aperture;
- does not change outer ArchiveFrame.

### Motion --- Text Fade

- targets selected text object or subtitle event;
- explicit duration and opacity curve.

### Motion --- Vertical Column Reveal

- uses layout-aware column order;
- respects Japanese vertical writing;
- does not split raw code points.

### Motion --- Page Exploration

- moves the view or crop across a page;
- page children and texture remain page-local.

### Motion --- Print Instability

- applies limited, deterministic exposure/registration variation;
- optional and restrained.

## 8.2 Transition presets

- Transition --- Hard Cut (editorial operation/default);
- Transition --- Short Cross Dissolve;
- Transition --- Fade to Black;
- Transition --- Fade to Paper;
- Transition --- Simple Mask Reveal;
- Transition --- Frame-preserving Content Change;
- Transition --- Subtitle Bridge.

A subtitle bridge is primarily a timing/continuity arrangement, not
necessarily a visual effect.

## 8.3 Behaviour presets must remain editable

Applying a motion or transition preset should create editable parameters
or keyframes in HENKEI's existing animation/sequence model.

Do not bake the motion into a video clip as the default.

## 8.4 No audio-reactive presets in the core library

Do not include: - beat-synchronized zoom; - loudness-reactive scale; -
frequency-band colour changes; - automatic waveform-driven flicker; -
audio-onset transitions.

The intended system is narrative/video-led. Conventional audio tracks
may still exist for playback and manual editing.

------------------------------------------------------------------------

# 9. Composition and profile presets

Composition profile presets define the layout rules from Chapter 06.

## 9.1 Profile --- 4:3 Archive

- 4:3 canvas;
- reference dimensions configurable;
- large archival frame;
- edge annotation rail;
- calibration marks;
- optional hatching corner;
- suitable margins.

## 9.2 Profile --- 16:9 Archive Window

- widescreen canvas;
- preserve a 4:3 inner archival frame where selected;
- use side negative space intentionally;
- optionally expand outer frame;
- keep subject crop independent.

## 9.3 Profile --- 9:16 Archive Portrait

- portrait canvas;
- manually reviewed frame structure;
- subject reframe;
- annotation repositioning;
- calibration marks moved or reduced;
- subtitle safe area;
- no automatic text rotation.

## 9.4 Profile --- Printed Page on Canvas

- preserve page aspect ratio;
- position page within output canvas;
- keep paper and border page-local;
- allow composition-local subtitles or annotations.

## 9.5 Profile --- Reflowed Printed Page

- new page bounds;
- text layout re-evaluated;
- illustrations adapt independently;
- margins reviewed;
- overflow diagnostics required.

## 9.6 Profile --- Subtitle-led Vertical

- portrait output;
- subject focal point and crop;
- subtitle safe-area preset;
- profile-specific line breaks;
- shared sequence timing.

------------------------------------------------------------------------

# 10. Production recipe presets

Production recipes combine existing object, material, typography, motion
and layout presets into guided starting points.

A recipe should be transparent about what it inserts. It must not
conceal a large, uneditable scene tree behind a single "apply look"
action.

## 10.1 Recipe --- Technical Character Shot

Creates: - Technical Archive scene/assembly; - subject slot; -
ArchiveFrame; - vertical annotation rail; - calibration strip; -
optional grain/dust material.

Suggested workflow: 1. insert recipe; 2. select subject source; 3. edit
annotation; 4. set crop; 5. adjust frame; 6. choose motion or hold; 7.
save as a reusable scene preset if desired.

## 10.2 Recipe --- Printed Illustration Page

Creates: - PrintedPage; - paper material; - border; - illustration
frame; - caption and title regions.

Suggested workflow: 1. insert page; 2. choose paper; 3. add
illustration; 4. set crop; 5. edit title/caption; 6. apply halftone or
photocopy if desired; 7. adapt profile; 8. save as a scene preset.

## 10.3 Recipe --- Subtitle-led Narrative Scene

Creates: - source image/video slot; - optional subtle composition
frame; - subtitle style; - safe-area defaults; - optional subject
reframe controls.

It does not automatically create lyrics, dialogue or audio-reactive
animation. The user supplies the text and timing.

## 10.4 Recipe --- Archive Montage

Creates or suggests: - reusable technical scene source; - multiple scene
instances; - persistent frame relationship; - subtitle track or text
region; - hold/cut arrangement; - optional return-to-scene structure.

This recipe should use HENKEI's actual scene sequencing mechanism. It
must not generate a parallel timeline system.

## 10.5 Recipe --- Closing Archive Card

Creates: - blank archive or paper surface; - title/closing text; -
optional small symbol; - static hold or explicit fade; - generous
negative space.

------------------------------------------------------------------------

# 11. Exposed parameters and safe customization

## 11.1 Why exposed parameters matter

A reusable scene can contain many objects. Users should not need to open
every child just to replace the footage or change one annotation.

Expose the common controls while preserving access to the full
hierarchy.

## 11.2 Parameter layers

Three levels:

### Basic

Common creative controls: - source image/video; - title or annotation
content; - paper type; - frame colour; - subject scale/crop; - subtitle
style; - grain amount.

### Advanced

Material and composition controls: - border roughness; - inner inset; -
calibration spacing; - texture scale; - halftone frequency; - ink
density; - profile adaptation.

### Internal

Full native-object properties: - per-edge roughness; - procedural
seed; - coordinate spaces; - effect ordering; - internal masks; - child
object transforms; - animation curves.

## 11.3 Exposed parameter mapping

Every exposed parameter must map to one or more underlying native
properties.

The mapping should declare: - parameter ID; - user-facing label; - data
type; - target object/property; - default; - range/options; - unit; -
validation; - whether it is animatable; - whether it is an instance
override or source property.

Do not create a high-level slider that silently changes many unrelated
properties without documenting the mapping.

## 11.4 Parameter groups

Group controls by meaning: - Subject; - Frame; - Annotation; -
Material; - Typography; - Motion; - Layout.

Avoid one giant list of unrelated fields.

## 11.5 Parameter conflicts

If two exposed parameters affect the same underlying property, either: -
resolve them into one control; - define explicit precedence; - or report
a conflict.

Never allow conflicting controls to overwrite each other invisibly.

## 11.6 Reset behaviour

Provide: - reset parameter; - reset group; - reset all instance
overrides; - reset to source defaults; - detach from source.

These actions should be distinct and undoable.

------------------------------------------------------------------------

# 12. Linked, detached and independent preset behaviour

## 12.1 Object assembly insertion

An assembly may be inserted as: - independent editable group; - linked
reusable assembly, if HENKEI supports that model.

The insertion UI must state which behaviour will occur.

## 12.2 Scene preset insertion

A scene preset should normally create a scene instance referencing its
editable source when HENKEI's scene system supports source/instance
relationships.

The instance may override: - subject source; - crop; - transform; -
visibility; - selected text content; - selected material parameters; -
profile layout values.

Source-level structure remains shared.

## 12.3 Material application

A material may be: - linked to a reusable definition; - copied as a
local material instance; - detached into a local stack.

The user should be able to see linked versus local values.

## 12.4 Typography style application

Applying a typography style should normally update style properties on
the selected text object. It should not replace the text object, content
or timeline timing.

## 12.5 Detach

Detach converts a linked instance into a local independent copy, where
supported.

The operation must: - preserve current appearance; - copy required
editable child data; - create new IDs; - remap internal references; -
preserve external asset references; - report any unsupported external
dependencies.

## 12.6 Revert to source

A scene instance should be able to: - reset all instance overrides; -
reset selected parameter groups; - compare with source defaults.

This should not require deleting and reinserting the instance, which
could break transitions or references.

## 12.7 Linked update policy

When a source preset changes: - existing linked instances should not be
overwritten without a clear update policy; - compatible non-overridden
properties may update if the user has enabled linked updates; - local
overrides must remain; - incompatible changes require review; - a
version/diff summary should be available.

A safe default is to notify the user that a newer source version exists
and allow an explicit update.

------------------------------------------------------------------------

# 13. Preset dependency management

## 13.1 Dependencies

A preset may depend on: - native object types; - source assets; -
fonts; - material definitions; - effect modules; - masks; - scene
sources; - profile capabilities; - renderer features.

Dependencies should be declared and validated.

## 13.2 Dependency manifest

Conceptual example:

``` json
{
  "presetId": "eli-archive-character",
  "version": "1.0.0",
  "requires": {
    "objectTypes": [
      "archive-frame",
      "annotation-text",
      "calibration-marks",
      "illustration-frame"
    ],
    "materials": [
      "film-fine-monochrome"
    ],
    "fonts": [
      {
        "family": "Example Japanese Font",
        "required": false
      }
    ],
    "assets": []
  }
}
```

The exact manifest format should match HENKEI's existing dependency and
asset records.

## 13.3 Missing dependencies

When a dependency is missing: - identify it; - identify which
preset/scene uses it; - indicate whether it is required or optional; -
show fallback behaviour; - avoid silently substituting an unrelated
asset or font.

## 13.4 Asset references

Use HENKEI's canonical asset IDs. Do not store only an absolute local
path inside a preset if the existing asset system provides stable
references and relinking.

## 13.5 Font dependencies

A typography preset may reference a font family that is not installed.
The browser should display: - requested font; - fallback font; - missing
glyph warning if relevant; - whether appearance may differ.

Do not bundle or redistribute fonts without appropriate rights.

## 13.6 Dependency collection

If HENKEI supports project collection/packaging, a preset may be
included with its required assets. This must respect user ownership and
licensing constraints.

A preset should not silently copy licensed fonts or external media into
a portable package.

------------------------------------------------------------------------

# 14. Preset browser and insertion workflow

## 14.1 Browser integration

Use HENKEI's existing preset/asset browser if one exists.

The browser should support: - category navigation; - search; -
filters; - preview; - metadata; - dependency status; - insert/apply; -
favourite; - recent; - user presets.

## 14.2 Preview modes

For an object preset: - show example object; - show selected properties.

For an assembly: - show group preview; - show child hierarchy.

For a material: - show material swatches on representative black, paper
and image samples where useful.

For a scene preset: - show full composition; - show object hierarchy; -
show source/instance behaviour; - show profile compatibility.

For a recipe: - show a small step list and what will be inserted.

## 14.3 Insertion confirmation

The insertion action should clearly indicate: - insert as instance or
independent copy; - replace or add to selection; - target
parent/group; - required dependencies; - whether source remains linked.

Avoid unnecessary confirmation for simple object presets when defaults
are safe. Use a confirmation step when insertion has meaningful
source/instance or dependency consequences.

## 14.4 Insertion result

After insertion: - select the newly created instance/group; - show its
exposed parameters; - retain a path to internal children; - show
missing-dependency status; - provide "Open original" for linked scene
presets.

## 14.5 Replace content slot

For scene presets with source slots, provide a clear replace operation.

Replacing a subject/source should: - retain the surrounding frame and
annotations; - preserve instance transform where compatible; -
recalculate intrinsic dimensions; - update crop/fit; - keep other child
objects unchanged.

------------------------------------------------------------------------

# 15. Creating and maintaining user presets

## 15.1 Save object as preset

The user can save one native object with its current properties as an
object preset.

Include: - type; - selected property values; - required material
references; - preview; - name/description; - category/tags.

## 15.2 Save assembly as preset

The user can select a group and save it as an assembly.

The operation should: 1. retain hierarchy; 2. identify selected child
objects; 3. collect required material references; 4. collect external
asset dependencies; 5. choose exposed parameters; 6. create preview; 7.
validate IDs and references; 8. store a new preset definition.

## 15.3 Save scene as preset

A complete editable HENKEI scene may be published to the local preset
library.

The operation should: - preserve original scene source; - package or
reference dependencies; - define exposed instance parameters; - declare
compatible profiles; - generate a preview; - retain source identity; -
avoid flattening.

## 15.4 Save material as preset

Save current material/effect stack: - parameters; - order; - seed
behaviour; - coordinate-space defaults; - required source textures; -
preview samples.

## 15.5 Save typography style

Save style values without replacing or packaging the text content unless
the user explicitly creates a title/scene preset.

## 15.6 Save motion/transition preset

Save behaviour parameters and transition settings as editable
definitions. Avoid including source scene references that are not part
of the reusable behaviour.

## 15.7 Preset editing workflow

When editing a preset source: - show source-editing context; - identify
which instances use the source if HENKEI can enumerate them; - preserve
existing instances and overrides; - provide version/update feedback; -
allow save as new variant; - allow discard/revert.

## 15.8 Version and change summary

When updating a preset, show: - changed object types; - changed default
values; - added/removed children; - changed dependencies; -
removed/renamed properties; - migration required; - possible effect on
existing linked instances.

Do not silently update project content.

------------------------------------------------------------------------

# 16. Naming, metadata and organization

## 16.1 Naming convention

Use functional names with optional descriptive qualifiers.

Examples: - `ArchiveFrame — Fine Technical` -
`ArchiveFrame — Hand-worked` - `Calibration — Right Edge` -
`Paper — Warm Archival` - `Print — Soft Halftone` -
`Annotation — Red Vertical` - `Subtitle — Clean Narrative` -
`Scene — Technical Character` - `Scene — Printed Page`

The name should tell the user what the preset does before expressing
mood or aesthetic metaphor.

## 16.2 Description

Each preset should have a short practical description: - what it inserts
or applies; - where it is useful; - what can be edited; - what it
depends on.

## 16.3 Tags

Suggested tags: - technical; - archive; - paper; - print; - Japanese; -
vertical text; - subtitle; - illustration; - frame; - narrative; -
4:3; - 16:9; - 9:16; - editable scene; - material; - motion.

## 16.4 User organization

Support: - favourites; - recent; - custom collections; - project-local
presets; - user library; - built-in library.

Do not force users to maintain a rigid folder structure if the existing
HENKEI browser supports tags or collections.

------------------------------------------------------------------------

# 17. Quality and consistency standards

## 17.1 Preset visual standard

Every built-in preset should be reviewed for: - visual hierarchy; -
correct default scale; - appropriate negative space; - material
restraint; - typography legibility; - object naming; - editable
structure; - profile behaviour.

## 17.2 Preset structural standard

Every preset should: - use canonical native object types; - have stable
IDs within its definition; - declare external dependencies; - validate
references; - avoid hidden duplicate objects; - expose only meaningful
parameters; - preserve source/instance semantics; - include a fallback
or warning policy.

## 17.3 Avoid preset overload

A preset should solve one coherent task. Avoid creating one enormous
preset with every possible border, marker, material and typography
option.

Prefer: - a clear base assembly; - optional child assemblies; - material
assignment; - exposed parameters.

## 17.4 Visual consistency without uniformity

The library should share: - stroke and colour conventions; - parameter
naming; - material semantics; - object hierarchy rules; - profile
adaptation conventions.

But presets should not make every video look identical. Variation should
come from source images, framing, text, timing and selected
combinations.

## 17.5 Default restraint

Default presets should avoid: - maximal grain; - dense calibration
marks; - multiple simultaneous borders; - excessive annotations; -
automatic transitions; - constant movement; - arbitrary extra text.

Users can increase complexity intentionally.

------------------------------------------------------------------------

# 18. Test strategy

## 18.1 Preset insertion tests

Test: - insert object preset; - insert assembly as independent copy; -
instantiate scene preset; - apply material; - apply typography style; -
apply motion behaviour; - apply transition; - add composition profile.

Verify that each operation uses the correct semantic type.

## 18.2 Editability tests

For every assembly/scene preset: 1. insert; 2. select child; 3. edit
child property; 4. save; 5. reopen; 6. inspect hierarchy; 7. edit source
if linked; 8. return; 9. verify instance inspector restoration.

## 18.3 Independence tests

Insert two instances of the same scene source: - change one instance
crop; - change one annotation override; - change one profile override; -
verify the other instance remains unchanged; - edit the shared source; -
verify update behaviour; - verify local overrides remain.

## 18.4 Dependency tests

Test: - missing texture source; - missing font; - unsupported
material; - missing scene source; - renamed asset; - relinked asset; -
preset version mismatch.

Verify clear diagnostics and no silent flattening.

## 18.5 Profile tests

Insert representative presets into: - 4:3; - 16:9; - 9:16; - square.

Verify: - frame policy; - page ratio; - subject crop; - vertical
Japanese text; - subtitle position; - texture scale; - object bounds.

## 18.6 Save/load and migration

Test: - save user preset; - close/reopen; - instantiate again; - edit
preset version; - migrate older preset; - preserve unknown metadata; -
verify dependent scene instances.

## 18.7 Preset quality suite

Maintain a reference project containing: - Technical Archive character
scene; - minimal Technical Archive scene; - Printed Memory single
page; - multi-panel page; - title page; - subtitle-led scene; - minimal
end card; - material samples; - typography samples.

Use rendered screenshots and object hierarchy checks. Visual-only
regression is not sufficient: editability and dependency correctness
must also be tested.

------------------------------------------------------------------------

# 19. Implementation sequence for HENKEI

Before each milestone, inspect the current HENKEI implementation and map
these responsibilities onto existing systems.

## L1 --- Preset architecture audit

Inspect: - current preset types; - scene preset/source relationship; -
instance creation; - asset browser; - user preset storage; - exposed
parameters; - dependency handling; - "Open original"; - source-editor
return state; - property-inspector restoration.

Deliver: - mapping of the taxonomy to existing HENKEI types; - current
capability list; - gaps; - migration/integration risks.

Acceptance: - no duplicate preset registry planned without need; -
source/instance lifecycle is documented.

## L2 --- Shared metadata and categorization

Deliver: - stable preset identity; - type/category metadata; -
descriptions/tags; - preview reference; - compatibility/dependency
status; - version information.

Acceptance: - existing presets load; - new categories do not break
current browser; - display names remain independent from IDs.

## L3 --- Object and assembly presets

Deliver: - ArchiveFrame variants; - PrintedBorder variants; -
CalibrationMarks; - HatchingPattern; - Vertical Annotation Rail; -
Calibration Strip; - Technical Frame Assembly; - Printed Page Skeleton.

Acceptance: - insertion produces editable native objects; - child
hierarchy is preserved; - IDs are safely created/remapped; - save/load
works.

## L4 --- Material and typography presets

Deliver: - Paper material library; - Film/Surface material library; -
Print treatment library; - Annotation and title styles; - Metadata and
subtitle styles.

Acceptance: - application is non-destructive; - material/style
references are visible; - text content remains intact; - dependencies
are reported.

## L5 --- Scene presets and smart-object lifecycle

Deliver: - Technical Archive scene presets; - Printed Memory page
presets; - subtitle-led narrative scene; - blank archival surface; -
minimal end card; - source/instance exposed parameters.

Acceptance: - instances link to editable source where supported; - Open
original works; - instance inspector restores after return; - source
edits do not erase local instance overrides.

## L6 --- Motion and transition presets

Deliver: - Static Hold; - Slow Subject Zoom; - Slow Pan; - Framing
Shift; - Text Fade; - Column Reveal; - Page Exploration; - basic
transition presets.

Acceptance: - presets create editable animation/transition data; - no
audio-reactive mapping is introduced; - source scenes remain editable.

## L7 --- Browser and authoring workflow

Deliver: - integrated preset browser categories; - search/filter; -
preview; - insert/apply modes; - save as preset; - dependency status; -
favourites/recent; - user collections.

Acceptance: - the browser uses existing HENKEI workflows; - insertion
clearly distinguishes linked instance from independent copy; - user
presets survive reload.

## L8 --- Validation and library quality pass

Deliver: - preset validator; - dependency audit; - visual reference
compositions; - editability tests; - profile compatibility checks; -
version migration tests.

Acceptance: - all built-in presets are valid; - no preset is silently
flattened; - source/instance and "Open original" flows pass regression
tests.

------------------------------------------------------------------------

# 20. Failure patterns and corrections

  --------------------------------------------------------------------------
  Failure                 Likely cause               Correction
  ----------------------- -------------------------- -----------------------
  Preset inserts a        Preset stores only a       Store native object
  flattened picture       preview render             hierarchy or editable
                                                     scene source

  Every preset creates a  Instance/source semantics  Support linked scene
  new scene copy          are not distinguished      instances and
                                                     independent assemblies
                                                     as separate operations

  "Open original" is      Scene preset has no        Preserve the source
  unavailable             editable source identity   scene reference

  Returning loses         Navigation context is not  Persist parent
  instance inspector      restored                   selection/instance
                                                     context

  Editing one instance    Local overrides write into Separate source
  changes all instances   the source                 properties from
                                                     instance overrides

  Editing the source      Update merge is            Preserve compatible
  destroys instance       destructive                local overrides and
  values                                             show version
                                                     differences

  Material preset changes Shared material scope is   Make linked/local
  unrelated objects       implicit                   material assignment
                                                     explicit

  Typography preset       Style and content are      Apply style properties
  replaces text           conflated                  without replacing
                                                     content

  Assembly is hard to     Children are hidden or     Expose hierarchy and
  edit                    flattened                  edit-contents mode

  Browser preview hides   Thumbnail treated as       Show object type,
  dependencies            complete metadata          editability and
                                                     dependency status

  Preset breaks in        No profile                 Declare profile support
  portrait output         compatibility/adaptation   and review overrides
                          rules

  User cannot share a     Dependencies are not       Add dependency manifest
  preset                  collected                  and validation

  Built-in update changes Linked update is automatic Use explicit
  old projects            and destructive            update/version
  unexpectedly                                       migration workflow

Too many similar        No functional              Use narrow
  presets                 categorization             task-oriented variants
                                                     and consistent naming
  --------------------------------------------------------------------------

------------------------------------------------------------------------

# 21. Chapter 09 acceptance contract

## HENKEI integration

- [ ] Uses HENKEI's existing scene/preset and asset architecture.
- [ ] Does not create a parallel preset browser or project format.
- [ ] Preserves Open original.
- [ ] Preserves instance-level inspector restoration.
- [ ] Preserves source/instance distinction.
- [ ] Reuses canonical asset records.

## Preset taxonomy

- [ ] Object, assembly, material, typography, motion, transition,
    profile, scene and recipe presets are distinct.
- [ ] Preset identity is stable and versioned.
- [ ] Categories/search/tags are available.
- [ ] Dependencies and compatibility are declared.

## Editability

- [ ] Object presets create native objects.
- [ ] Assembly presets preserve child hierarchy.
- [ ] Scene presets remain editable sources.
- [ ] Material presets remain parameterized.
- [ ] Typography styles do not replace text content.
- [ ] Motion/transition presets remain editable.

## Source and instance

- [ ] Linked scene instances reference the editable source.
- [ ] Independent assemblies generate new identities.
- [ ] Instance overrides remain local.
- [ ] Source editing does not destroy local overrides.
- [ ] Detach and revert operations are explicit.
- [ ] Preset updates do not silently mutate existing projects.

## Dependencies

- [ ] Assets use canonical HENKEI records.
- [ ] Required fonts/materials/object types are declared.
- [ ] Missing dependencies are reported.
- [ ] Licensing constraints are respected.
- [ ] Preset migration is validated.

## Browser and authoring

- [ ] Preview and metadata are visible.
- [ ] Insertion mode is clear.
- [ ] User can save objects, assemblies and scenes as presets.
- [ ] Exposed parameters map to real native properties.
- [ ] Preset source and instance editing workflows are navigable.

## Quality

- [ ] Built-in presets are visually reviewed.
- [ ] 4:3, 16:9, 9:16 and square profiles are checked.
- [ ] Save/load and migration tests pass.
- [ ] No preset depends on flattening for basic functionality.

------------------------------------------------------------------------

# 22. Chapter 09 summary and handoff to Chapter 10

Chapter 09 defines the eli_lab Visual Language Toolkit as a reusable
native library inside HENKEI.

The library contains several distinct reusable types: - native object
presets; - assemblies; - material presets; - typography styles; - motion
behaviours; - transition presets; - composition profiles; - complete
editable scene presets; - production recipes.

The most important product distinction is between **an editable source
scene and an instance of that scene**. Scene presets must work with
HENKEI's existing source/instance model, "Open original" editing flow
and restored instance-level inspector. Assemblies, materials, styles and
behaviours must also remain editable through their native systems.

The library should provide useful starting configurations without
forcing a fixed visual result. A preset can establish the frame, paper,
typography and hierarchy; the user remains responsible for the subject,
crop, narrative timing, text and final composition.

The next chapter should bring the production bible back to actual
making: - complete shot-building recipes; - Technical Archive
construction from a blank HENKEI project; - Printed Memory page
construction; - subtitle-led narrative scene assembly; - multi-scene
montage; - profile adaptation; - practical material combinations; -
reusable preset authoring; - review and export checklists; -
troubleshooting; - sample project specifications; - end-to-end
acceptance projects.

**Chapter 10 --- Practical Production Recipes, Reference Builds and
End-to-End HENKEI Workflows.**
