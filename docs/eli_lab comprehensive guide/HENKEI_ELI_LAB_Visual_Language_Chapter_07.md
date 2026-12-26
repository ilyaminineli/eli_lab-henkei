# eli_lab Visual Language

## Production Bible --- Chapter 07: Transitions, Montage and Editing Grammar

**Document status:** Editorial system and HENKEI integration
specification\
**Version:** 1.2 --- 26 December 2026\
**Parent application:** HENKEI video editor\
**Visual-language source:** eli_lab Visual Language, Chapters 01--06\
**Implementation target:** HENKEI's existing scene, object, asset,
preset, composition and playback architecture\
**Primary objective:** Define how HENKEI connects shots, editable
scenes, scene presets, page compositions, subtitles and visual holds
while preserving the eli_lab balance of controlled graphic structure and
imperfect physical imagery.

------------------------------------------------------------------------

# 0. Scope and HENKEI integration rules

This production bible is specifically for **HENKEI**. eli_lab Visual
Language is the art-direction and production system that HENKEI should
support as part of its existing editing environment. It is not a
proposal for a separate generic video editor.

This distinction governs every implementation recommendation in this
chapter and all later chapters.

HENKEI already has its own project structure, scene/object concepts,
asset handling, property inspection, preset behaviour and editing
workflows. New capabilities must be integrated into those systems. Do
not create a parallel scene graph, duplicate preset library, second
asset registry, separate property-inspector architecture, alternate
project format or disconnected timeline just to implement the visual
language.

The architecture names used below---such as `SceneTransition`,
`SubtitleEvent`, `TransitionPreset` and `ShotConnection`---are
**conceptual responsibility names**. They are not instructions to
introduce new classes or schemas with those exact names if HENKEI
already has equivalent structures. During implementation, map each
responsibility onto the closest existing HENKEI concept and extend it
only where necessary.

## 0.1 Binding HENKEI constraints

- Preserve HENKEI's existing architecture and the user's active
    working branch.
- Do not create a disconnected editor, prototype shell or parallel
    project model.
- Do not replace HENKEI's scene/object/preset system with generic
    schemas from this production bible.
- Reuse HENKEI's existing asset library, canonical asset records and
    import pipeline.
- Reuse the existing object/property-inspector and "Open original"
    editing flow.
- Treat editable scenes and scene presets as related first-class
    content: a scene preset must remain an editable source, not a
    flattened template.
- Preserve source/instance relationships when a scene or preset is
    opened, edited, reused or returned to its parent composition.
- Preserve HENKEI's smart-object/source-editing semantics. If a
    transition references a scene instance, it must not destroy the
    relationship to the editable original.
- Do not flatten transitions or compositions into raster/video assets
    as the default representation.
- Inspect HENKEI's current implementation before mapping any
    conceptual object or transition type to code.
- Extend existing functionality where it exists; do not implement a
    second version of the same feature.
- Keep scene content, transition behaviour, timing and presentation
    data distinguishable so they can be edited independently.

## 0.2 Scene/preset meaning in HENKEI

In HENKEI, scenes are not merely disposable timeline clips. A scene can
also be an editable composition/preset that is opened and modified as an
original source. This is essential to the Visual Language system.

For this chapter, use the following conceptual distinction:

- **Scene source:** the original editable scene definition.
- **Scene instance:** a use of that scene inside another composition
    or playback sequence.
- **Shot:** a bounded visual presentation, which may reference
    footage, a still, an object group or a scene instance.
- **Scene sequence:** an ordered narrative arrangement of scenes/shots
    using HENKEI's existing playback/composition structure.
- **Transition:** an editable relationship between an outgoing visual
    state and an incoming one.

These are semantic roles, not a mandate for five new runtime types. If
HENKEI's existing scene system already distinguishes source and
instance, reuse it. If it does not, identify the smallest extension that
preserves editability and source identity.

## 0.3 "Open original" is mandatory to preserve

The existing "Open original" concept must continue to work when
transitions and montage are introduced.

When a scene instance or reusable scene preset is selected: 1. the user
can open the original editable scene; 2. the source scene retains its
object hierarchy and native properties; 3. editing the source does not
replace it with a flattened image; 4. returning to the parent
composition restores the correct instance-level inspector; 5.
instance-specific overrides remain distinguishable from source
properties; 6. the parent composition reflects source changes according
to HENKEI's established reference/update model; 7. transitions that
reference the instance remain connected and valid.

Do not let transition editing bypass, weaken or duplicate the
source-editor transition flow.

## 0.4 Do not assume a conventional NLE timeline

Chapter 05 described narrative timing, shots, subtitle events and
editing operations. These responsibilities may be represented through
HENKEI's current composition, scene, playback or sequencing systems.

Before implementation, inspect the current HENKEI model and answer: -
Does it already have a scene playback order? - Does it already have a
time-based composition or animation duration? - Does it already
represent scene instances or reusable presets? - How are object timing
and source timing currently stored? - Does it have an existing
transition mechanism? - Where are subtitle-like text objects
represented? - How does the application save and restore scene edit
context?

If a capability exists, use it. If timing/sequence support is missing,
add only the minimal compatible structure required for the intended
feature. Do not introduce a full NLE track/timeline architecture unless
that is a separate, explicitly approved HENKEI product decision.

## 0.5 Core editorial principle

> A transition should express a relationship between two visual or
> narrative states. It should not exist merely to decorate the boundary
> between clips.

The primary transition is the hard cut. A direct cut can be more
expressive than a page-turn animation, distortion or elaborate dissolve.
Long holds, text persistence, repeated images and abrupt changes are
equally important parts of the editing grammar.

The subtitle-led, narrative-oriented approach associated with Eikyotan
should be supported through precise control of: - when text begins; -
whether it persists across a visual cut; - whether an image changes
before or after a line; - how long the viewer can read; - whether the
text disappears before the shot; - whether a line continues into another
scene; - where the viewer's attention moves after the text is removed.

## 0.6 Audio scope

This is a video and narrative editing specification. It does not require
automatic beat detection, audio-reactive transitions, music-driven cut
placement or waveform-to-visual mapping.

Audio may remain available as a conventional source/playback track for
dialogue, soundtrack placement, scrubbing and manual synchronization.
Transition recommendations must be based on visual and narrative
structure, not an assumed musical beat.

------------------------------------------------------------------------

# 1. Editing grammar: the relationship between visual states

## 1.1 A cut changes what the viewer sees

A cut may change: - source image; - scene instance; - subject scale; -
camera/crop; - page; - location; - graphic composition; - subtitle; -
colour/material state; - narrative point of view.

A cut does not need to change every one of these. Some elements may
persist while others change.

The editor should allow the creator to decide which layers are replaced
and which remain continuous.

## 1.2 Continuity is selective

Continuity can exist in several independent dimensions:

  -----------------------------------------------------------------------
  Continuity type                     What remains continuous
  ----------------------------------- -----------------------------------
  Visual continuity                   Frame, border, palette or
                                      composition structure

  Subject continuity                  Same person/object/illustration

  Spatial continuity                  Apparent position or location

  Graphic continuity                  Technical marks, page border or
                                      annotation

  Text continuity                     Subtitle or annotation remains
                                      visible

  Temporal continuity                 A motion or state continues across
                                      the edit

  Material continuity                 Paper/film texture remains attached
                                      to the same surface

Narrative continuity                The same thought or event continues
                                      despite a visual change
  -----------------------------------------------------------------------

The editor should not treat continuity as a binary property of the whole
composition. It should be possible for the footage to cut while the
subtitle persists, or for a page to change while the outer frame remains
fixed.

## 1.3 Editing hierarchy

The recommended order of attention is: 1. narrative image or subject; 2.
subtitle or authored text; 3. meaningful change in framing or
composition; 4. technical/archival graphic layer; 5. incidental material
movement.

This is a default, not a rigid hierarchy. A title card or technical
insert can deliberately place typography or graphics first.

## 1.4 Hold as an editorial event

A hold is a deliberate continuation of the current visual state.

A hold may contain: - a static image; - a moving source inside a static
frame; - a page; - a subtitle; - an empty paper surface; - a black
field; - an animated annotation; - a complete absence of movement.

The editor should make extending a hold easy without forcing an entrance
or exit animation.

## 1.5 Negative information and absence

An edit can remove information: - subtitle disappears while image
remains; - image cuts to black; - image disappears but paper remains; -
technical frame remains around an empty aperture; - page remains with no
illustration; - one graphic layer disappears while the rest of the
composition is unchanged.

These are valid narrative states. They should be achievable by hiding or
changing the relevant native object, not by replacing the entire
composition with a pre-rendered image.

------------------------------------------------------------------------

# 2. HENKEI scene, source and instance relationships

## 2.1 Use the existing scene model

A transition may connect two scene instances, but it must reference
HENKEI's existing scene representation. It must not introduce a second
scene document or alternative source registry.

If HENKEI already has an object that represents a scene instance,
transition relationships should point to that object's stable identity.

## 2.2 Scene source versus instance properties

Separate: - properties owned by the original scene; - properties owned
by a particular instance; - properties owned by a transition; -
properties owned by the parent composition or playback arrangement.

Example:

``` text
Scene Source: "Printed Page — 01"
  ├── PaperSurface
  ├── PrintedBorder
  ├── IllustrationFrame
  └── PageText

Scene Instance: "Page 01 — Sequence A"
  ├── source reference → Printed Page — 01
  ├── instance position/scale overrides
  └── playback/visibility context

Transition
  ├── outgoing instance reference
  ├── incoming instance reference
  └── transition parameters
```

This is a conceptual relationship diagram. Use HENKEI's actual
source/instance structures where available.

## 2.3 Editing the original scene

Opening the original source must not accidentally edit an unrelated
instance override or parent transition. The editor should show clear
context: - editing original source; - editing current instance; -
editing transition; - editing parent composition.

Returning from original-source editing must restore the instance-level
selection and inspector context, as required by HENKEI's Smart Object
Inspector Restoration work.

## 2.4 Repeated scene use

The same editable scene source may be used several times: - at different
points in a sequence; - with different instance crops; - at different
durations; - with different transition neighbours; - with
profile-specific framing.

Editing the source should update all linked instances according to
HENKEI's reference semantics. Instance-level overrides should not be
overwritten unless the changed source property invalidates them.

## 2.5 Deletion and broken references

If a scene source or instance is deleted: - detect transitions that
reference it; - show affected relationships; - provide a repair or
replacement workflow; - do not silently remove transition data; -
preserve recoverable references where possible.

------------------------------------------------------------------------

# 3. Transition taxonomy

The transition library should remain small and meaningful. The
transition object is an editable instruction, not a pre-rendered clip.

## 3.1 Hard cut

**Definition:** Immediate replacement of outgoing visual content with
incoming visual content.

Role: - direct narrative progression; - abrupt contrast; - page
change; - scene change; - visual interruption; - clean editorial rhythm.

Requirements: - zero transition duration; - precise cut point; - no
interpolation; - can preserve independent overlay/text layers; - must
not force all composition layers to change simultaneously.

Hard cut should be the default operation when one shot follows another.

## 3.2 Cross dissolve

**Definition:** Outgoing content fades down while incoming content fades
up over an overlap interval.

Use: - memory-like transitions; - soft relation between two images; -
gradual scene change; - image-to-image or page-to-page blending.

Controls: - duration; - curve; - midpoint behaviour; - layer scope; -
whether persistent overlays are excluded; - whether both sources are
evaluated simultaneously.

Do not use as a default between every pair of scenes.

## 3.3 Fade to black

**Definition:** Current visual state fades to black, optionally followed
by a separate incoming appearance.

Controls: - fade-out duration; - fade-in duration; - hold duration at
black; - affected content/group; - whether subtitles remain visible; -
whether outer frame remains visible.

Black should be a real, editable transition surface or render state, not
an unexplained empty gap.

## 3.4 Fade to paper

**Definition:** Current state fades to a specified paper colour or
`PaperSurface`.

This is particularly relevant to Printed Memory compositions.

Controls: - target paper/material reference; - fade duration; - hold
duration; - affected layers; - whether text or border persists; -
optional transition into another page.

The paper target should be editable and should reuse HENKEI's material
system.

## 3.5 Mask reveal

**Definition:** Incoming content becomes visible through an editable
mask.

Possible shapes: - rectangle; - inset rectangle; - line/wipe; -
ellipse; - polygon; - custom path; - page-shaped mask; - imported matte.

Controls: - mask source/geometry; - direction; - start/end bounds; -
feather; - expansion; - duration; - easing; - layer scope.

Mask reveal should use HENKEI's existing mask/geometry capabilities
where they exist.

## 3.6 Page reveal

**Definition:** A new `PrintedPage` or page-like scene becomes visible
through a restrained mask, crop or movement.

This is not automatically a physical page-turn effect. A direct page
change may be more consistent with the eli_lab visual language.

Controls: - page instance; - reveal direction; - mask bounds; - movement
distance; - duration; - easing; - whether page texture remains stable; -
whether external subtitles persist.

## 3.7 Frame-preserving content change

**Definition:** The content inside an `ArchiveFrame` changes while the
frame and selected technical elements remain visible.

This is an important native behaviour.

Examples: - the footage changes while the outer frame remains; - the
subject changes while calibration marks remain; - a different
illustration appears inside the same aperture; - the inner crop changes
while the outer border stays fixed.

This should be represented through independently editable scene/object
instances and their visibility/transition state---not by flattening the
full composition.

## 3.8 Exposure interruption

**Definition:** A brief exposure, opacity or visibility event interrupts
a visual state before it returns or changes.

Use sparingly: - short archival interruption; - deliberate
discontinuity; - transition to a new shot; - momentary absence.

Controls: - affected group; - intensity; - duration; - direction; -
curve; - seed only if procedural variation is actually used.

Do not turn it into a generic glitch effect.

## 3.9 Subtitle bridge

**Definition:** A subtitle or phrase remains visible while the
underlying scene/shot changes.

This is a narrative relationship, not a conventional dissolve.

Requirements: - subtitle timing independent from shot timing; - no
automatic subtitle re-entry at each cut; - stable profile-aware
positioning; - optional text animation only at the event's actual
start/end; - text style remains editable.

## 3.10 Match cut

**Definition:** Two shots connect through a visual similarity such as: -
similar position; - similar scale; - similar shape; - similar framing; -
repeated graphic structure; - similar colour block; - corresponding
page/illustration placement.

A match cut is usually a hard cut with deliberate compositional
matching. It does not require a separate render effect.

The editor can support match-cut alignment guides and saved reference
transforms.

## 3.11 Return cut

**Definition:** The edit returns to a previously used shot, page or
scene source.

The returning instance may use: - identical framing; - a new crop; -
different subtitle context; - different duration; - changed scene
properties.

Reuse the source/instance model. Do not flatten the first occurrence to
make a duplicate.

## 3.12 Transition selection rules

The editor may suggest a transition based on the selected operation, but
should not automatically choose a decorative effect.

Recommended defaults: - adjacent content: hard cut; - deliberate soft
relation: cross dissolve; - scene pause: fade to black or paper; -
content inside persistent frame: frame-preserving change; - subtitle
across cut: subtitle bridge; - page replacement: hard cut or simple mask
reveal; - visual correspondence: match cut.

------------------------------------------------------------------------

# 4. Transition scope and layer persistence

## 4.1 Scope is explicit

Every transition must declare what it changes.

Possible scopes: - source/footage only; - selected scene instance; -
page contents; - selected object group; - full scene composition; -
selected overlay groups; - subtitle/text; - final composite.

The UI should show the affected objects or groups before the user
commits the transition.

## 4.2 Persistent overlays

The following may persist across a visual cut: - outer `ArchiveFrame`; -
`PrintedBorder`; - calibration marks; - annotation text; - metadata; -
subtitle event; - page surface; - selected material overlays.

Persistence should be explicit. A layer should not persist simply
because it happens to be visually above another layer in the hierarchy.

## 4.3 Transition groups

A transition may target a group of objects. The group may already exist
in HENKEI's scene/object hierarchy.

Do not create a parallel transition-only group hierarchy if normal
HENKEI grouping can represent the same membership.

## 4.4 Layer persistence table

A transition UI may show a simple checklist:

  Element                          Outgoing     Incoming             Persist
  ------------------------ ---------------- ------------ -------------------
  Footage / illustration                Yes          Yes                  No
  Outer archive frame                Shared       Shared                 Yes
  Calibration marks                  Shared       Shared                 Yes
  Subtitle                   Existing event   Same event                 Yes
  Page surface                     Old page     New page                  No
  Global film texture                Shared       Shared   Profile-dependent

This is an illustrative interface. Actual source/instance relationships
remain in HENKEI's native document model.

## 4.5 Persistence and source editing

If a persistent object belongs to a scene source, the system must not
silently move it into the parent composition when a transition is
created. Its ownership should remain clear.

A scene-level persistent frame may be reused through a shared source
scene or an instance relationship. The transition should not duplicate
the object hierarchy merely to keep the frame visible.

------------------------------------------------------------------------

# 5. Montage patterns

Montage is the arrangement of visual states over time. It includes shot
choice, duration, repetition, pause and text placement---not only
transitions.

## 5.1 Hold → Cut → Hold

A foundational pattern: 1. hold the current image; 2. allow the viewer
to observe or read; 3. cut directly to a new image; 4. hold again.

This often communicates more clearly than an animated transition.

HENKEI should make duration adjustment simple and preserve the current
composition while the hold is extended.

## 5.2 Image-first reveal

1. New image appears.
2. Viewer observes the image without explanatory text.
3. Subtitle/annotation appears after a deliberate delay.
4. Text remains long enough to read.
5. Text exits or persists into the next visual state.

## 5.3 Text-first reveal

1. The image holds or remains neutral.
2. A phrase appears.
3. Viewer reads the phrase.
4. The image changes or reveals information.
5. Subtitle may remain or disappear.

This is especially useful for narrative, diary-like or reflective
sequences.

## 5.4 Subtitle bridge montage

1. Subtitle begins over shot A.
2. Shot A cuts to shot B while subtitle remains.
3. Shot B continues the visual narrative.
4. Subtitle ends at its authored time.
5. Image remains for an additional hold if required.

The subtitle event must not be duplicated or restarted at the cut.

## 5.5 Repetition with variation

The same source scene may recur with: - a different crop; - a different
duration; - a changed annotation; - a different subtitle; - a different
material treatment; - a different transition neighbour.

Reuse the existing scene source and create separate instances/overrides.
Avoid creating disconnected duplicates of the source scene.

## 5.6 Page sequence

A page sequence can be: - one page per shot; - one page held for a long
duration; - page with changing illustration; - page with changing
text; - two pages in one wide composition; - page fragments intercut
with footage.

A hard cut is the default page change. A mask reveal or dissolve should
be an intentional choice.

## 5.7 Subject-framing progression

A series of shots may change subject scale: - distant; - medium; -
close; - detail; - return to distant.

This can create narrative progression without changing the outer visual
system. HENKEI should preserve frame and annotation objects while the
subject's crop/transform changes.

## 5.8 Static-image montage

Still images may be edited as separate shots. Each may have: - static
hold; - slow camera-like movement; - crop change; - subtitle; - page
treatment; - material stack.

The editor should not force movement onto every still image.

## 5.9 Interruption and return

A stable visual system may be interrupted by: - black; - blank paper; -
isolated text; - a raw source image; - a different aspect ratio within
the composition; - an unframed shot.

The original visual system may then return. This contrast can be
narratively meaningful.

## 5.10 Negative-space montage

A sequence may deliberately reduce content: - remove subject; - retain
frame; - remove annotation; - leave only paper; - show a blank field; -
hold after text has disappeared.

The editor should make this possible by independently changing object
visibility or scene instance state.

------------------------------------------------------------------------

# 6. Subtitle and narrative editing grammar

## 6.1 Subtitle is independent from the cut

A subtitle event is timed in the sequence or HENKEI's equivalent
temporal context, not hard-wired to one source shot.

A subtitle can: - begin before a cut; - end after a cut; - remain during
a fade; - appear over a blank field; - persist while footage changes; -
be removed while the image continues.

## 6.2 Event stages

A subtitle may include: 1. pre-entry; 2. entrance; 3. reading hold; 4.
exit; 5. post-exit image hold.

Not every event needs all stages. A hard appearance and hard
disappearance are valid.

## 6.3 Subtitle-to-shot relationship

A subtitle may optionally be associated with: - a sequence range; - a
scene; - a shot; - a page; - a specific narrative beat.

This association is semantic metadata, not a requirement that the event
stop when the associated shot ends.

## 6.4 Continuity across cuts

When a subtitle crosses a cut: - its start/end timing remains
unchanged; - its entrance does not restart; - its exit does not
restart; - its position uses its selected anchor policy; - its style
remains consistent unless a deliberate profile or scene override exists.

## 6.5 Subtitle placement as editorial composition

Subtitles may be: - bottom-centred; - bottom-aligned but offset; -
placed near the subject; - aligned with a printed page; - vertically
arranged where intentionally designed; - placed in a deliberately empty
region.

Default safe-area placement remains available, but should not prevent
deliberate editorial positioning.

## 6.6 Subtitle contrast and material

Subtitles over textured footage should remain readable. Texture
treatment should not automatically degrade all text.

Support: - clean subtitle style; - outline; - shadow; - subtle backing
surface; - printed-page caption treatment; - custom profile placement.

## 6.7 Subtitle-led sequence workflow

A practical HENKEI workflow: 1. establish scene/shot order using
existing scene and composition tools; 2. create subtitle events or text
objects with temporal ranges; 3. adjust their timing independently of
the visual cuts; 4. set line breaks and Japanese typesetting; 5. decide
which events persist across cuts; 6. add entrance/exit behaviour only
where useful; 7. review at normal playback speed; 8. extend image holds
independently from subtitle duration.

The workflow should reuse Chapter 04's text model and Chapter 05's
timing semantics.

------------------------------------------------------------------------

# 7. Transition behaviour and data representation

## 7.1 Conceptual transition record

A transition needs enough information to describe: - identity; - type; -
outgoing content reference; - incoming content reference; - temporal
interval; - affected scope; - parameters; - easing; - persistence
rules; - profile overrides.

A conceptual record:

``` json
{
  "id": "transition_...",
  "type": "cross-dissolve",
  "outgoingRef": "scene_instance_A",
  "incomingRef": "scene_instance_B",
  "start": 4.0,
  "duration": 0.6,
  "scope": {
    "mode": "selected-groups",
    "groups": ["footage_group"]
  },
  "curve": "linear",
  "persistentRefs": ["archive_frame", "subtitle_event_01"]
}
```

This is an explanatory example, not a required schema or a
recommendation to create these exact fields. Map the information onto
HENKEI's existing temporal and object structures.

## 7.2 Hard cut representation

A hard cut may require no transition object at all if HENKEI's existing
ordering and timing model already represents it. Do not add redundant
zero-duration transition records unless the application needs them for
explicit editing metadata.

## 7.3 Non-destructive transition evaluation

A transition should be evaluated at the current time from its parameters
and references.

It should not: - replace the scene source; - rasterize scene
instances; - discard object properties; - delete original footage; -
merge subtitles into video; - overwrite the source preset.

## 7.4 Transition parameters

Common parameters: - duration; - easing/curve; - start/end; - scope; -
opacity/blend mode; - mask reference; - direction; - target surface; -
persistent elements; - optional profile override.

Type-specific parameters: - dissolve progress; - mask geometry; -
exposure value; - page movement; - frame/aperture bounds.

## 7.5 Transition handles

The editor may expose: - incoming handle; - outgoing handle; - overlap
region; - cut point; - duration grip; - midpoint; - effect-scope
indicator.

For hard cuts, show a cut marker rather than a fake transition block.

## 7.6 Overlap and duration constraints

If two source instances overlap, the editor must define whether: - both
are rendered and composited; - one is hidden until transition start; -
the transition controls visibility; - group-level compositing applies.

Do not infer overlapping visual behaviour solely from timeline geometry.

------------------------------------------------------------------------

# 8. HENKEI UI integration

## 8.1 Use existing editor panels

Transition and montage controls should appear in HENKEI's existing
editing interface.

Potential locations, depending on current implementation: -
scene/sequence arrangement area; - object or scene property inspector; -
context menu for adjacent scene instances; - existing animation/timing
panel; - subtitle/text editing panel; - scene preset/asset browser.

Do not create a separate standalone transition editor unless HENKEI's
existing interface cannot reasonably host the workflow.

## 8.2 Selecting a transition

When a transition is selected, the inspector should show: - transition
type; - outgoing/incoming references; - duration; - timing curve; -
affected scope; - persistent elements; - transition-specific
parameters; - profile overrides; - source/instance status.

If the transition references a reusable scene, the inspector should
provide a clear route to the editable source without losing transition
selection context.

## 8.3 Selecting a scene instance

The inspector should distinguish: - instance properties; - source scene
properties; - transition relationship; - parent composition properties.

This is necessary to preserve the "Open original" behaviour and the
restored instance-level inspector after returning from source editing.

## 8.4 Transition application flow

Recommended interaction: 1. select adjacent scene/shot instances; 2.
choose a transition or retain the default hard cut; 3. set transition
scope; 4. set duration if applicable; 5. inspect persistent layers; 6.
preview at the transition midpoint and boundaries; 7. commit as one
undoable change.

The workflow must not duplicate or flatten the scene instances.

## 8.5 Timeline or sequence representation

Use HENKEI's existing timeline/sequence representation if available.

If a new temporal view is required, it should be an integrated view over
the same document and object IDs---not a separate source of truth.

The user should be able to understand: - which content
precedes/follows; - where a transition occurs; - what persists; - where
subtitle events cross cuts; - where holds and scene markers are placed.

## 8.6 Undo/redo

Transition operations should be undoable: - applying a transition; -
changing type; - changing duration; - changing scope; - changing
persistence; - splitting/removing an overlap; - moving a cut.

A complete transition creation should generally be one logical undo
step.

------------------------------------------------------------------------

# 9. Interaction with HENKEI's editable presets and smart objects

## 9.1 Scene preset remains editable

A scene preset used in a montage must retain its original editable
object hierarchy. Applying a transition should not convert it into a
static image or video.

## 9.2 Transition preset versus scene preset

These are distinct concepts:

- **Scene preset:** reusable editable visual composition.
- **Transition preset:** reusable behaviour that connects two visual
    states.
- **Material preset:** reusable surface or reproduction treatment.
- **Typography preset:** reusable text styling/layout configuration.

Do not store transition logic inside a flattened scene preset unless the
transition is intentionally part of that scene's own internal animation.

## 9.3 Nested composition

A scene may contain its own internal animation or transition-like
reveal. That internal behaviour belongs to the scene source.

A parent-level transition between two instances belongs to the parent
sequence/composition.

The editor should show which level is being edited.

## 9.4 Source edit while used in transitions

When the user opens the original scene and edits it: - the transition
references remain valid; - instance timing remains unchanged; - source
updates are propagated under HENKEI's source/instance rules; -
transition-specific values are not overwritten; - the parent composition
remains navigable; - returning restores instance inspector context.

## 9.5 Preset dependency reporting

If a scene preset depends on fonts, image assets, masks or material
presets, transition rendering should still use those dependencies
through HENKEI's existing asset/dependency system.

The transition itself should not create duplicate dependency records for
source content it does not own.

------------------------------------------------------------------------

# 10. Transition and montage recipes

These recipes describe visual outcomes and editing decisions. They are
not assumptions about HENKEI's current UI labels.

## 10.1 Technical Archive --- fixed frame, changing subject

1. Create or select an editable Technical Archive scene source.
2. Keep the outer `ArchiveFrame` and calibration objects in the scene
    hierarchy.
3. Place the first footage/subject instance inside the aperture.
4. Duplicate or create another scene/shot instance using the same
    source structure where appropriate.
5. Replace or reframe only the inner footage/subject.
6. Use a hard cut or short dissolve on the footage scope.
7. Keep the outer frame and selected annotations persistent.
8. Verify that both scene instances remain independently editable.

## 10.2 Technical Archive --- subtitle bridge

1. Place two scene/shot instances consecutively.
2. Create one subtitle event that spans the boundary.
3. Set the subtitle to remain visible over the cut.
4. Do not restart its entrance at the second scene.
5. Keep the outer frame persistent if this is the intended visual
    continuity.
6. End the subtitle at its authored time.
7. Continue the image hold if the narrative requires it.

## 10.3 Printed Memory --- direct page change

1. Create two editable `PrintedPage` scenes or instances.
2. Preserve each page's paper, border, illustration and text hierarchy.
3. Place them in sequence.
4. Use a hard cut.
5. Hold the new page long enough to read.
6. Avoid a page-turn transition unless a physical page-turn is a
    deliberate part of the design.

## 10.4 Printed Memory --- fade through paper

1. Start with the current page.
2. Fade its content to a paper surface.
3. Hold the paper field briefly if desired.
4. Reveal the next page.
5. Keep the material and border editable.
6. Confirm the fade scope does not affect a persistent subtitle unless
    intended.

## 10.5 Image-first narrative reveal

1. Show the image without explanatory text.
2. Hold.
3. Introduce subtitle.
4. Allow reading time.
5. Cut or reframe after the text.
6. Keep or remove the subtitle according to narrative intent.

## 10.6 Text-first narrative reveal

1. Hold a neutral or existing visual state.
2. Introduce the phrase.
3. Hold the phrase.
4. Change the image after a deliberate delay.
5. Continue or remove the text.
6. Avoid adding a decorative transition if the cut provides the
    intended change.

## 10.7 Return to a previous scene

1. Reuse the original editable scene source.
2. Create another scene instance.
3. Set a new crop, duration or instance override if required.
4. Use a return cut.
5. Apply new subtitle context.
6. Preserve source identity and independent instance state.

## 10.8 Frame-preserving interruption

1. Establish the stable Technical Archive frame.
2. Replace the footage with black, a blank image or a contrasting
    source.
3. Keep selected frame graphics.
4. Hold the interruption.
5. Return to a new or previous subject.
6. Avoid flattening the entire sequence into a transition video.

## 10.9 Page and footage counterpoint

1. Show a printed page.
2. Cut to moving footage.
3. Keep a subtitle or phrase continuous.
4. Return to the page or a detail from it.
5. Use matched position or shape if useful.
6. Preserve both page and footage sources.

------------------------------------------------------------------------

# 11. Transition quality and editorial review

## 11.1 Questions for every edit

- What information changes at this boundary?
- Does the viewer need to see the transition, or should the change be
    immediate?
- What should remain continuous?
- Does the subtitle need to persist?
- Is the duration of the preceding hold intentional?
- Does the next image need to be revealed or simply shown?
- Does the transition distract from the subject?
- Does the composition retain its hierarchy?

## 11.2 Cut review

Review a cut: - one or two seconds before; - at the boundary; - one or
two seconds after; - at normal playback speed; - with subtitles
enabled; - with subtitles hidden.

A cut may work visually but fail when the text is present, or vice
versa.

## 11.3 Transition midpoint review

For a dissolve, fade or mask reveal, inspect: - start; - midpoint; -
end.

Check: - unintended double imagery; - visible alpha gaps; - frame
duplication; - subtitle contrast; - persistent overlay alignment; - page
texture continuity.

## 11.4 Negative-space review

After a transition, check whether: - an empty region is deliberate; - a
subtitle is isolated correctly; - a frame remains without a subject
intentionally; - an illustration has enough room; - a page does not feel
overcrowded.

## 11.5 Repeated transition review

Avoid using the same transition on every boundary. Consistency should
come from the composition grammar and editing rhythm, not a uniform
effect applied mechanically.

------------------------------------------------------------------------

# 12. Data integrity, persistence and save/load

## 12.1 Stable references

Transition relationships must use stable HENKEI object/instance IDs.
They must not depend on display names, array positions or source
filenames.

## 12.2 Source identity

A transition should distinguish: - scene source ID; - instance ID; -
timeline/sequence placement reference; - transition ID.

If HENKEI uses a different reference model, preserve the same semantic
distinction.

## 12.3 Save/load integrity

After save and reopen: - outgoing/incoming references remain valid; -
source/instance distinction remains; - transition scope remains; -
persistence rules remain; - subtitle bridge timing remains; - profile
overrides remain; - object IDs remain stable.

## 12.4 Migration

If the transition schema changes: - migrate known values; - preserve
unknown compatible fields; - report unsupported transition types; - do
not delete transitions silently; - preserve scene source references.

## 12.5 Undo/redo and transactions

Creating or modifying a transition should be an atomic document
operation where possible. Undo must restore both the transition
relationship and any associated sequence arrangement changes.

------------------------------------------------------------------------

# 13. Responsive profiles and transitions

Chapter 06 defines multiple output profiles. Transitions must respect
those profiles.

## 13.1 Shared timing

Transition timing should remain shared across profiles by default. A 4:3
and 9:16 render should not cut at different times unless the user
explicitly creates a profile-specific timing override.

## 13.2 Profile-specific geometry

A mask reveal or frame change may use different geometry in each
profile. The transition's semantic type and timing can remain the same
while its mask bounds or movement path are overridden.

## 13.3 Subtitle bridges

Subtitle event timing remains shared. Position and line breaks may be
profile-specific.

## 13.4 Persistent object references

An object may persist in one profile but be hidden in another. That
persistence state should be represented through the profile/instance
relationship rather than mutating global source visibility.

## 13.5 Profile validation

Check: - transition mask bounds; - frame continuity; - page edges; -
subtitle safe area; - profile-specific crop; - missing persistent
references; - transition scope.

------------------------------------------------------------------------

# 14. Implementation sequence for HENKEI

The following sequence is deliberately integration-first. Before each
stage, inspect the current HENKEI implementation and reuse existing
structures.

## E1 --- Audit existing scene and playback model

Inspect: - scene source representation; - scene instances; - reusable
scene/preset storage; - source/instance editing flow; - "Open original"
behaviour; - current time/playback/animation model; - existing
transition or visibility mechanisms; - asset references; - save/load and
undo/redo.

Deliver: - short architecture map; - mapping from this chapter's
conceptual roles to existing HENKEI entities; - list of genuinely
missing capabilities; - regression risks.

Acceptance: - no implementation duplicates an existing system; - scene
source and instance relationships are documented; - the instance
inspector restoration flow is identified.

## E2 --- Non-destructive hard-cut sequencing

If HENKEI already supports scene order or time-based playback, use it.
If not, add only the minimal ordering/timing representation required.

Deliver: - ordered scene/shot references; - stable instance identity; -
precise cut boundary; - hold duration where applicable.

Acceptance: - scenes remain editable; - source presets remain intact; -
cut order survives save/load.

## E3 --- Transition scope and persistence

Deliver: - explicit affected scope; - selected layer/group
persistence; - source/instance-safe relationships; - transition
inspector integration.

Acceptance: - footage can change while frame and annotation persist; -
unrelated scene objects are not moved or flattened; - persistent
elements remain editable.

## E4 --- Basic transitions

Implement, where not already supported: - hard cut; - cross dissolve; -
fade to black; - fade to paper; - mask reveal.

Acceptance: - non-destructive evaluation; - adjustable duration; -
editable scope; - preview/export agreement.

## E5 --- Subtitle bridge integration

Reuse Chapter 04's text and Chapter 05's timing semantics.

Deliver: - timed subtitle events; - cross-boundary persistence; - no
automatic re-entry at cuts; - profile-aware placement; - scene/shot
association as optional metadata.

Acceptance: - one event can span multiple shots; - subtitle remains
editable; - text is not baked into footage.

## E6 --- Page and frame transitions

Deliver: - frame-preserving content changes; - PrintedPage
replacement; - page reveal; - interruption/return patterns.

Acceptance: - source scenes remain editable; - paper and border remain
separate native objects; - transition does not flatten page hierarchy.

## E7 --- Montage and review tools

Deliver: - narrative beat markers; - sequence/scene labels where
supported; - cut review; - transition preview; - persistent-layer
visualization.

Acceptance: - creator can review before/at/after each edit; - markers do
not render by default; - no parallel timeline model is introduced
unnecessarily.

## E8 --- Profile and persistence verification

Deliver: - transition profile overrides; - save/load tests; -
undo/redo; - source edit return tests; - asset dependency validation.

Acceptance: - transitions work across all output profiles; - "Open
original" remains functional; - instance-level inspector is restored; -
linked scene instances remain valid.

------------------------------------------------------------------------

# 15. Testing and verification

## 15.1 Reference compositions

Maintain HENKEI test projects containing: 1. Technical Archive frame
with changing footage; 2. Technical Archive frame with persistent
subtitle; 3. Printed Memory page-to-page sequence; 4. image-first
subtitle reveal; 5. text-first image reveal; 6. fade through paper; 7.
frame-preserving interruption; 8. return to a previous editable scene;
9. subtitle bridge across two different scene sources; 10. multi-profile
transition sequence.

These should be editable HENKEI projects, not only rendered screenshots.

## 15.2 Source/instance tests

Test: - instantiate scene preset; - create transition referencing
instance; - open original source; - edit source; - return to parent; -
verify instance inspector restoration; - verify transition references; -
verify unrelated instances; - save/reopen.

## 15.3 Data integrity tests

Test: - rename scene source; - reorder instances; - duplicate
instance; - remove a referenced instance; - relink source where
supported; - save/load; - undo/redo transition changes.

## 15.4 Visual tests

Review: - hard cut boundary; - dissolve midpoint; - fade to black; -
fade to paper; - mask reveal; - frame-preserving content change; -
subtitle bridge; - persistent technical frame; - page border
continuity; - text-safe contrast.

## 15.5 Responsive tests

Run the same edit across: - 4:3; - 16:9; - 9:16; - square; - custom
profile.

Confirm: - timing is shared; - profile geometry adapts; - subtitle
placement is correct; - transition masks remain inside their intended
bounds; - persistent layers are resolved correctly.

## 15.6 Performance tests

Measure: - scene switching; - transition preview; - overlapping scene
instances; - material/effect evaluation during dissolve; - subtitle
redraw during transitions; - long sequence playback; - memory use with
repeated scene instances.

Avoid repeatedly decoding or rendering an unchanged scene source when
its cached result is valid. Cache invalidation must account for source
edits, instance overrides, profile geometry and transition parameters.

------------------------------------------------------------------------

# 16. Failure patterns and corrections

  -----------------------------------------------------------------------
  Failure                 Likely cause            Correction
  ----------------------- ----------------------- -----------------------
  A transition flattens a Transition implemented  Evaluate native
  scene                   as a baked image/video  scene/object instances
                                                  non-destructively

  "Open original" stops   Transition owns a       Preserve
  working                 detached copy instead   source/instance
                          of source reference     identity

  Returning from source   Parent selection/state  Preserve editor
  edit loses inspector    is not restored         navigation context
  context

  Whole frame disappears  Transition scope is     Add explicit
  during footage cut      global by default       persistence and scope

  Subtitle restarts after Subtitle is attached to Use independent timed
  cut                     the shot rather than    subtitle event
                          the sequence

  Page transition         Page is rasterized      Keep `PrintedPage`
  destroys page           before transition       hierarchy native
  editability

  Every cut dissolves     Transition pack         Hard cut remains
                          dominates editing       default

  Transition affects      Affected scope is       Expose scope and
  unintended objects      implicit                preview affected
                                                  objects

  Same source edits alter Instance/source         Preserve source and
  unrelated local         ownership is unclear    instance property
  overrides                                       boundaries

  Scene preset becomes    Preset instantiated as  Use editable scene
  uneditable after reuse  flattened output        instance/source
                                                  relationship

  9:16 reveal clips the   Transition geometry     Store profile-aware
  mask                    lacks profile           mask bounds
                          adaptation

  Undo leaves broken      Transition creation is  Group changes into one
  references              not transactional       document transaction

  Deleted scene silently  No reference-integrity  Show broken reference
  removes transition      check                   and repair workflow

Subtitle readability    Text is blended with    Exclude persistent
  collapses during        footage unintentionally subtitle layer from
  dissolve                                        footage transition
                                                  scope
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 17. Chapter 07 acceptance contract

## HENKEI architecture

- [ ] All capabilities integrate into HENKEI's existing
    scene/object/asset/preset model.
- [ ] No duplicate project, scene graph, asset registry or inspector
    architecture is introduced.
- [ ] Scene source and instance identities are preserved.
- [ ] "Open original" continues to operate.
- [ ] Returning from source editing restores instance-level inspector
    context.
- [ ] Scene presets remain editable and are not flattened.

## Editing grammar

- [ ] Hard cut is the default.
- [ ] Holds and pauses are first-class editorial states.
- [ ] Visual continuity can be independent from text continuity.
- [ ] Repeated scenes reuse editable sources.
- [ ] Match cut and return cut can be authored without destructive
    duplication.

## Transitions

- [ ] Transition scope is explicit.
- [ ] Persistent elements can remain through a cut.
- [ ] Cross dissolve, fade to black, fade to paper and mask reveal are
    non-destructive.
- [ ] Frame-preserving content change is possible.
- [ ] Page transitions preserve native page structure.
- [ ] Transition timing and parameters survive save/load.

## Subtitle-led narrative

- [ ] Subtitle events remain independent from shot boundaries.
- [ ] A single subtitle can span multiple scenes/shots.
- [ ] Entrance does not restart at a cut.
- [ ] Subtitle style and placement remain editable.
- [ ] Subtitle text is not baked into source footage.

## Responsive behaviour

- [ ] Shared timing is preserved across profiles.
- [ ] Transition geometry may adapt per profile.
- [ ] Subtitle safe-area placement remains correct.
- [ ] Persistent references resolve per profile.

## Data integrity

- [ ] Stable IDs are used.
- [ ] Broken references are reported.
- [ ] Undo/redo is transactional.
- [ ] Scene source/instance relationships survive save/load.
- [ ] Transition creation does not mutate unrelated source scenes.

------------------------------------------------------------------------

# 18. Chapter 07 summary and handoff to Chapter 08

Chapter 07 defines an editing grammar for HENKEI built around narrative
relationships rather than decorative transitions.

The primary operations are: - hold; - hard cut; - selective
persistence; - subtitle bridge; - frame-preserving content change; -
page change; - dissolve or fade when intentional; - interruption and
return; - repetition with variation.

The most important HENKEI-specific rule is that **transitions must
operate on editable scene and object instances while preserving their
original source relationships**. They must not create a parallel scene
model or flatten editable scenes/presets into media.

The existing "Open original" flow and instance-level inspector
restoration are architectural requirements, not optional polish. A
transition is only integrated correctly when it continues to work with
HENKEI's source editing, instance overrides, assets, property inspector
and save/load model.

The next chapter should define the rendering system in HENKEI terms: -
how native objects and scene instances are evaluated; - how geometry,
bounds, masks, materials and typography enter the render graph; - how
transition scopes are composited; - how preview and final rendering
share semantics; - how assets are decoded and cached; - how temporal
evaluation remains deterministic; - how output profiles affect
rendering; - performance, memory and quality tiers; - export validation
and regression testing.

**Chapter 08 --- Rendering Pipeline, Compositing and Export Architecture
for HENKEI.**
