# eli_lab Visual Language

## Chapter 10: Production Recipes, Reference Builds and End-to-End Workflows

**Document role:** Practical production chapter and capstone for the
HENKEI visual-language system\
**Scope:** Building, editing, adapting, reviewing, and handing off
complete HENKEI compositions and sequences\
**Status:** Production specification; workflow proposals must be mapped
onto the capabilities and terminology of the current HENKEI
implementation\
**Depends on:** Chapters 01--09\
**Primary principle:** The visual language is not a collection of
effects. It is a repeatable way to construct images, pages, shots, and
narrative sequences using HENKEI's existing document, scene, object,
asset, property, preset, rendering, and export systems.

------------------------------------------------------------------------

## 0. How to use this chapter

Chapters 01--09 define the visual grammar and the systems that support
it. This chapter turns those rules into complete production procedures.
It is intended to be used while making actual work in HENKEI, not as a
generic video-editing tutorial.

The recipes are written around outcomes and operations rather than
assumed button names. HENKEI's current interface, command names, and
data structures remain authoritative. Where a recipe calls for an action
that is not yet supported, treat it as a product requirement or manual
workaround---not as a claim that the feature already exists.

### 0.1 Recipe structure

Each reference build contains:

1. **Intent:** what the finished result should communicate.
2. **Starting point:** the minimum project and source material needed.
3. **Construction:** the order in which composition elements are
    created and arranged.
4. **HENKEI model:** which existing native concepts own the content.
5. **Variant decisions:** what should remain stable and what should
    change.
6. **Review:** the checks that determine whether the build is
    successful.
7. **Acceptance:** observable conditions that can be tested.

The recipes deliberately separate visual goals from implementation
guesses. A `TechnicalFrame`, for example, is a conceptual assembly
described in the earlier chapters. It must resolve to HENKEI's actual
object and preset contracts; it must not become an unrelated second
scene system.

### 0.2 Priority vocabulary

- **Required:** necessary for the recipe to work or for the visual
    language to remain coherent.
- **Recommended:** the preferred production method; alternatives are
    valid when they preserve the same result.
- **Optional:** a deliberate variation, not a default requirement.
- **Future capability:** an operation that may require implementation
    work before it can be performed natively.

### 0.3 Non-goals

This chapter does not define a new editor, a new project format, a
second timeline, a second scene graph, a separate asset catalogue, or an
independent preset browser. It does not require audio-reactive graphics,
automatic beat detection, or music-driven animation. Audio may exist as
ordinary timeline media for playback, editing, scrubbing,
synchronization, and final muxing where the current HENKEI build
supports those operations. The image, typography, and edit rhythm remain
narrative-led.

------------------------------------------------------------------------

## 1. Production principles

### 1.1 Build a readable image before treating it

A material treatment cannot repair a weak composition. Establish the
hierarchy first:

1. identify the principal image or subject;
2. decide what the viewer should read first;
3. establish the frame, page, or information field;
4. place captions and annotations;
5. establish negative space;
6. apply material treatment;
7. animate only the elements that benefit from movement.

Do not begin with grain, flicker, scanlines, or distortion as a
substitute for composition.

### 1.2 Separate the stable system from changing content

A sequence may retain a frame, annotation rail, calibration strip, page
number, or subtitle position while its image and text change. Represent
that distinction structurally.

A useful ownership model is:

- **Sequence-level continuity:** elements that remain consistent
    across shots or pages.
- **Scene-level composition:** the arrangement and relationships
    specific to one scene.
- **Instance-level variation:** values that differ when a reusable
    source composition is placed into another scene.
- **Asset-level source:** imported or generated media referenced by
    the composition.

The same graphic should not be copied and manually adjusted in every
shot when it is conceptually one persistent element. Conversely, two
elements that only look similar should not be linked when their
independent editing is intentional.

### 1.3 Preserve source and instance identity

HENKEI's editable scene presets and smart-object-like behaviour are
central to this workflow.

When a scene or assembly is reused:

- retain a stable reference to its editable source where the current
    architecture supports linked instances;
- keep instance-level overrides separate from source properties;
- make it possible to identify which values belong to the source and
    which belong to the instance;
- allow a user to edit the original composition through the
    established **Open original** action;
- on return, restore the parent scene and the selected instance's
    property context.

Editing a source composition must not silently replace the current
parent selection with the source's internal object selection. The
instance-level inspector is part of the editing contract.

A detached copy is acceptable only when the user deliberately chooses
independent editing or when the current implementation has no
linked-instance capability. The UI must make that loss of linkage clear.

### 1.4 Prefer intentional stillness

A stable shot is not an unfinished shot. The Technical Archive and
Printed Memory systems often depend on sustained legibility, precise
framing, and the feeling of a held document or observed image.

Animation should have a reason: - revealing information; - changing the
viewer's point of attention; - connecting one shot or page to another; -
showing a material or reproduction event; - maintaining a subtle sense
of physical presence.

Unmotivated continuous motion weakens both systems.

### 1.5 Use the same canonical geometry everywhere

An imported asset's intrinsic dimensions and geometry must inform its
displayed bounds. HENKEI should not use one geometry rule for the
canvas, another for selection handles, and a third for export.

For every recipe: - the displayed object bounds must agree with the
inspected object bounds; - aspect ratio must remain stable unless the
user explicitly changes it; - scene and instance transforms must be
applied consistently; - the rendered output must match the preview's
geometry; - SVG dimensions and viewBox data must be sanitized and
interpreted consistently with the asset-import rules.

------------------------------------------------------------------------

## 2. Reference project suite

The following reference builds should be maintained as a small set of
inspectable HENKEI projects or project-contained examples. They are not
separate products. Their purpose is to validate the visual language and
expose regressions in the native workflow.

### 2.1 Reference build index

  -----------------------------------------------------------------------
  ID                Reference build   Main system       Primary
                                                        capability under
                                                        test
  ----------------- ----------------- ----------------- -----------------
  RB-01             Technical Archive Technical Archive Frame, subject
                    --- Character                       placement,
                    Plate                               annotations,
                                                        calibration

  RB-02             Technical Archive Technical Archive Reuse, scene
                    --- Persistent                      continuity,
                    Frame Sequence                      source/instance
                                                        overrides

  RB-03             Printed Memory    Printed Memory    Paper, border,
                    --- Single Page                     illustration,
                                                        typography

  RB-04             Printed Memory    Printed Memory    Page-to-page
                    --- Sequential                      continuity and
                    Pages                               montage

  RB-05             Subtitle-led      Shared /          Subtitle timing,
                    Narrative         narrative         reading rhythm,
                                                        restrained motion

  RB-06             Subtitle Bridge   Shared /          Text continuity
                    Montage           editorial         across cuts

  RB-07             Multi-format      Shared /          4:3, 16:9, 9:16
                    Composition       responsive        adaptation

  RB-08             Material          Shared / material Deterministic
                    Comparison Sheet                    recipes and
                                                        visual comparison

  RB-09             Editable Scene    Shared / preset   Source editing,
                    Preset                              instance
                                                        overrides,
                                                        inspector
                                                        restoration

RB-10             Final Delivery    Shared / export   Preview/export
                    Package                             parity and
                                                        reproducible
                                                        handoff
  -----------------------------------------------------------------------

Each reference build should contain a clearly identified start state, a
finished state, and---where relevant---one or more variants. Avoid using
a large, complicated showcase project as the only test fixture. Small
examples reveal ownership and rendering errors more quickly.

### 2.2 Suggested project naming

Use a stable naming pattern that makes reference content searchable:

- `RB-01_Technical-Archive_Character-Plate`
- `RB-02_Technical-Archive_Persistent-Frame`
- `RB-03_Printed-Memory_Single-Page`
- `RB-04_Printed-Memory_Sequential-Pages`
- `RB-05_Narrative_Subtitle-Led`
- `RB-06_Editorial_Subtitle-Bridge`
- `RB-07_Responsive_Multi-Format`
- `RB-08_Materials_Comparison`
- `RB-09_Presets_Editable-Scene`
- `RB-10_Delivery_Validation`

The implementation may use a different filename convention. The
important requirement is that reference projects remain clearly
identifiable and do not look like production content.

### 2.3 Reference-project hygiene

Each build should include: - a short purpose statement; - the source
assets it requires; - the intended composition profile; - named scenes
or sections; - any linked source compositions; - the expected output
dimensions and duration, if applicable; - a small acceptance
checklist; - a note identifying any manual workaround for a
not-yet-native feature.

A reference project should be reproducible from its declared assets. Do
not rely on an undocumented local path, an ephemeral cache, or an asset
that exists only in one developer's environment.

------------------------------------------------------------------------

## 3. RB-01 --- Technical Archive: Character Plate

### 3.1 Intent

Construct a single held image that presents a person, character, or
other primary subject inside a controlled archival frame. The subject is
visually dominant, while red annotation, calibration marks, fine guides,
and reproduction texture create a restrained technical reading.

This is the canonical Technical Archive still. It should feel like an
authored plate or documented observation---not a generic sci-fi
interface.

### 3.2 Starting point

Prepare: - one subject image or video frame with a clearly understood
crop; - optional subject label or identifier; - one concise
annotation; - a selected output profile, preferably 4:3 for the
reference build; - a near-black or dark neutral base.

If the source is a video clip, select a frame with a clear silhouette
and useful negative space. Do not compensate for a poor source frame
with excessive graphics.

### 3.3 Construction order

**Step A --- Establish the document**

1. Create or open a HENKEI composition using the intended profile.
2. Confirm the visible composition bounds and the working coordinate
    system.
3. Choose a dark neutral base surface.
4. Keep the first pass free of texture and animation.

**Step B --- Place the primary image**

1. Import or select the subject asset through HENKEI's existing asset
    workflow.
2. Verify intrinsic dimensions and bounds.
3. Place the subject within the composition.
4. Choose a crop that leaves a clear information margin.
5. Preserve the subject's aspect ratio unless a deliberate crop or mask
    is part of the composition.
6. Inspect selection handles and rendered bounds at the same zoom
    level.

**Step C --- Add the archive frame**

1. Add the primary rectangular frame around the subject or image area.
2. Add a secondary inset or offset frame only if it improves the
    hierarchy.
3. Set stroke weight and spacing relative to the document scale.
4. Keep frame edges crisp and stable.
5. Confirm the frame does not collide with the subject's focal area.

**Step D --- Add technical information**

1. Add a red vertical annotation rail or a compact annotation block.
2. Add only the required label, number, or short note.
3. Introduce small calibration marks, ticks, crosses, or dashed guides.
4. Group related marks as one conceptual assembly when their editing
    and reuse should be shared.
5. Do not let decorative marks become more prominent than the subject.

**Step E --- Apply material character**

1. Add a subtle grain or reproduction texture to the intended surface
    or image layer.
2. Use one deterministic seed for the reference version.
3. Keep text and critical frame geometry legible.
4. Compare the treated and untreated result.
5. Reduce the effect if it attracts attention before the subject or
    annotation.

**Step F --- Motion decision**

The default reference plate is static. A slow, restrained push or a
subtle image movement may be made as a separate variant. The frame and
technical marks should not drift independently unless that separation
expresses a deliberate event.

### 3.4 Structural ownership

Recommended conceptual ownership:

- document profile: composition-level;
- base surface: scene-level or reusable background source;
- subject media: canonical asset reference;
- subject transform and crop: scene or instance, depending on reuse;
- archive frame and calibration assembly: reusable object or assembly
    preset;
- annotation content: scene-level text object;
- grain treatment: material assignment with a stable seed;
- optional movement: animation attached to the appropriate object or
    scene property.

Avoid baking the entire plate into a single flattened image. Flattening
may be used for a final export derivative, not as the editable master.

### 3.5 Quality checks

- The subject remains the first or second most important visual
    element.
- Frame alignment is consistent and intentional.
- Annotation is readable at the expected delivery size.
- Red is an accent, not a large decorative field.
- Grain is visible on inspection but does not destroy detail.
- The imported asset's intrinsic geometry is respected.
- No selection handles, guides, or editor-only overlays appear in
    export.
- The result remains visually coherent with no animation.

### 3.6 Acceptance

RB-01 passes when the composition can be reopened and edited as native
elements; the subject can be replaced without rebuilding the frame; text
can be edited independently; the material treatment is reproducible; and
the exported image matches the composition preview.

------------------------------------------------------------------------

## 4. RB-02 --- Technical Archive: Persistent Frame Sequence

### 4.1 Intent

Create a short sequence in which the archive frame and its informational
system remain stable while the central subject or image changes. This
build proves that HENKEI can support a coherent visual system across
multiple shots without copying and manually reassembling every element.

### 4.2 Sequence specification

Use three or four shots: - Shot A: primary subject, first annotation. -
Shot B: alternate subject or alternate view. - Shot C: detail or
close-up. - Optional Shot D: return to the original subject or an empty
frame.

The frame system should be recognizable across all shots. Differences
should be authored, not accidental.

### 4.3 Build procedure

1. Start from RB-01.
2. Identify which elements represent the persistent system: frame,
    calibration strip, annotation rail, and any stable identifier.
3. Move those elements into a reusable source composition or assembly
    using HENKEI's existing native mechanisms.
4. Create the first scene instance.
5. Set the subject media and shot-specific crop.
6. Create subsequent scene instances from the same source where linkage
    is supported.
7. Change only the values that should differ per instance.
8. Confirm that source-level edits propagate as intended.
9. Confirm that instance-level overrides remain local.
10. Review each shot in sequence, not only as isolated frames.

### 4.4 Continuity matrix

  ---------------------------------------------------------------------------
  Element        Shot A         Shot B         Shot C         Ownership
  -------------- -------------- -------------- -------------- ---------------
  Main frame     Stable         Stable         Stable         Shared source

  Calibration    Stable         Stable         Stable         Shared source
  rail

  Subject image  A              B              C              Per-scene asset
                                                              reference

  Subject crop   A crop         B crop         C crop         Per-instance or
                                                              scene

  Annotation     A text         B text         C text         Scene content
                                                              or explicit
                                                              override

  Grain seed     Stable         Stable         Stable         Shared material
                                                              or deliberate
                                                              local variation

Shot timing    A duration     B duration     C duration     Sequence/edit
                                                              context
  ---------------------------------------------------------------------------

This matrix is a production decision. The correct data ownership depends
on the current HENKEI model, but the result must be predictable and
inspectable.

### 4.5 Editing the original source

Use this build to test the full source-editing interaction:

1. Select a placed instance in the parent scene.
2. Confirm that the inspector displays instance-level properties.
3. Invoke **Open original**.
4. Edit one shared source property, such as frame stroke weight.
5. Return to the parent scene.
6. Verify that the parent scene is restored.
7. Verify that the same instance is selected.
8. Verify that the instance-level inspector returns, rather than
    remaining focused on an internal source child.
9. Verify that source changes appear on linked instances.
10. Verify that instance overrides remain intact.

If the inspector fails to restore, record the failure as a
source/instance context bug. Do not work around it by creating duplicate
copies of the source.

### 4.6 Variants and exceptions

A shot may intentionally use a different frame layout. In that case: -
use a deliberate variant of the source composition; - preserve common
design tokens and shared relationships; - document what changed and
why; - avoid editing one shared source in a way that unintentionally
changes every shot.

A sequence with one intentionally broken or interrupted frame may be
useful, but the interruption must read as an authored event rather than
a broken link or missing asset.

### 4.7 Acceptance

- A shared frame can be updated once and reflected across linked
    instances.
- Shot-specific subject assets and crops remain independent.
- Parent context and instance inspector are restored after source
    editing.
- The sequence can be reordered or retimed without detaching unrelated
    objects.
- No duplicate scene architecture is introduced.
- Each shot remains legible and visually coherent.

------------------------------------------------------------------------

## 5. RB-03 --- Printed Memory: Single Page

### 5.1 Intent

Create one composition that feels like a reproduced page, printed note,
manga panel, memory fragment, or archival paper artefact. Its character
comes from paper, ink, illustration, layout, and typography---not from
adding a generic vintage filter.

### 5.2 Starting point

Prepare: - one illustration, drawing, photograph, or scan; - one title
or caption; - optional secondary note or page identifier; - a warm
cream, grey-white, or muted paper surface; - a selected profile,
preferably 4:3 or a page-like landscape/portrait ratio.

### 5.3 Construction order

1. Establish the paper surface and base tone.
2. Add the principal printed border or page boundary.
3. Place the main illustration within the intended image area.
4. Choose whether the illustration is framed, unframed, masked, or
    allowed to approach the page edge.
5. Add the title or caption as an independent Japanese-capable text
    object.
6. Add secondary copy only when the page needs it.
7. Establish text hierarchy and reading order.
8. Apply a paper material and a restrained ink or reproduction
    treatment.
9. Inspect fine lines, punctuation, and small glyphs at delivery size.
10. Keep the page static for the base reference.

### 5.4 Paper and print treatment

The material should create the impression of a physical reproduction
without obscuring the authored image.

Recommended order: - paper tone and subtle fibre; - modest grain; - ink
density or slight edge character; - restrained halftone where the image
supports it; - small registration imperfections only when intentional.

Do not stack every available material. A single coherent treatment is
usually more convincing than a collection of unrelated effects.

### 5.5 Typography

Use the typography system from Chapter 04: - select an explicit writing
mode; - preserve Japanese punctuation and line-breaking behaviour; -
choose the intended font and fallback path; - measure text using shaped
glyph metrics; - verify mixed Japanese, Latin, numerals, and symbols; -
maintain a deliberate relationship between title, caption, and
illustration.

Do not simulate vertical Japanese layout by rotating an entire
horizontal text object. Do not use manual spaces as a substitute for
proper vertical typesetting.

### 5.6 Acceptance

- Paper, illustration, border, and text remain editable.
- The text is not rasterized in the editable master.
- Japanese glyphs and punctuation render correctly.
- The material treatment remains subtle at output size.
- The image hierarchy is understandable without motion or sound.
- Preview and export agree on text wrapping and object geometry.

------------------------------------------------------------------------

## 6. RB-04 --- Printed Memory: Sequential Pages

### 6.1 Intent

Build a sequence of related pages that feels like turning through a
small printed memory object. This is not simply a slideshow with a paper
texture. Each page should have a clear editorial role and a reason to
follow the previous one.

### 6.2 Suggested page sequence

A five-page reference: 1. **Opening page:** title, one image or
illustration, strong negative space. 2. **Context page:** image plus a
short caption or note. 3. **Detail page:** close-up, crop, or small
sequence of panels. 4. **Quiet page:** sparse composition, one line of
text, or an almost empty field. 5. **Closing page:** final image or
phrase with a deliberate sense of closure.

The number of pages is flexible. The page roles matter more than the
count.

### 6.3 Construction

1. Create a page source composition only if the pages share enough
    structure to justify it.
2. Define common page boundaries, paper tone, and typography rules.
3. Create page instances or scenes through the existing HENKEI
    structure.
4. Assign each page its image and text content.
5. Decide which elements are shared and which are page-specific.
6. Establish the sequence order and each page's display duration.
7. Choose transitions from the editorial grammar in Chapter 07.
8. Review both each page on its own and the complete sequence.
9. Verify that recurring elements stay aligned and consistent.
10. Confirm that intentionally different pages are not forced into an
    overly rigid template.

### 6.4 Page continuity

Continuity may come from: - consistent paper tone; - a repeated border
or page identifier; - a recurring type family and scale; - a repeated
illustration frame; - a material seed shared across pages; - a visual
motif that changes position or scale; - a deliberate contrast between
dense and sparse pages.

A repeated layout is not automatically continuity. If every page has
identical density and timing, the sequence can feel mechanically
templated. Preserve controlled variation.

### 6.5 Page transitions

Use transitions that support the page metaphor: - a simple cut for a
direct change of memory; - a restrained dissolve for a soft
association; - a page or mask reveal when the physical page metaphor is
genuinely useful; - a held blank or paper field as a pause between
sections.

Avoid literal page-curl effects by default. A transition should not call
attention to itself more than the page content.

### 6.6 Acceptance

- All pages are independently editable.
- Shared styles can be updated without manually correcting every page.
- Page-specific content remains independent.
- The sequence has an intentional rhythm.
- Text and illustrations remain legible at the chosen output size.
- The sequence can be adapted to another profile without losing its
    editorial hierarchy.

------------------------------------------------------------------------

## 7. RB-05 --- Subtitle-led Narrative

### 7.1 Intent

Create a scene or short sequence driven by image, subtitle, and
narrative timing. This is the central workflow for Eikyotan-like
material: the viewer follows the meaning and emotional progression of
the text and image, not a reactive visualizer.

### 7.2 Narrative preparation

Before arranging objects, prepare a simple beat sheet:

  -----------------------------------------------------------------------
  Beat              Narrative         Image function    Subtitle function
                    function
  ----------------- ----------------- ----------------- -----------------
  1                 Establish context Introduce the     Orient the viewer
                                      scene or subject  

  2                 Add information   Hold or change    Extend the
                                      the image         thought

  3                 Shift or          Change crop,      Reveal a turn
                    contradiction     shot, or visual
                                      emphasis

  4                 Pause             Hold a quiet      Allow reading and
                                      image or negative reflection
                                      space

5                 Resolve or open   Return, reframe,  Complete or
                                      or move to a new  deliberately
                                      scene             leave the thought
                                                        open
  -----------------------------------------------------------------------

The beat sheet is a planning aid. It does not require a separate
narrative editor or a new timeline data model.

### 7.3 Subtitle source preparation

Prepare the text with: - intended language and script; - exact
wording; - line divisions where they are editorially significant; -
intended in/out timing; - speaker or narrative role where needed; -
notes on emphasis or pauses; - any alternate line for a different
format, if necessary.

Keep the canonical text editable. Do not store the only copy of a
subtitle as an image.

### 7.4 Timing method

A subtitle needs enough time to be read and to remain emotionally
present. Use the sequence's narrative pacing, not a fixed duration
applied blindly to every line.

For each line: 1. identify the moment when the viewer has enough visual
context to read; 2. introduce the text without covering the most
important visual information; 3. allow a stable reading interval; 4.
decide whether the line should leave before the image changes or
continue across the cut; 5. leave a deliberate pause where the narrative
needs one.

Do not animate every character by default. A clean appearance,
restrained opacity change, or carefully timed line reveal is usually
sufficient.

### 7.5 Visual arrangement

- Choose a consistent subtitle zone for the sequence.
- Maintain safe distance from important image content.
- Ensure contrast against both light and dark frames.
- Use a controlled backing surface only when needed for legibility.
- Preserve Japanese punctuation and line-breaking rules.
- Avoid covering faces, significant objects, or the frame's key
    annotations.
- Do not let decorative motion compete with the line being read.

### 7.6 Image and text relationship

The image can: - establish the literal location or object being
discussed; - contradict the subtitle; - show a detail that gains meaning
from the text; - remain still while the text changes; - change only
after the subtitle has had time to register.

The subtitle can: - describe; - question; - contradict; - connect two
otherwise separate images; - create a pause; - carry a thought across an
edit.

The pairing is the authored unit. Neither the image nor the text should
be treated as a mere visualizer for the other.

### 7.7 Animation restrictions

For the reference build: - no automatic beat detection; - no
amplitude-driven scale or opacity; - no spectrum-reactive marks; - no
automatic generation of graphic pulses from the soundtrack.

Ordinary audio may be placed and edited as media if supported by the
current HENKEI timeline. Timing between audio and subtitles is manually
authored or explicitly synchronized by the user.

### 7.8 Acceptance

- Every subtitle line can be edited as text.
- Timing can be adjusted independently of wording.
- Reading duration is appropriate to the line and narrative.
- Japanese line breaks and punctuation are correct.
- Text remains readable across changing imagery.
- The scene communicates without requiring audio-reactive graphics.
- The export preserves the intended subtitle timing.

------------------------------------------------------------------------

## 8. RB-06 --- Subtitle Bridge Montage

### 8.1 Intent

Create a montage in which a sentence, phrase, or fragment connects
shots. The subtitle becomes an editorial bridge rather than a caption
that belongs to only one image.

### 8.2 Three useful patterns

**Pattern A --- Text continues across a cut**

The line begins over Shot A and remains visible when Shot B appears. The
viewer experiences the image change while the thought stays continuous.

**Pattern B --- Text changes before the cut**

The first line ends over Shot A. A short pause or empty interval occurs.
Shot B appears with the next line.

**Pattern C --- Text anticipates the next shot**

A line appears near the end of Shot A, then the cut reveals the image
that reframes or answers it.

These patterns should be authored deliberately. They are not automatic
subtitle behaviours.

### 8.3 Build procedure

1. Select two to four shots with a meaningful relationship.
2. Write the full text passage before splitting it into timed lines.
3. Mark the narrative pivot or continuation point.
4. Choose one of the three patterns for each cut.
5. Place the subtitle with the timing appropriate to that pattern.
6. Review the cut with the subtitle hidden.
7. Review it again with the subtitle visible.
8. Check that the line remains legible across both images.
9. Adjust the cut or line timing rather than adding unnecessary
    animation.
10. Review the complete montage at normal playback speed.

### 8.4 Editorial checks

Ask: - Does the cut alter the meaning of the line? - Does the text feel
attached to one shot when it should continue across the sequence? - Is a
reading pause needed before the next line? - Does the image change too
early, before the viewer has read the sentence? - Does the text cover a
subject or detail that matters to the cut? - Does the subtitle's
continuation feel intentional?

### 8.5 Acceptance

- Text can bridge a cut without being duplicated as two unrelated
    objects.
- Timing can be inspected and changed.
- The sequence preserves text continuity where intended.
- A transition does not accidentally reset or hide a continuing
    subtitle.
- Preview and export show the same line timing.

------------------------------------------------------------------------

## 9. RB-07 --- Multi-format composition: 4:3, 16:9 and 9:16

### 9.1 Intent

Prove that a single authored composition can be adapted to several
delivery profiles without relying on a blind global scale. The
composition should preserve its visual language while allowing
intentional reframing and reflow.

### 9.2 Master-first method

1. Select a master profile based on the source material and primary
    delivery.
2. Build the composition with explicit hierarchy and anchors.
3. Identify objects that should remain fixed, scale proportionally,
    align to an edge, remain inside a frame, reflow, or be manually
    reframed.
4. Create the alternate profiles using HENKEI's responsive layout and
    composition facilities.
5. Inspect each profile independently.
6. Correct subject crops and text wrapping where needed.
7. Compare the three outputs side by side.
8. Save profile-specific overrides only where the differences are
    deliberate.

Do not make the 9:16 version by merely shrinking the 16:9 composition
until everything fits. That preserves coordinates but often destroys
readability.

### 9.3 Profile-specific decisions

  -----------------------------------------------------------------------
  Element           4:3               16:9              9:16
  ----------------- ----------------- ----------------- -----------------
  Primary subject   Balanced central  Wider context     Reframe for
                    or offset crop    where useful      vertical
                                                        attention

  Archive frame     Strong            Wider field,      Recompose as a
                    document-like     preserve margins  vertical frame
                    boundary

  Annotation rail   Vertical rail may May sit at a side Keep clear of
                    remain            margin            subtitle and
                                                        subject

  Calibration marks Sparse and        Can use extended  Avoid crowding
                    aligned           horizontal field  the vertical axis

  Japanese text     Maintain intended Reflow or         Check line length
                    writing mode      reposition, not   and subtitle zone
                                      stretch

  Paper page        Page hierarchy    Wider editorial   Rebuild page
                    first             page              hierarchy for
                                                        vertical reading

Subtitle          Safe area and     Preserve line     Reflow and
                    reading interval  width             reposition for
                                                        vertical frame
  -----------------------------------------------------------------------

The table describes editorial choices, not hard-coded layout values.

### 9.4 Compare at delivery size

A layout that looks correct in a large editor viewport may fail on a
phone. Review each profile at its actual output dimensions or at a
faithful scaled representation.

Check: - subtitle height and line length; - minimum type size; - subject
crop; - frame stroke weight; - annotation density; - material scale; -
edge and safe-area spacing; - overlap with interface-safe zones where
relevant.

### 9.5 Overrides and inheritance

Use the current HENKEI override model. Do not create a parallel
per-format settings store.

A useful rule: - shared by default: text content, material identity,
frame style, narrative timing; - adaptable: object position, scale,
crop, text wrapping, spacing, frame geometry; - profile-specific only by
intent: alternate line break, different crop, hidden secondary
annotation, or a changed page arrangement.

### 9.6 Acceptance

- The same source project can produce all three profiles.
- No unintended stretching occurs.
- Important content is not clipped.
- Japanese text is reshaped and reflowed correctly.
- Each profile feels composed rather than mechanically resized.
- Profile-specific overrides do not corrupt the master layout.

------------------------------------------------------------------------

## 10. RB-08 --- Material Comparison Sheet

### 10.1 Intent

Validate the material engine using a controlled subject and a small
number of intentional variations. The goal is to compare material
character, not to create a gallery of effects.

### 10.2 Test content

Use a single sheet with: - one dark image containing midtone detail; -
one light image or paper area; - a fine line sample; - a small text
sample; - a flat tone area; - a gradient or tonal transition only if
useful for detecting banding or texture interaction.

The same content must be used for every treatment.

### 10.3 Suggested variants

  -----------------------------------------------------------------------
  Variant                 Material concept        What to inspect
  ----------------------- ----------------------- -----------------------
  M-00                    Untreated               Baseline detail and
                                                  contrast

  M-01                    Fine grain              Visibility, scale,
                                                  stability

  M-02                    Paper fibre             Surface character
                                                  without noise overload

  M-03                    Halftone                Dot size, angle, tonal
                                                  response

  M-04                    Photocopy               Contrast, edge
                                                  character, detail loss

  M-05                    Ink spread              Edge softness and glyph
                                                  integrity

  M-06                    Registration offset     Intentional
                                                  displacement and limits

M-07                    Combined restrained     Interaction without
                          print recipe            cumulative damage
  -----------------------------------------------------------------------

Each variant should change only the intended material variables. Keep
the base content, scale, colour, and seed stable unless a test
explicitly investigates those values.

### 10.4 Determinism

Material evaluation should be repeatable: - a fixed seed produces the
same result for the same inputs; - changing the seed produces a
deliberate variation; - frame-to-frame changes do not appear as
uncontrolled random flicker; - cached output is invalidated when
relevant parameters change; - render/export uses the same parameter
interpretation as preview.

A moving or animated texture may be supported when deliberately
authored, but the default reference comparison must be static and
deterministic.

### 10.5 Acceptance

- Variants can be compared on identical content.
- A fixed seed produces reproducible results.
- Text and fine lines remain within acceptable legibility.
- Material scale behaves predictably across output profiles.
- The combined recipe does not simply maximize every effect.
- Preview and export preserve the same material characteristics.

------------------------------------------------------------------------

## 11. RB-09 --- Editable Scene Preset and smart-object workflow

### 11.1 Intent

Validate that a useful composition can be saved, reused, parameterized,
opened for source editing, and returned to its parent context without
losing instance identity.

This is an architectural reference build as much as a visual one.

### 11.2 Choose a suitable source composition

Use a compact composition such as: - a Technical Archive frame with
annotation rail; - a Printed Memory page skeleton; - a subtitle
presentation block; - a calibration strip assembly.

The source should expose a few meaningful properties and avoid an
excessive number of controls.

### 11.3 Define the source contract

Document: - source identity and version; - required assets or fonts; -
exposed parameters; - internal structure that should remain editable; -
safe instance overrides; - expected bounds; - responsive behaviour; -
any dependencies on materials or typography styles.

A parameter should be exposed because it represents a meaningful user
decision, not merely because a property exists internally.

### 11.4 Create and place an instance

1. Save or register the composition using HENKEI's existing preset
    mechanism.
2. Place it into a parent scene.
3. Confirm the instance identity.
4. Set a small number of instance-level parameters.
5. Verify the object's bounds and selection behaviour.
6. Duplicate or place another instance if the use case requires it.
7. Change one instance's override and check that the other remains
    unchanged.

### 11.5 Open original and restore context

Use the following acceptance path:

1. Select an instance in the parent scene.
2. Record its identity and visible instance properties.
3. Activate **Open original**.
4. Inspect and edit an internal source object.
5. Save the source change.
6. Return to the parent.
7. Confirm the parent scene is still active.
8. Confirm the originating instance is selected.
9. Confirm the inspector shows the instance's properties.
10. Confirm source-level updates propagate.
11. Confirm local overrides remain local.
12. Confirm undo/redo does not cross source and parent contexts
    incorrectly.

If HENKEI currently exposes a different navigation pattern, keep the
user outcome the same and document the actual route. Do not add a second
inspector to simulate restoration.

### 11.6 Linked and detached behaviour

When the user creates an independent version, the action should be
explicit. The resulting object should not appear linked to the source if
it no longer receives source updates.

The distinction must be visible in the model and understandable in the
UI: - linked instance: source remains authoritative for shared
properties; - detached copy: local content is independent; - instance
override: local value takes precedence without severing the source
relationship.

These are distinct states. Do not conflate detachment with an ordinary
override.

### 11.7 Acceptance

- A source composition can be reopened and edited.
- The parent instance can be identified before and after source
    editing.
- The instance-level inspector is restored.
- Source changes and instance overrides resolve predictably.
- Detachment, where supported, is deliberate and visible.
- Saving and reopening the project preserves the relationship.

------------------------------------------------------------------------

## 12. Reusable production recipes

The reference builds above validate complete workflows. The following
recipes are smaller repeatable procedures that can be used inside
production projects.

### 12.1 Replacing a subject without rebuilding a plate

1. Select the subject media reference.
2. Replace it through the existing asset selection or relink workflow.
3. Confirm the new asset's intrinsic dimensions.
4. Choose whether to preserve the previous crop or recompute it.
5. Check the image bounds, mask, and frame relationships.
6. Review the result at the final output size.

Expected result: the surrounding frame, annotation, and material
assignments remain intact while the subject changes.

### 12.2 Creating a vertical annotation rail

1. Add the annotation text as a Japanese-capable text object.
2. Select the correct writing mode rather than rotating a horizontal
    line of text.
3. Position the rail relative to the composition or frame edge.
4. Set spacing and scale using the document's logical units.
5. Add a small number of ticks or markers as separate or assembled
    objects.
6. Check the rail at every intended profile.

Expected result: a clear secondary information system that does not
compete with the main subject.

### 12.3 Building a subtitle-safe image

1. Identify the region where the image's important information is
    concentrated.
2. Establish a subtitle zone using the document's safe-area and anchor
    rules.
3. Test the zone against both dark and light image content.
4. Add a backing surface only if contrast cannot otherwise be
    maintained.
5. Confirm the subtitle remains editable and independently timed.
6. Check 16:9 and 9:16 versions.

Expected result: the subtitle reads cleanly without permanently hiding
the image's important content.

### 12.4 Creating a quiet page

1. Remove nonessential decorative objects.
2. Keep the paper surface and one intentional element.
3. Give the element sufficient negative space.
4. Hold the page long enough for the viewer to register it.
5. Avoid adding movement simply to fill the duration.

Expected result: stillness feels authored and meaningful.

### 12.5 Introducing a controlled interruption

1. Establish the visual system clearly before the interruption.
2. Choose one property to break: frame alignment, image stability,
    annotation continuity, or page structure.
3. Keep other elements stable so the change is legible.
4. Use a short, intentional duration.
5. Return to the established system or make the interruption the basis
    for a new section.

Expected result: the interruption reads as an editorial event, not as
random glitch decoration.

### 12.6 Building a closing card

1. Reuse the project's established typography and material identity.
2. Reduce the composition to the final title, name, date, or image.
3. Remove annotations that no longer serve a purpose.
4. Hold the final state long enough to be read.
5. Use a hard cut or restrained fade according to the project's ending
    grammar.

Expected result: closure belongs to the visual system of the project
rather than to a generic end-screen template.

------------------------------------------------------------------------

## 13. From brief to finished sequence

This section defines a practical end-to-end workflow for a new HENKEI
project.

### Phase 1 --- Define the visual and narrative brief

Record: - the central subject or memory; - the intended emotional and
narrative progression; - the dominant visual system: Technical Archive,
Printed Memory, or a deliberate combination; - intended duration or page
count; - output profiles; - subtitle and language requirements; -
required source assets; - any visual references that must be preserved.

Do not begin by choosing effects. Describe what the viewer should notice
and understand.

### Phase 2 --- Prepare source assets

1. Collect the required images, video, illustrations, scans, and audio.
2. Use HENKEI's existing asset import and canonical asset records.
3. Verify intrinsic dimensions and file integrity.
4. Inspect imported bounds and visible crop.
5. Confirm SVG geometry has been sanitized and extracted correctly
    where applicable.
6. Identify missing or unsupported formats early.
7. Avoid duplicating assets simply to make them appear in different
    scenes.

The asset library or overlay should support discovery and replacement
without taking over the composition workspace. It remains part of
HENKEI's current asset architecture.

### Phase 3 --- Establish the master composition

1. Select the primary profile.
2. Establish background or page surface.
3. Build the primary frame or page geometry.
4. Position the subject or illustration.
5. Add the core text and annotations.
6. Establish safe areas and anchors.
7. Validate object bounds and selection handles.
8. Save a clean, untreated structural pass.

At this stage, the composition should already communicate if all
textures and animations are disabled.

### Phase 4 --- Establish reusable structures

Decide whether repeated content should use: - a reusable object
preset; - an assembly preset; - a material preset; - a typography
style; - a motion behaviour; - a transition preset; - an editable scene
preset.

Prefer the smallest useful reusable unit. Do not create a scene preset
for something that is better represented by a simple object assembly.

### Phase 5 --- Build narrative order

1. Establish scene or page order using the existing HENKEI project
    structure.
2. Define the purpose of each scene.
3. Place media and text in their intended sequence.
4. Set shot and page durations.
5. Choose transition grammar.
6. Review the sequence without decorative material.
7. Resolve narrative problems before polishing.

### Phase 6 --- Add material and finish

1. Apply the selected paper, grain, ink, halftone, or reproduction
    treatment.
2. Use stable seeds for reproducible results.
3. Check fine text and image detail.
4. Compare against the untreated version.
5. Remove treatments that do not contribute.
6. Verify material scale at every output profile.

### Phase 7 --- Add motion and timing

1. Animate only elements that benefit from it.
2. Keep static holds where they serve the narrative.
3. Set subtitle timing independently from text content.
4. Check transition overlap and subtitle continuity.
5. Review at normal speed.
6. Do not use audio-reactive graphics as a substitute for editorial
    timing.

### Phase 8 --- Adapt output profiles

1. Create 4:3, 16:9, and/or 9:16 variants as required.
2. Review framing, typography, and safe areas.
3. Save deliberate overrides.
4. Avoid changing the master to fix only one profile.
5. Confirm all profiles resolve the same canonical assets.

### Phase 9 --- Review and export

1. Run the review checklist in Chapter 17.
2. Inspect the complete output, not only individual frames.
3. Check all text and transitions.
4. Verify missing media and font fallback.
5. Export using the intended profile and quality settings.
6. Compare export against the preview.
7. Reopen the saved project and verify editability.
8. Record the final version and any known limitations.

------------------------------------------------------------------------

## 14. Scene and sequence planning templates

### 14.1 Scene card

Use this template for every substantial scene:

``` text
Scene ID:
Scene name:
Narrative purpose:
Visual system:
Primary image / asset:
Main object:
Text / subtitle:
Frame or page structure:
Material treatment:
Motion:
Duration:
Transition in:
Transition out:
Profile-specific decisions:
Linked source compositions:
Instance overrides:
Known limitations:
Review status:
```

### 14.2 Sequence sheet

``` text
Project:
Sequence:
Master profile:
Delivery profiles:
Total intended duration:

Scene order:
1.
2.
3.
4.

Continuity elements:
Elements allowed to change:
Subtitle continuity:
Material continuity:
Transition rules:
Narrative pauses:
Final state:
```

### 14.3 Reusable preset record

``` text
Preset name:
Preset category:
Source identity:
Version:
Purpose:
Required assets:
Exposed parameters:
Default values:
Instance overrides:
Expected bounds:
Responsive behaviour:
Material dependencies:
Typography dependencies:
Motion dependencies:
Compatibility notes:
Known limitations:
```

These are planning and review templates. Their fields should map to the
current project model where it is appropriate; they do not prescribe a
new serialized format.

------------------------------------------------------------------------

## 15. Production organization and naming

### 15.1 Name by role, not by visual guess

Prefer names that reveal what an item does: - `frame_primary` -
`annotation_rail` - `calibration_strip` - `subject_main` -
`subtitle_primary` - `paper_surface` - `illustration_panel` -
`page_number` - `transition_reveal`

Avoid names such as `rectangle_12`, `copy_final_final`, or `red_text_2`
when a semantic name is available.

### 15.2 Distinguish source and instance names

Where the UI and project model expose both identities, make the
relationship understandable: - source name identifies the reusable
composition; - instance label identifies its role in the parent scene; -
overrides identify local changes.

Do not require users to understand internal identifiers to select the
right composition.

### 15.3 Keep the project understandable

A production project should not become a test bench full of unused
objects. Remove unused content only when it is safe to do so and the
user has a clear way to recover or undo the action. Keep experimental
variants in clearly named scenes or files rather than leaving dozens of
invisible objects in the active composition.

### 15.4 Avoid destructive flattening

Maintain editable text, source media links, material parameters, and
scene relationships in the master project. A flattened output may be
generated for delivery, but should not silently replace the editable
source.

------------------------------------------------------------------------

## 16. Troubleshooting by visible symptom

### 16.1 Imported image bounds are wrong

**Symptoms:** selection handles do not match the visible image, the
image appears offset, or scaling behaves unexpectedly.

**Check:** - intrinsic dimensions decoded during import; - canonical
asset record; - orientation or metadata handling; - object-local
bounds; - scene and instance transforms; - crop or mask bounds; -
renderer and inspector agreement.

**Do not:** patch the visible transform by eye or add per-object offsets
that conceal incorrect source geometry.

### 16.2 SVG appears clipped or incorrectly scaled

**Check:** - sanitized SVG content; - width and height attributes; -
viewBox extraction; - unit interpretation; - intrinsic aspect ratio; -
any nested transforms that affect visible geometry.

**Do not:** assume that the SVG's CSS box is the same as its visible
path bounds in every case.

### 16.3 Frame and subject no longer align

**Check:** - which object owns the frame geometry; - whether subject
crop changed; - whether the frame is source-linked or instance-owned; -
whether a profile override altered the frame but not the subject; -
whether the preview and export use the same transform order.

### 16.4 Source changes do not propagate

**Check:** - instance is still linked; - source identity has not
changed; - the edited property belongs to the source rather than a local
override; - dependency and cache invalidation; - save/reopen
persistence.

### 16.5 Instance inspector is missing after Open original

**Check:** - stored parent-scene context; - originating instance
identity; - return navigation state; - selection restoration; -
inspector target resolution; - whether source child selection
incorrectly replaced the parent instance selection.

This is a context-restoration defect. Do not solve it by opening a
duplicate inspector window or creating a second instance system.

### 16.6 Japanese text wraps or rotates incorrectly

**Check:** - text object's writing mode; - glyph shaping and font
fallback; - grapheme-cluster boundaries; - punctuation orientation; -
kinsoku constraints; - available inline and block dimensions; -
profile-specific reflow.

**Do not:** use manual spacing as a permanent workaround for incorrect
shaping or vertical layout.

### 16.7 Grain or paper texture changes unpredictably

**Check:** - seed stability; - time-dependent parameters; - cache
keys; - object and document coordinate spaces; - preview/export
parameter parity; - whether a texture was unintentionally animated.

### 16.8 Preview and export differ

**Check:** - output profile and dimensions; - resolution-dependent
stroke and texture scaling; - font availability and shaping; -
frame-rate and time evaluation; - transition boundary calculations; -
object visibility and editor-only overlays; - colour and alpha
interpretation; - media decode and crop behaviour.

A preview/export mismatch is a pipeline defect until proven otherwise.
Do not normalize it as an unavoidable difference.

### 16.9 Sequence feels visually repetitive

**Check:** - every shot has the same information density; - the frame
system dominates the subject; - every subtitle line uses the same
motion; - all pages have identical timing; - transitions repeat without
editorial purpose; - negative space is being filled unnecessarily.

Possible correction: keep the core system stable while varying shot
scale, image content, page density, subtitle timing, or the amount of
information shown.

------------------------------------------------------------------------

## 17. Review and quality-control checklist

Use this before any final delivery. It is intentionally practical and
should be completed against the actual output.

### 17.1 Composition

- [ ] The primary subject or message is immediately identifiable.
- [ ] The visual hierarchy remains clear at delivery size.
- [ ] Frames and page boundaries align.
- [ ] Negative space is intentional.
- [ ] Decorative elements do not overwhelm the content.
- [ ] Every object has a clear role.

### 17.2 Geometry and assets

- [ ] Imported dimensions and intrinsic geometry are correct.
- [ ] Selection bounds correspond to visible object bounds.
- [ ] Aspect ratios are preserved unless deliberately changed.
- [ ] Masks and crops behave as expected.
- [ ] Missing or unsupported assets are resolved.
- [ ] No hidden local file dependency is required for reopening.

### 17.3 Typography and subtitles

- [ ] Text remains editable in the master.
- [ ] Japanese writing mode is correct.
- [ ] Punctuation and line breaks are correct.
- [ ] Font fallback is acceptable.
- [ ] Subtitle timing allows reading.
- [ ] Subtitles do not cover important image content.
- [ ] Profile adaptation preserves legibility.

### 17.4 Materials

- [ ] Material treatment supports the image rather than obscuring it.
- [ ] Seeds and parameters are reproducible.
- [ ] Text and fine lines remain legible.
- [ ] No unintended texture flicker appears.
- [ ] Material scale is appropriate to each profile.

### 17.5 Motion and edit

- [ ] Motion has a narrative or informational purpose.
- [ ] Stillness is preserved where useful.
- [ ] Transition timing is intentional.
- [ ] Subtitle bridges behave correctly across cuts.
- [ ] No unrequested audio-reactive visual behaviour is present.
- [ ] Playback and audio synchronization are checked where relevant.

### 17.6 HENKEI document integrity

- [ ] Source compositions remain editable.
- [ ] Linked instances are distinguishable from detached copies.
- [ ] Instance overrides are preserved.
- [ ] Open original returns to the correct parent context.
- [ ] The instance-level inspector is restored.
- [ ] Undo/redo behaves predictably across editing contexts.
- [ ] Save/reopen preserves the composition and its relationships.

### 17.7 Rendering and export

- [ ] Preview and export are visually consistent.
- [ ] Output dimensions and frame rate are correct.
- [ ] No editor-only overlays are included.
- [ ] Alpha and colour handling are correct.
- [ ] Text and media are present for the full intended duration.
- [ ] The exported file can be opened and played.
- [ ] The editable project is retained separately from flattened
    delivery media.

------------------------------------------------------------------------

## 18. Acceptance test matrix

These tests translate the chapter into observable product behaviour.
They should be automated where practical and supported by a manual
visual review for artistic qualities.

  -----------------------------------------------------------------------
  Test ID           Area              Action            Expected result
  ----------------- ----------------- ----------------- -----------------
  AT-01             Reference project Open RB-01        All native
                                                        objects and
                                                        assets resolve

  AT-02             Geometry          Import image with Intrinsic
                                      known dimensions  dimensions and
                                                        bounds are
                                                        correct

  AT-03             Geometry          Resize subject    Aspect ratio and
                                                        crop behaviour
                                                        are correct

  AT-04             Reuse             Change shared     Linked instances
                                      frame source      update

  AT-05             Override          Change one        Other instances
                                      instance's local  remain unchanged
                                      value

  AT-06             Source editing    Open original and Parent and
                                      return            originating
                                                        instance are
                                                        restored

  AT-07             Inspector         Return from       Instance-level
                                      source editor     inspector is
                                                        shown

  AT-08             Detachment        Detach a linked   Detached item no
                                      item where        longer receives
                                      supported         source changes

  AT-09             Typography        Render Japanese   Shaping,
                                      mixed-script      punctuation and
                                      sample            writing mode are
                                                        correct

  AT-10             Subtitle          Change line       Wording and
                                      timing            timing remain
                                                        independently
                                                        editable

  AT-11             Montage           Continue subtitle Text continuity
                                      across cut        is preserved

  AT-12             Material          Render same seed  Results are
                                      twice             deterministic

  AT-13             Material          Change relevant   Cache invalidates
                                      parameter         and output
                                                        updates

  AT-14             Responsive        Generate 4:3,     No unintended
                                      16:9, 9:16        distortion or
                                                        clipping

  AT-15             Rendering         Compare preview   Geometry, text
                                      and export        and materials
                                                        match

  AT-16             Project integrity Save, close,      Source/instance
                                      reopen            relationships
                                                        persist

  AT-17             Undo/redo         Edit source and   History does not
                                      return            corrupt parent
                                                        context

AT-18             Delivery          Export a complete File dimensions,
                                      sequence          duration and
                                                        playback are
                                                        correct
  -----------------------------------------------------------------------

### 18.1 Visual regression fixtures

Keep stable test fixtures for: - a character with detailed silhouette; -
a light paper page; - a dark image with fine midtones; - Japanese
vertical and horizontal typography; - a subtitle line over both light
and dark footage; - a linked source composition with two differently
overridden instances; - a three-profile composition; - a transition with
a subtitle crossing its boundary.

Use deterministic seeds and fixed output settings for material and
rendering comparisons. Visual regression tolerances should account for
intentional rendering differences, but should not hide layout shifts,
missing glyphs, or geometry errors.

### 18.2 Manual artistic review

Not every quality can be reduced to a pixel comparison. A reviewer
should still assess: - whether the composition feels authored; - whether
the subject remains dominant; - whether stillness is useful; - whether a
page or cut has narrative purpose; - whether material treatment feels
coherent; - whether subtitle timing supports reading and meaning.

Automated tests validate the system. Human review validates the work.

------------------------------------------------------------------------

## 19. Suggested implementation sequence for the workflows

The order below prioritizes a functioning production path. It does not
replace the established HENKEI milestone register or authorize a new
branch or architecture.

### W1 --- Reliable composition foundation

Required: - canonical asset geometry; - consistent object bounds and
transforms; - correct selection and inspector geometry; - reliable text
measurement; - save/reopen integrity.

Without this, every higher-level recipe becomes fragile.

### W2 --- Native reusable compositions

Required: - source composition identity; - linked instance identity; -
meaningful exposed parameters; - local instance overrides; - clear
linked/detached status; - source update propagation.

### W3 --- Context-safe original editing

Required: - Open original navigation; - preserved parent context; -
preserved originating instance identity; - restored instance-level
inspector; - undo/redo and save/reopen correctness.

This is a foundational interaction, not a convenience feature.

### W4 --- Narrative and subtitle workflow

Required: - editable subtitle text; - independent timing; - reliable
line layout; - stable scene/shot order using the existing document
model; - transitions that preserve text continuity when required.

### W5 --- Material reproducibility

Required: - deterministic seeds; - correct coordinate spaces; -
parameter-aware caching; - preview/export parity; - material scaling
across profiles.

### W6 --- Responsive composition

Required: - profile-aware constraints and anchors; - deliberate crop and
reflow; - per-profile review; - clear separation between shared
properties and profile overrides.

### W7 --- Delivery reliability

Required: - reproducible export configuration; - correct frame/time
evaluation; - stable typography and media decode; - output validation; -
project handoff and relinking clarity.

Do not prioritize large preset catalogues, elaborate transitions, or
many decorative effects ahead of geometry, context restoration,
typography, and output parity.

------------------------------------------------------------------------

## 20. Implementation mapping rules

This chapter describes user-visible workflows. Before implementing any
item, map it to the current HENKEI codebase.

### 20.1 Inspect before extending

For each feature: 1. locate the existing document or scene model; 2.
identify the current object and asset contracts; 3. inspect the renderer
and bounds calculation; 4. locate the property inspector and selection
model; 5. identify existing preset or source/instance mechanisms; 6.
trace save/load and serialization; 7. trace preview and export
evaluation; 8. extend the smallest existing path that owns the
behaviour.

Do not infer implementation names from this document's conceptual
labels.

### 20.2 Preserve the established rendering approach

HENKEI must preserve the existing rendering approach identified by the
project's source reference. Changes should improve the current rendering
system rather than introducing a parallel rendering stack. Any rendering
refactor must include parity tests against existing compositions.

### 20.3 No parallel systems

Do not implement: - a second scene graph for reusable compositions; - a
new asset catalogue beside the existing canonical asset records; - a
separate inspector for smart objects; - a second timeline for subtitle
timing; - an independent preset database; - an export-only scene
representation that diverges from the editable document.

A new module is valid when it clarifies ownership within the existing
architecture. It is not valid merely because a new feature is being
added.

### 20.4 Keep feature scope honest

If a recipe requires an unsupported operation: - identify the missing
capability; - record the user-visible expected behaviour; - define the
smallest coherent implementation increment; - provide a manual workflow
only when it is safe and does not undermine document integrity; - do not
claim the feature exists until it is implemented and verified.

------------------------------------------------------------------------

## 21. Production handoff

Every finished HENKEI project should be understandable by another
person---or by the same person returning to it later---without
reverse-engineering the entire document.

### 21.1 Handoff contents

A production handoff should include: - editable HENKEI project; -
required media assets or documented relinking instructions; - output
profile(s); - final exported deliverable(s); - scene or sequence
overview; - source/instance relationship notes for reusable
compositions; - font and material dependencies; - known limitations; - a
short record of final review and export settings.

### 21.2 Handoff integrity

Before declaring a project complete: 1. save the final editable project;
2. close and reopen it; 3. verify that assets resolve; 4. verify that
linked sources remain linked; 5. verify that the instance inspector
works after source editing; 6. verify text and material rendering; 7.
open the exported deliverable independently; 8. confirm that the export
corresponds to the saved project version.

### 21.3 Version labels

Use a human-readable project version or delivery label. Do not rely only
on a timestamp or filenames such as `final2_reallyfinal`. Version labels
should identify a reviewed state, not merely an autosave.

------------------------------------------------------------------------

## 22. Final production philosophy

HENKEI's visual language works because it balances two kinds of
authorship.

The Technical Archive creates order: the frame, annotation, calibration
marks, measured spacing, and carefully held image. The Printed Memory
creates material presence: paper, ink, illustration, printed text, and
the irregularities of reproduction. Narrative timing connects them. A
subtitle can carry a thought across a cut; a stable frame can make
changing images feel like one record; a nearly empty page can provide a
pause stronger than an animated transition.

The production system should make those decisions easier to express and
safer to revise. It should not impose a generic template on every
project or turn every still image into an effect stack.

The practical standard is simple:

- compositions remain editable;
- source and instance relationships remain understandable;
- imported geometry is correct;
- Japanese typography is treated as real typesetting;
- materials are deliberate and reproducible;
- motion serves narrative;
- multiple formats are composed rather than blindly resized;
- preview and export agree;
- the project can be reopened and continued without losing context.

That is the point at which the visual language becomes a usable part of
HENKEI rather than a collection of disconnected visual ideas.

------------------------------------------------------------------------

## Appendix A --- Compact production checklist

``` text
BRIEF
[ ] Narrative intent is clear
[ ] Technical Archive / Printed Memory choice is deliberate
[ ] Delivery profiles are known

ASSETS
[ ] Sources are imported through the existing asset system
[ ] Intrinsic geometry is correct
[ ] Missing media is resolved

COMPOSITION
[ ] Main subject and hierarchy are established
[ ] Frame/page geometry is correct
[ ] Negative space is intentional
[ ] Text and annotations are editable

REUSE
[ ] Shared structures use the appropriate native preset/source
[ ] Instance overrides are intentional
[ ] Open original and return preserve parent context

NARRATIVE
[ ] Scene order is clear
[ ] Subtitle wording and timing are independent
[ ] Cuts and transitions support the text
[ ] Stillness is used deliberately

FINISH
[ ] Materials are restrained and deterministic
[ ] Motion has a purpose
[ ] All output profiles are reviewed

DELIVERY
[ ] Preview and export match
[ ] Project saves and reopens correctly
[ ] Assets and dependencies are documented
[ ] Final deliverables are independently verified
```

## Appendix B --- Visual-language decision table

  -----------------------------------------------------------------------
  Production question     Technical Archive       Printed Memory tendency
                          tendency
  ----------------------- ----------------------- -----------------------
  Main surface            Dark, near-black,       Warm cream or
                          controlled              grey-white paper

  Main structure          Rectangular frame,      Page boundary, printed
                          guides, calibration     border, panels

  Image character         Observed, measured,     Illustrated,
                          documented              reproduced, remembered

  Text role               Annotation, identifier, Title, caption, printed
                          technical note          narrative

  Colour                  Restrained accent,      Restrained print or
                          often red               illustration accents

  Texture                 Grain, photocopy,       Fibre, ink, halftone,
                          controlled wear         paper irregularity

  Motion                  Stable hold, restrained Page or panel change,
                          framing, deliberate     quiet image movement
                          interruption

  Narrative device        Record, observation,    Memory, sequence,
                          classification          printed fragment

Common failure          Generic HUD or          Generic vintage filter
                          excessive technical     or excessive distress
                          decoration
  -----------------------------------------------------------------------

## Appendix C --- What must remain true across every recipe

1. HENKEI's existing document and rendering architecture remains
    authoritative.
2. Current object, scene, asset, preset, property, and export contracts
    are extended rather than duplicated.
3. Scene presets remain editable source compositions where the
    established model supports them.
4. **Open original** returns to the correct parent editing context and
    restores the instance-level inspector.
5. Imported media geometry is derived from real intrinsic dimensions
    and sanitized vector geometry.
6. Japanese text uses proper shaping, writing modes, and line-breaking
    rules.
7. No recipe requires audio-reactive graphics.
8. Every composition remains useful as a still image before animation
    is added.
9. Profile adaptation is intentional and inspectable.
10. Preview/export parity and project reopenability are part of
    completion, not optional polish.
