# eli_lab Visual Language

## Production Bible --- Chapter 01: Visual Grammar, Materials, Composition and Motion

**Document status:** Foundational specification\
**Version:** 1.0 --- 26 December 2026\
**Scope:** Reverse-engineering guide based on the supplied video-frame
references\
**Intended use:** A practical art-direction and technical specification
for the eli_lab video editor\
**Document type:** Living production document; this chapter establishes
the visual grammar and the rules from which later chapters can define
implementation details.

------------------------------------------------------------------------

# 0. How to use this document

This document describes the visual language visible in the supplied ELI
LAB video frames and translates those observations into a repeatable
production method. It is written both for a human editor and as a
specification that can guide the design of a native editing/compositing
application.

It is not a claim about the exact software, plugins, cameras, source
files or production history used to create the reference video. Still
images reveal appearance and compositional relationships; they do not
reliably reveal the exact toolchain. Where a production method is
inferred, it is labelled as a likely or recommended method rather than a
verified fact.

The document distinguishes three kinds of statements:

- **Observed:** directly visible in the supplied frames.
- **Interpretation:** a reasoned reading of how a visual decision
    functions.
- **Implementation recommendation:** a proposed way to reproduce or
    extend the visual language in the editor.

The distinction matters. A reverse-engineered style guide should
preserve what is actually present while making uncertainty explicit. It
should not turn plausible guesses into false production history.

## 0.1 Core proposition

eli_lab's visual language is built from a tension between **controlled
graphic systems** and **imperfect physical imagery**.

The controlled side includes frames, registration marks, brackets,
grids, metadata, vertical text, title cards and repeated compositional
rules. The imperfect side includes grain, dust, worn paper, pencil
marks, photocopy noise, uneven ink, soft or rough image edges, imperfect
drawings and fragile subject movement.

The visual identity does not come from distress alone. It comes from
placing vulnerable, ambiguous or emotionally charged imagery inside a
precise editorial or technical structure.

The editor must preserve both sides of this contrast.

> **Design principle:** Preserve the imperfections of physical media
> while maintaining the precision and editability of a digital
> composition system.

## 0.2 Reference material covered

The supplied reference set includes two broad families:

1. **Technical Archive:** dark compositions with white technical
    borders and symbols, red vertical Japanese annotations, framed
    character footage, waveform-like graphics, calibration marks and
    granular surfaces.
2. **Printed Memory:** cream or grey paper compositions, hand-drawn or
    manga-like illustrations, printed borders, Japanese text, pencil and
    ink marks, photocopy-like reproduction and restrained colour
    accents.

Some frames bridge these families. A technical character presentation
can use paper-like grain; a printed page can use a rigid frame; a title
card can sit between a clean editorial surface and a distressed archival
border. These are not mutually exclusive themes. They are two
compositional modes within one visual language.

------------------------------------------------------------------------

# 1. Visual identity and art direction

## 1.1 The visual world

The references suggest a world in which images are treated as documents,
records, reproductions or fragments recovered from another medium. The
image rarely appears as a neutral, clean digital asset. It is presented
as something that has passed through a process: filmed, printed, copied,
scanned, annotated, framed, catalogued or damaged.

The imagery can feel like:

- a frame captured from an experimental broadcast;
- a technical recording or observation sheet;
- a page from an old illustrated book;
- a photocopied manga panel;
- an archival title card;
- a personal notebook or illustrated diary;
- a laboratory or media-transfer record;
- a fragment of an incomplete film.

These are useful art-direction analogies, not literal claims that every
shot represents a specific object.

## 1.2 The defining contrast

The most important recurring contrast is:

  Controlled structure          Physical / emotional instability
  ----------------------------- -----------------------------------
  Rectangular frames            Uneven, distressed edges
  Repeated measurement marks    Irregular hand-drawn strokes
  Precise alignment             Slightly imperfect placement
  Metadata and labels           Ambiguous or poetic imagery
  Strong borders                Soft, grainy footage
  Geometric tracking guides     Organic subject movement
  Consistent graphic language   Different source-media textures
  Deliberate negative space     Accumulated dust, grain and marks

Neither side should dominate completely. If everything is perfectly
clean, the work loses its archival and handmade character. If everything
is distressed, the composition loses hierarchy and legibility.

## 1.3 Emotional register

The supplied frames support an atmosphere of distance, memory, quiet
unease, nostalgia and fragile presence. The visual treatment often
creates the impression that the viewer is looking at something that is
not entirely available: a person partly obscured by grain, a drawing
reproduced from paper, a fragment of a scene held inside a frame, or a
title isolated on an aged surface.

This should not be interpreted as a requirement that every eli_lab video
be sad, nostalgic or dark. It is a description of the emotional register
of this particular visual family. The production system should make the
visual language available without forcing a single narrative mood.

## 1.4 What the style is not

Avoid reducing the language to any of the following:

- a generic VHS filter;
- a generic cyberpunk HUD;
- a standard glitch pack;
- a distressed-paper overlay placed over every shot;
- a monochrome preset;
- a collection of decorative crosses and lines;
- a fixed title template;
- a uniform grain layer applied at the end.

Those treatments may contain individual ingredients, but they do not
reproduce the compositional logic. The visual language depends on
relationships between the subject, frame, annotations, material,
typography, empty space and motion.

------------------------------------------------------------------------

# 2. The two primary visual systems

## 2.1 System A --- Technical Archive

### 2.1.1 Definition

Technical Archive is the dark, instrumented composition mode. It places
footage, character imagery or other visual subjects inside a graphic
structure made from borders, inner frames, brackets, calibration
symbols, ticks, waveform marks, annotations and other technical-looking
details.

Its background is usually near-black and visibly textured. The principal
graphic elements are off-white rather than perfectly digital white. Red
Japanese text acts as a strong editorial accent in several examples.

The result should feel like an image being observed, registered,
measured or preserved---not like a futuristic interface pasted onto a
video.

### 2.1.2 Typical layer order

A practical layer stack, from bottom to top:

1. **Base surface:** near-black field, potentially with subtle
    unevenness.
2. **Surface texture:** fixed or slowly changing grain, dust, fibres or
    scratches.
3. **Outer frame:** large rectangular border, sometimes with imperfect
    or rough edges.
4. **Secondary frame:** a thinner inset rectangle or parallel border.
5. **Footage / subject:** character, video, still image or animation.
6. **Subject-specific mask:** crop, silhouette, matte or other
    boundary.
7. **Tracking / crop guides:** dashed rectangles, corner brackets and
    framing marks.
8. **Annotations:** Japanese vertical text or other editorial labels.
9. **Instrumentation:** waveform, ticks, crosses, measurement marks and
    signal lines.
10. **Decorative anchors:** circles, hatching, stars, small symbols or
    repeated marks.
11. **Final integration:** subtle grain, edge interaction or
    colour/contrast adjustment where required.

This is a suggested editable stack, not a claim that the original frames
were built in exactly this order. Some graphic elements may sit behind
the subject; others may overlap it. The editor must support arbitrary
layer ordering.

### 2.1.3 Outer and inner frames

The large outer rectangle establishes the principal viewing area. A
second, inset rectangle creates depth and the feeling of a framed
document or technical display.

Properties to expose:

- position and dimensions;
- independent horizontal and vertical inset;
- stroke width;
- stroke colour;
- opacity;
- corner treatment;
- line continuity;
- edge roughness;
- local irregularity;
- optional double-line spacing;
- optional hand-drawn variation;
- whether the frame sits above or below the footage.

Do not force every frame to be perfectly centred. The references include
a strong rectangular frame but also allow other elements to sit outside
it, including vertical annotations and right-side calibration marks.

### 2.1.4 Imperfect borders

The borders are not merely thin geometric rectangles. Their edges can
appear rough, uneven, slightly broken or hand-worked. Some areas look
more irregular than others.

The editor should offer two construction modes:

**Geometric mode** - exact rectangle; - predictable dimensions; -
uniform or intentionally varied stroke; - precise alignment and
snapping.

**Hand-worked mode** - controlled edge deviation; - stroke-width
variation; - small endpoint deviations; - optional breaks or gaps; -
mild local waviness; - deterministic irregularity.

The hand-worked mode must be controllable. A global "roughness" slider
is not sufficient if it produces uniform noise on every edge. Ideally,
each edge can have its own roughness, frequency, amplitude and seed.

A generated border should remain stable across frames. Do not regenerate
its shape on every rendered frame unless the user explicitly enables
animated edge instability.

### 2.1.5 Inner framing and tracking guides

The references use nested visual boundaries: a large outer frame, an
inner image area, and sometimes a smaller dashed rectangle or
corner-bracket region around the subject.

These layers have different meanings and should remain separate objects:

- **Document frame:** defines the overall composition.
- **Footage aperture:** defines the visible source image region.
- **Tracking guide:** suggests a focus, scan or selection region.
- **Corner brackets:** indicate a region without drawing a complete
    rectangle.
- **Dashed guide:** provides a lighter or more temporary boundary.

The editor should not merge all these into a single "frame" object. Each
has different placement, visibility, animation and hierarchy
requirements.

### 2.1.6 Calibration marks and symbols

Repeated marks appear around the composition, especially along an edge.
They include plus signs, short ticks, crosshair-like symbols, small
circles, registration-like shapes and diagonal hatching.

Their role is not simply decoration. They establish a visual vocabulary
of measurement and recording.

Recommended object types:

- `CalibrationTick`
- `Crosshair`
- `RegistrationMark`
- `CornerBracket`
- `CircleMarker`
- `HatchingStrip`
- `ScaleLine`
- `SignalMarker`

Each object should expose position, rotation, scale, stroke, opacity,
spacing, repetition count and optional hand-worked variation.

A repeated row or column of marks should be generated from a reusable
pattern object rather than individually duplicated shapes. It must still
be possible to edit or break apart the pattern when needed.

### 2.1.7 Waveforms and signal graphics

The references include both a simple horizontal oscillating line and a
more energetic waveform-like graphic. These elements can function as
visual instrumentation, a rhythmic accent or a signal motif.

The editor should support three modes:

1. **Static authored waveform:** a manually drawn shape or imported
    vector.
2. **Audio-derived waveform:** generated from an audio signal using a
    selected analysis window.
3. **Keyframed signal:** manually animated through control points or a
    curve.

Do not assume that every waveform is intended to be an accurate audio
meter. It may be symbolic or composed for visual rhythm. Preserve the
ability to edit it independently of the audio.

Useful parameters:

- source mode;
- audio source;
- analysis channel or channel mix;
- time window;
- amplitude scale;
- smoothing;
- baseline;
- line width;
- point count or resolution;
- colour;
- opacity;
- display range;
- envelope or pulse animation;
- manual offset;
- animation curve.

The waveform should not automatically dominate the composition. It is
often a small visual event surrounded by negative space.

### 2.1.8 Vertical Japanese annotations

Vertical Japanese text is one of the strongest identifying elements in
the dark compositions. It is positioned near the left edge and often
uses a red or warm red colour. It may sit outside the principal image
frame, with a small vertical ruler or tick sequence nearby.

This text is editorial, not a conventional subtitle. It should be
treated as a graphic object.

Requirements:

- true vertical Japanese typesetting;
- `vertical-rl` writing direction where appropriate;
- correct Japanese punctuation orientation;
- support for Japanese line-breaking rules;
- per-character spacing;
- line spacing;
- font selection and fallback;
- alignment;
- colour and opacity;
- text box bounds;
- manual glyph positioning where required;
- rotation as a separate option, not a substitute for vertical
    typesetting;
- texture or ink treatment;
- animation per block or per character.

The editor must preserve the difference between a vertical text layout
and a horizontal text object rotated by 90 degrees. They do not produce
equivalent Japanese typography.

### 2.1.9 Negative space

The dark field is not empty because nothing has been added. It is a
deliberate compositional region. It gives the central subject and small
technical graphics room to exist.

Do not fill every unused area with extra HUD elements. The references
rely on a small number of repeated anchors and a large amount of dark
space.

A useful design check is to temporarily hide the footage and ask whether
the graphic composition still has a clear hierarchy. Then hide the
graphics and check whether the subject remains readable. Both layers
should work independently and together.

------------------------------------------------------------------------

## 2.2 System B --- Printed Memory

### 2.2.1 Definition

Printed Memory is the paper-based, illustration-led composition mode. It
treats the frame as a page, a reproduction or a fragment from a printed
object.

The supplied examples include cream paper, grey-white photocopy-like
surfaces, black printed borders, pencil or ink illustrations, Japanese
text, restrained colour accents and subtitles integrated into the image.

This system is not simply a paper texture behind a video. The page
itself is a composition with its own margins, frame, illustration areas,
text areas and visual rhythm.

### 2.2.2 Two primary paper surfaces

**Paper A --- Warm archival paper**

Visual characteristics: - cream, beige or warm grey base; - subtle
surface variation; - visible fibres or speckles; - soft tonal
contrast; - slight age or discoloration; - rounded or worn page edges in
some treatments.

Use for: - title cards; - illustrated diary pages; - editorial
compositions; - memory fragments; - clean but aged printed surfaces.

**Paper B --- Cold photocopy paper**

Visual characteristics: - grey-white or cool off-white base; - more
visible grain and reproduction noise; - stronger black/white contrast; -
rougher borders; - occasional uneven exposure; - possible ink density
variation.

Use for: - manga-like reproductions; - photocopied illustrations; -
high-contrast drawings; - deliberately degraded page imagery.

These should be separate material presets, not one surface with a
temperature slider. They can share a common material interface while
retaining distinct texture models.

### 2.2.3 Page as a composition object

A `PrintedPage` should contain independently editable children:

- paper surface;
- page border;
- optional inner frame;
- illustration slot or slots;
- text block or blocks;
- caption or subtitle region;
- optional folio or metadata;
- decorative marks;
- optional scan shadow or page-edge treatment.

The page should have its own coordinate system. Its children should be
positioned relative to the page rather than the full project canvas.
This makes it possible to resize or reposition the page while preserving
its internal layout.

### 2.2.4 Page layouts

The supplied material suggests several useful layout families:

**Single illustration** - one dominant image; - broad margins; -
optional caption or text; - simple frame.

**Multiple panels** - two or more separate image regions; - shared page
border; - independent cropping and scale; - optional asymmetry.

**Editorial page** - text and illustration share the same surface; -
text may be vertical or horizontal; - large negative space remains
intentional.

**Title page** - a strong title; - small author or project line; - paper
field; - restrained frame; - little or no additional decoration.

**Image plate** - one image within a larger field; - visible border and
margin; - optional handwritten or printed annotation.

The editor should offer these as starting layouts, not fixed templates.

### 2.2.5 Illustration types

The references show or suggest several distinct source-image treatments:

- loose pencil drawing;
- inked line drawing;
- manga-like monochrome illustration;
- halftone reproduction;
- photocopy-style high-contrast image;
- coloured-pencil or muted hand-coloured image;
- rough sketch with visible construction lines.

The editor should preserve the original source and provide
non-destructive treatment layers. A pencil drawing should not be
permanently converted into a high-contrast photocopy just because that
treatment is active in the preview.

### 2.2.6 Printed borders

Printed-page borders are generally more material and editorial than the
technical frames in System A. They may look like a printed rectangle, a
rough page edge, a double frame or a dark border reproduced with
imperfect ink.

Keep `PrintedBorder` separate from `ArchiveFrame`:

- `ArchiveFrame` belongs to a technical composition and can behave
    like a viewfinder or measurement boundary.
- `PrintedBorder` belongs to a page or printed image and should behave
    like ink on a physical surface.

A printed border may have ink spread, uneven density, slight
registration offset, edge wear and paper interaction. A technical frame
should instead emphasize line geometry and measurement-like placement.

### 2.2.7 Captions and subtitles

Some supplied frames show Japanese subtitles at the bottom of the image,
while other text is printed directly into the page. These are different
roles.

Support: - subtitle track; - editorial page text; - embedded
illustration lettering; - title; - annotation; - caption.

Do not force all text into a single subtitle system. Subtitle timing and
safe-area behaviour differ from static page typography.

------------------------------------------------------------------------

# 3. Shared graphic vocabulary

The two systems share a library of shapes and compositional devices, but
their material treatment and purpose can differ.

## 3.1 Rectangles and borders

Rectangles are the main structural shape. They establish a viewing area,
page boundary, panel, image slot or selection region.

The editor should provide: - exact rectangles; - double rectangles; -
incomplete rectangles; - corner-only brackets; - dashed rectangles; -
rough rectangles; - printed rectangles; - masked rectangles.

Each type needs independent control over bounds, stroke, fill, corner
treatment, opacity and material behaviour.

## 3.2 Lines and ticks

Lines may act as rulers, dividers, signal baselines or graphic accents.

Expose: - start and end points; - line width; - cap style; - dash
pattern; - spacing; - colour; - opacity; - endpoint variation; -
optional roughness.

Repeated ticks should be a pattern object with count, spacing, direction
and offset.

## 3.3 Crosses and registration marks

Crosses appear as small, repeated graphic anchors and as larger
star-like marks. They should be editable as symbols, not merely typed
plus signs.

Support: - simple plus; - unequal-arm cross; - registration cross; -
multi-point star; - hand-drawn cross; - custom imported vector symbol.

## 3.4 Diagonal hatching

A repeated diagonal hatch strip appears near the bottom-right region in
multiple technical frames. It acts as a recurring visual signature.

A `HatchingPattern` should support: - line angle; - spacing; - stroke
width; - line length; - clipping region; - start and end margin; -
regular or irregular spacing; - roughness; - opacity; - animation offset
if desired.

The pattern should be clipped to its own bounds and should not require
manually drawing every stripe.

## 3.5 Circles and small markers

Small circles can sit on a frame edge or function as registration or
attachment marks. They should be available as reusable objects with
outline/fill options and alignment anchors.

## 3.6 Decorative versus functional marks

A recurring danger in reproducing this style is treating every symbol as
decoration. Some marks establish a frame, some indicate a measurement,
some balance the composition, and some are simply recurring graphic
motifs.

The editor should not force semantic classification, but its object
library should preserve useful distinctions. A user should be able to
group marks into a reusable "calibration strip" or "archive frame
assembly" while still editing individual members.

------------------------------------------------------------------------

# 4. Colour and tonal behaviour

## 4.1 Palette philosophy

The palette is restrained. Most compositions are built from black,
charcoal, off-white, cream, grey and ink-like dark tones. Red is a
prominent accent in some technical compositions and title or annotation
elements. Muted teal or other restrained colour may appear in
hand-coloured illustrations.

The palette should remain limited by default, but not locked. Source
imagery can contain colour, and selective colour can be meaningful.

## 4.2 Working palette references

The following are approximate working values derived by visual
inspection of the displayed references. They are not measured colour
samples or authoritative brand tokens.

### Technical Archive

  Role               Approximate colour Use
  ---------------- -------------------- ------------------------
  Deep black                  `#080808` Main background
  Charcoal                    `#242424` Secondary dark surface
  Warm off-white              `#D8D5CC` Frames and marks
  Paper white                 `#F4F1E8` Bright graphic details
  Annotation red              `#D94B4E` Japanese vertical text

### Printed Memory

  Role           Approximate colour Use
  ------------ -------------------- ---------------------------------
  Warm paper              `#D8D1BE` Archival page
  Pale paper              `#ECEAE1` Cold or light page
  Ink black               `#353431` Printed illustration and text
  Muted red               `#A33C3C` Selective printed accent
  Muted teal              `#7D9A99` Restrained hand-coloured detail

## 4.3 Selective colour

The editor should allow a composition to be mostly monochrome while
preserving selected colour elements. For example, a red annotation can
remain red while footage is desaturated; a drawing can retain a muted
teal pencil accent while the page remains grey; a title can use a
distinct ink colour.

Do not apply global monochrome after all layers have been flattened
unless the user explicitly chooses that result. Prefer per-layer or
per-group colour processing.

## 4.4 Tonal controls

A source treatment should expose: - exposure or brightness; -
contrast; - gamma; - black point; - white point; - saturation; - hue; -
channel mix; - threshold; - posterization or tonal steps where
appropriate.

The order of these operations matters. For example, a photocopy
treatment may threshold after contrast adjustment; a paper texture may
be composited after the image has been toned; a red annotation may sit
above a monochrome footage group.

The editor should make processing order visible and editable.

------------------------------------------------------------------------

# 5. Texture and material system

Texture is foundational, not a finishing filter. Different textures have
different spatial and temporal behaviours and must be represented
separately.

## 5.1 Film grain

Grain is a fine, distributed texture that can change from frame to
frame. It should not be confused with fixed paper fibres or dust.

Parameters: - amount; - grain size; - luminance or chroma grain; -
monochrome mode; - distribution; - temporal variation; - seed; -
blending mode; - opacity.

Recommended behaviour: - allow a fixed seed for deterministic renders; -
allow temporal variation for moving grain; - allow a static mode for a
scanned or printed surface; - avoid crushing the underlying image with
excessive grain; - allow grain to be applied to a footage group, a
single layer or the final composite.

## 5.2 Paper fibres and surface grain

Paper texture is generally fixed relative to the paper object. It should
remain attached to the page as the page is moved or scaled.

Parameters: - source texture; - scale; - rotation; - contrast; -
opacity; - colour tint; - fibre visibility; - speckle amount; - surface
unevenness; - edge treatment.

The material should have a clear coordinate space: page-local,
composition-local or world/canvas-local. The user must be able to decide
whether the texture moves with the page or stays fixed in the
composition.

## 5.3 Dust

Dust is a set of particulate marks. It may be static, animated or
generated from a texture source.

Parameters: - density; - size distribution; - opacity; - blur; -
movement; - drift direction; - lifetime; - seed; - compositing mode.

Dust should not be represented by the same algorithm as grain. It has
discrete particles, whereas grain is a distributed texture.

## 5.4 Scratches

Scratches are elongated marks with direction and length. They may be
fixed, appear intermittently or move with a film surface.

Parameters: - density; - length range; - width; - angle; - opacity; -
blur; - orientation distribution; - temporal behaviour; - seed.

## 5.5 Halftone

Halftone simulates an image reproduced through a printed dot pattern. It
should be treated as a print process, not simply a generic pixelation
filter.

Parameters: - dot size or frequency; - dot shape; - angle; - threshold
or tonal mapping; - contrast; - screen method; - blend mode; - optional
channel-specific screens; - clipping region.

The editor should make it possible to apply halftone to an illustration
while leaving the paper and typography untouched.

## 5.6 Photocopy treatment

Photocopy appearance is a combination of tonal compression, high
contrast, reproduction noise, edge degradation and sometimes uneven
exposure.

Possible stages: 1. source tonal adjustment; 2. contrast and black/white
point; 3. optional threshold or limited tonal range; 4. reproduction
noise; 5. slight blur or resampling; 6. edge or density variation; 7.
paper compositing.

Parameters: - contrast; - threshold; - black density; - white
clipping; - noise amount; - noise scale; - edge softness; - exposure
unevenness; - optional slight skew; - optional generation seed.

Avoid a single "photocopy" checkbox. The effect should be inspectable
and adjustable.

## 5.7 Ink spread and ink density

Printed ink may appear uneven, softened or slightly expanded into the
paper.

Parameters: - spread radius; - edge softness; - density; - local
variation; - paper interaction; - colour; - opacity.

This should be subtle by default. Excessive spread will make Japanese
text and fine illustrations unreadable.

## 5.8 Print misregistration

Misregistration describes small alignment differences between separate
print layers or colour channels.

Parameters: - horizontal offset; - vertical offset; - angle; - channel
or layer selection; - opacity; - edge visibility; - temporal stability.

Use it selectively. It should not turn every composition into an RGB
glitch effect. In this visual language, misregistration is a
physical-print cue, not a general-purpose digital distortion.

## 5.9 Vignette and edge wear

A vignette can help focus attention, but it should not be applied
automatically to every frame. Edge wear belongs more naturally to a page
or film surface than to a clean technical overlay.

Parameters: - radius; - softness; - strength; - shape; - asymmetry; -
edge-specific damage; - corner wear; - seed.

## 5.10 Flicker

Flicker changes exposure or opacity over time. It can be used as a film
instability cue, but should be restrained.

Parameters: - rate; - amplitude; - random or periodic mode; -
smoothing; - seed; - affected channels or layers; - start/end; -
keyframe override.

The editor should provide deterministic random behaviour so a render can
be reproduced exactly.

## 5.11 Texture compositing and blend modes

At minimum, support: - Normal; - Multiply; - Screen; - Overlay; - Soft
Light; - Hard Light; - Darken; - Lighten; - Difference.

Typical uses: - Multiply for ink, pencil marks and dark printed
texture; - Screen for dust, bright scratches and light marks; - Overlay
or Soft Light for integrating paper or grain; - Normal for opaque source
layers and graphic assets; - Difference for deliberate experimental
treatment.

Blend modes should be available at layer and group level. Opacity and
blend mode should not be hidden inside an effect.

------------------------------------------------------------------------

# 6. Typography and text composition

## 6.1 Text is a graphic object

Text in the references has several distinct roles. Some text is a
vertical editorial annotation; some is a title; some is metadata; some
is part of a printed page; some is a timed subtitle.

These roles should have separate object types or clearly separated
modes.

## 6.2 Text roles

### Editorial annotation

- often vertical;
- may be red;
- positioned beside the primary frame;
- can be treated as a marginal note;
- may have a small adjacent ruler or tick sequence.

### Technical metadata

- small;
- white, grey or low-contrast;
- positioned around the subject or frame;
- may resemble a measurement label or record notation.

### Title card typography

- dominant;
- often Japanese;
- may be stamped, printed or distressed;
- can sit on paper or dark material.

### Page typography

- integrated with the illustration and paper;
- may use broad margins;
- may be vertical or horizontal;
- should move with the page.

### Subtitle

- time-based;
- must respect subtitle timing and safe areas;
- should be independently editable from page text.

## 6.3 Japanese typesetting requirements

The editor should support: - vertical writing; - horizontal writing; -
Japanese punctuation; - appropriate glyph orientation; - line-break
rules; - font fallback; - character spacing; - line spacing; - text-box
bounds; - alignment; - per-character positioning; - ruby/furigana
support as a future enhancement if needed; - correct Unicode handling.

A rotated horizontal text layer is not an acceptable replacement for
vertical Japanese layout.

## 6.4 Printed and distressed text

Text can be treated as: - clean editorial type; - ink on paper; -
stamped lettering; - photocopied lettering; - slightly worn print; -
rough or hand-rendered text artwork.

The editor should preserve editable text where possible and allow a
non-destructive appearance stack. For typography with unusual lettering,
the user must also be able to import a pre-rendered image or vector
asset.

## 6.5 Typography hierarchy

A composition should have a clear hierarchy: 1. primary title or
principal annotation; 2. main image or illustration; 3. secondary text
or subtitle; 4. technical metadata; 5. minor decorative marks.

Not every frame needs all five levels. Empty space is part of the
design.

------------------------------------------------------------------------

# 7. Composition grammar and layout rules

## 7.1 Composition before decoration

Begin with the page or frame structure, not the effects. Establish the
principal image region, margins, negative space and text placement
before adding grain, scratches or decorative symbols.

A useful construction order:

1. choose the composition mode;
2. establish canvas and safe margins;
3. create the principal frame or page;
4. place the source image or illustration;
5. establish text hierarchy;
6. add functional marks;
7. add decorative marks;
8. choose materials;
9. add motion;
10. review legibility and balance.

## 7.2 Asymmetry

The compositions can be balanced without being symmetrical. A vertical
annotation on the left may be balanced by a column of repeated marks on
the right. A large image may be offset by a broad region of negative
space. A waveform may sit low in the composition while the subject
remains centred.

The editor should provide alignment and snapping tools without forcing
all elements into a centred grid.

## 7.3 Negative space

Negative space is a deliberate object of composition. It allows small
marks and text to feel important. Do not fill it merely because the
editor offers more decorative elements.

Review every composition at thumbnail size. If all the details collapse
into visual noise, reduce the number of elements or strengthen the
hierarchy.

## 7.4 Scale relationships

The technical frames often establish a large outer structure around a
smaller subject. The subject may be full-height, medium-sized or quite
small inside a dashed selection region.

Support independent control over: - source scale; - source crop; -
source position; - frame scale; - tracking-guide scale; - annotation
scale; - graphic scale.

Do not link subject scale to frame scale unless explicitly requested.

## 7.5 Repeated visual anchors

Repeated symbols, ticks and hatching can establish continuity between
shots. Reuse is desirable, but exact repetition should not make every
composition mechanically identical.

Use reusable assemblies with controlled variation: - stable core
geometry; - optional alternate positions; - a small set of line-weight
variants; - controlled roughness; - optional visibility changes.

------------------------------------------------------------------------

# 8. Motion language and temporal behaviour

## 8.1 General principle

Movement is selective. The references do not suggest that every element
should constantly animate. A static composition can be held while grain
or a small signal element moves. A character can change scale inside a
fixed frame. A printed page can remain still while the source
illustration changes.

The editor should make static behaviour the default and animation an
intentional choice.

## 8.2 Motion categories

### Archival Hold

A largely static composition. The subject and graphic layout remain
fixed; only selected texture elements may move.

### Slow Documentary Zoom

A slow scale change on the subject or footage. The frame and annotations
may remain fixed.

### Framing Shift

The subject changes position or scale inside an unchanged technical
frame.

### Signal Pulse

A waveform or signal line changes in response to audio or manually
authored animation.

### Paper Reveal

A new page, illustration or text composition is revealed through a cut,
dissolve or mask.

### Print Instability

A subtle change in exposure, registration or position that suggests an
unstable reproduction process.

### Static Graphic / Moving Footage

The outer frame, annotations and symbols remain fixed while the video
content changes.

### Moving Graphic / Static Footage

The footage is held while a waveform, marker or frame element moves.

## 8.3 Motion presets are behaviours, not baked clips

A motion preset should attach to an object or group and expose its
parameters. It should not replace the object with a rendered animation.

Each behaviour should define: - target property; - start value; - end
value; - duration; - easing; - offset; - loop mode; - seed if random; -
local or global coordinate space; - whether it is audio-driven; -
whether it can be overridden by keyframes.

## 8.4 Suggested starting ranges

These are authoring suggestions, not measured values from the reference
video.

- Slow zoom: approximately 100% to 108% over a few seconds.
- Subtle flicker: low amplitude, irregular or gently periodic.
- Framing shift: small changes that preserve the subject's intended
    relationship to the frame.
- Signal pulse: amplitude and frequency chosen to support the audio
    rather than dominate it.
- Page transition: hard cut or restrained dissolve as the default;
    more complex reveals only when compositionally justified.

The exact values should remain user-controlled and should not be
hard-coded into the style system.

## 8.5 Easing

Support: - linear; - ease-in; - ease-out; - ease-in-out; - cubic
Bézier; - stepped; - hold; - custom curve.

A stepped or held animation may be more appropriate than smooth
interpolation for a deliberate frame-by-frame or signal-like event.

## 8.6 Temporal texture

Texture behaviour must be defined separately from object motion.

- Film grain may change each frame.
- Paper fibres usually remain fixed to the paper.
- Dust may drift or remain static.
- Scratches may persist or change intermittently.
- Ink and printed text should usually remain stable.
- Flicker changes exposure or opacity over time.
- Misregistration may be fixed or vary slightly.

This distinction is essential for convincing material simulation.

------------------------------------------------------------------------

# 9. Editing and transition grammar

## 9.1 Hard cut

The hard cut should remain the fundamental transition. It is direct,
editorial and compatible with the archival character.

## 9.2 Cross dissolve

Use for a soft transition between images or memories. Avoid making every
cut a dissolve.

## 9.3 Paper cut / page change

A page or illustration is replaced by another. This can be a direct cut,
a short dissolve or a mask reveal. The page's outer structure may remain
stable while its contents change.

## 9.4 Mask reveal

A subject or illustration is revealed through a rectangular, irregular
or page-shaped mask. The mask should be editable and independent of the
source image.

## 9.5 Frame collapse

The composition changes from a large image area to a smaller framed
region, or vice versa. This can be achieved through independent
animation of the footage crop and frame geometry.

## 9.6 Signal interruption

A short visual interruption may use a brief exposure change,
displacement or temporary signal graphic. Keep it restrained and avoid
defaulting to generic digital glitch aesthetics.

## 9.7 Exposure fade

A controlled fade to or from black or paper white. The target surface
should be selectable.

## 9.8 Transition consistency

Transitions should not automatically animate every layer. The user
should be able to specify: - transition applies to footage only; -
transition applies to page contents; - transition applies to the entire
composition; - outer frame persists; - annotations persist; - texture
persists or resets.

This is especially important when preserving a recurring frame across a
sequence.

------------------------------------------------------------------------

# 10. Production techniques: observed results and likely methods

The following table separates what can be seen from plausible production
methods. Exact software and plugin attribution cannot be established
from the still frames alone.

  -----------------------------------------------------------------------
  Visible result    What is           Plausible or      Confidence in
                    observable        recommended       method
                                      method
  ----------------- ----------------- ----------------- -----------------
  Rough rectangular Uneven white or   Hand-drawn        High
  borders           dark lines        artwork,
                                      distressed vector
                                      strokes or
                                      procedural edge
                                      variation

  Grainy dark       Fine visible      Film-grain        High
  surfaces          texture           overlay, scanned  
                                      material or
                                      generated noise

  Paper surfaces    Fibres, speckles  Scanned or        High
                    and uneven tone   photographed
                                      paper texture

  Halftone          Printed dot       Halftone screen   High
  illustrations     structure         or scanned
                                      printed source

  Character         Subject separated Alpha             High
  compositing       from background   compositing,
                    in some frames    masking or keyed  
                                      source

  Waveform graphics Oscillating or    Audio             Medium
                    pulse-like line   visualization,
                                      vector artwork or
                                      keyframed shape

  Technical symbols Repeated crosses, Custom vector     High
                    ticks and         assets or
                    brackets          procedural shape  
                                      objects

  Subject scale     Different subject Keyframed         Medium
  changes           sizes across      transform or
                    frames            different source  
                                      crops

  Photocopy         High-contrast     Tonal adjustment, High
  appearance        grainy            thresholding and  
                    reproduction      noise

  Print             Possible small    Layer/channel     Medium
  misregistration   offsets or rough  displacement or
                    edges             scanned source

  Japanese vertical Vertical          Native vertical   High
  text              editorial layout  typesetting or
                                      prepared artwork  

Pencil/ink        Visible line      Original drawing, High
  drawing           quality and       scan or
                    construction      photographed
                                      artwork
  -----------------------------------------------------------------------

## 10.1 What cannot be inferred reliably

Still frames cannot establish: - which application was used; - which
exact plugin or filter was used; - whether grain came from a scan, a
generated overlay or camera noise; - whether a waveform is
audio-reactive; - the original frame rate; - the exact source
resolution; - the original camera or capture chain; - the precise order
of every processing operation; - whether an animation was hand-keyframed
or generated.

The editor should therefore reproduce the visible behaviour and expose
the underlying controls, rather than attempt to imitate an unverified
software pipeline.

------------------------------------------------------------------------

# 11. Native editor architecture

## 11.1 Build a visual language subsystem, not an effects pack

The recommended subsystem name is **eli_lab Visual Language**.

It should provide reusable objects, materials, composition structures
and motion behaviours. It should not be a collection of flattened
templates.

Three connected workspaces are recommended:

### Composition Studio

Create and edit: - technical frames; - page layouts; - annotations; -
Japanese typography; - illustration slots; - calibration symbols; -
waveform graphics; - masks and crop regions.

### Material Studio

Create and edit: - paper surfaces; - film grain; - dust; - scratches; -
halftone; - photocopy treatment; - ink behaviour; - print
misregistration; - edge wear.

### Motion Studio

Create and edit: - keyframes; - object behaviours; - subject
transforms; - signal animation; - texture animation; - page
transitions; - audio-linked parameters.

The workspaces should operate on the same composition document and the
same underlying object model.

## 11.2 Core native object types

  Object                Responsibility
  --------------------- -------------------------------------------
  `ArchiveFrame`        Main technical border assembly
  `CalibrationMarks`    Ticks, crosses and registration marks
  `AnnotationText`      Vertical or horizontal editorial text
  `SignalVisualizer`    Waveform and signal graphics
  `PaperSurface`        Paper material and surface properties
  `PrintedPage`         Page composition container
  `IllustrationFrame`   Image placement, crop and bounds
  `FilmTexture`         Grain, dust and scratches
  `PrintTreatment`      Halftone, photocopy and ink processing
  `EditorialCard`       Title and metadata composition
  `FrameMask`           Dashed, rectangular or custom crop region
  `HatchingPattern`     Repeating diagonal strokes
  `PrintedBorder`       Ink-like page border
  `TextBlock`           Editable page or editorial typography
  `SubtitleBlock`       Time-based subtitle
  `RegistrationMark`    Reusable cross or registration symbol

## 11.3 Object behaviour

Every native object should support: - independent selection; -
transform; - visibility; - opacity; - locking; - grouping; -
duplication; - naming; - z-order; - masks where appropriate; -
animation; - preset saving; - copy/paste of properties; -
non-destructive editing.

Where a group contains objects with different coordinate systems, the
editor must preserve the relationship between parent and child
transforms.

## 11.4 Materials are not images

Paper, grain, dust and ink should be represented as material or
processing objects with editable parameters. An imported texture image
can be a source for a material, but it should not be the only possible
representation.

Examples:

**`PaperSurface`** - paper type; - base colour; - texture source; -
texture scale; - texture rotation; - fibres; - speckles; -
age/discoloration; - edge wear; - opacity; - coordinate space.

**`FilmTexture`** - grain amount; - grain size; - temporal variation; -
dust density; - scratch density; - flicker; - seed; - blend mode.

**`PrintTreatment`** - halftone frequency; - dot shape; - screen
angle; - photocopy contrast; - threshold; - ink spread; - density
variation; - registration offset.

This material model allows the same paper or film behaviour to be reused
across projects.

## 11.5 Coordinate spaces

The editor should make coordinate space explicit:

- **Object-local:** texture or marks move with the object.
- **Group-local:** material is shared across a group.
- **Composition-local:** texture stays fixed relative to the overall
    canvas.
- **Source-local:** treatment follows the source image before it is
    transformed.
- **Output/frame-local:** treatment is applied to the final output
    frame.

This is especially important for grain, paper fibres and dust. A paper
texture that slides independently of the page will look incorrect unless
that movement is intentional.

## 11.6 Determinism and seeds

Any procedural irregularity should support a stable seed. This
includes: - rough border generation; - grain; - dust placement; -
scratches; - ink variation; - paper speckles; - print misregistration.

The same project state should produce the same output. If temporal
randomness is enabled, the random sequence should still be reproducible
from the stored seed and frame/time.

------------------------------------------------------------------------

# 12. Preset library

Presets should be editable starting states. They must instantiate native
objects and materials rather than flattening a composition into one
image.

## 12.1 Preset 01 --- Archive / Technical

Suggested initial configuration: - near-black background; - subtle
surface grain; - large imperfect outer frame; - secondary inset frame; -
footage aperture; - optional dashed subject guide; - left vertical
annotation; - right-side calibration marks; - small waveform or signal
line; - bottom-right hatching strip.

All elements remain independent and can be removed or repositioned.

## 12.2 Preset 02 --- Archive / Paper

Suggested initial configuration: - warm paper surface; - page border; -
one illustration slot; - title or annotation region; - optional
caption; - subtle paper fibres; - restrained edge wear.

## 12.3 Preset 03 --- Photocopy

Suggested initial configuration: - cold grey-white paper; - monochrome
or restricted-tone source image; - high-contrast reproduction
treatment; - halftone or photocopy noise; - rough printed border; -
optional slight registration offset.

## 12.4 Preset 04 --- Instrumentation

Suggested initial configuration: - dark surface; - waveform; -
measurement line; - calibration ticks; - crosshair or registration
marks; - small metadata labels; - restrained grain.

## 12.5 Preset rules

- Presets must be fully editable.
- Presets must adapt to the composition dimensions.
- Presets must not distort source media.
- Japanese text should remain editable when possible.
- Any imported artwork should retain its original asset reference.
- The user should be able to save a modified preset as a new variant.
- A preset should declare required fonts or assets and report missing
    dependencies.
- Presets should preserve their internal hierarchy when resized.

------------------------------------------------------------------------

# 13. Aspect ratios and responsive composition

The reference set contains 4:3 frames, including examples at 960 × 720,
1280 × 960 and 1920 × 1440. This makes 4:3 an important reference
format, but it should not be treated as the only supported format.

The editor should support: - 4:3; - 16:9; - 9:16; - square; - custom
dimensions.

## 13.1 Adaptation rules

Composition adaptation should distinguish between: - elements that scale
with the canvas; - elements that maintain fixed pixel or relative
size; - elements anchored to an edge; - elements anchored to the
subject; - elements positioned relative to a page; - elements that
should be reflowed.

For example: - the outer frame can adapt to new canvas dimensions; -
left annotations can remain edge-anchored; - the subject can preserve
its aspect ratio and be reframed; - calibration marks can retain
consistent spacing; - page margins can adapt proportionally; -
typography can reflow or retain its original layout depending on the
chosen rule.

Do not simply scale the entire 4:3 composition to fill 16:9 or 9:16.
That can distort typography and make borders too thick or too thin.

## 13.2 Composition profiles

A profile should store: - target aspect ratio; - safe margins; - frame
insets; - annotation anchor; - subject fit mode; - typography scaling
behaviour; - pattern spacing behaviour; - crop policy.

------------------------------------------------------------------------

# 14. Recommended production workflow

This workflow is intended as a repeatable method for making videos in
the described style.

## 14.1 Technical Archive workflow

1. Create the composition and choose the output ratio.
2. Add the dark base surface.
3. Establish the outer and inner frame geometry.
4. Add the source footage or character image.
5. Set the crop and subject scale independently of the frame.
6. Add a dashed guide or corner brackets if needed.
7. Place the vertical Japanese annotation.
8. Add only the necessary calibration marks.
9. Add a waveform or signal graphic if it serves the composition.
10. Add the hatching strip or other recurring anchor.
11. Build the texture stack: surface, grain, dust and optional
    scratches.
12. Set motion: static hold, subject zoom, framing shift or signal
    pulse.
13. Check legibility at full size and thumbnail size.
14. Render a short test and inspect texture stability over time.

## 14.2 Printed Memory workflow

1. Create a page composition.
2. Choose warm archival or cold photocopy paper.
3. Set page margins and border.
4. Place the illustration or image.
5. Choose the source treatment: pencil, ink, halftone or photocopy.
6. Add title, page text or caption.
7. Add restrained colour accents if required.
8. Integrate paper texture and print imperfections.
9. Decide whether the page is static or animated.
10. Add a cut, dissolve or page reveal only if the sequence requires it.
11. Check that text and illustration remain readable.
12. Render a test to ensure texture does not shimmer or crawl
    unintentionally.

## 14.3 Hybrid workflow

A hybrid composition can use a printed illustration inside a technical
frame, or a technical annotation over a paper page.

Rules: - choose a dominant system; - borrow elements from the secondary
system selectively; - preserve material logic; - avoid using every
graphic motif at once; - keep a clear hierarchy.

A paper page can contain calibration marks, but they should look
intentionally printed or annotated. A technical frame can contain an
illustration, but its borders should still behave like a technical
graphic rather than a page border.

------------------------------------------------------------------------

# 15. Quality-control checklist

Use this checklist during composition review.

## 15.1 Identity

- [ ] Does the composition have a clear dominant mode: Technical
    Archive, Printed Memory or deliberate hybrid?
- [ ] Is the contrast between controlled structure and imperfect
    material present?
- [ ] Does the image feel composed rather than decorated?
- [ ] Are the recurring graphic elements used with purpose?

## 15.2 Hierarchy

- [ ] Is the main subject or illustration identifiable?
- [ ] Is the title or annotation hierarchy clear?
- [ ] Are secondary labels subordinate?
- [ ] Is negative space preserved?
- [ ] Are repeated marks balanced rather than excessive?

## 15.3 Material

- [ ] Does grain have the intended spatial and temporal behaviour?
- [ ] Are paper fibres fixed to the correct coordinate space?
- [ ] Are dust and scratches distinct from grain?
- [ ] Is photocopy treatment non-destructive?
- [ ] Is halftone applied to the intended layers?
- [ ] Is ink spread restrained enough to preserve legibility?

## 15.4 Typography

- [ ] Is Japanese vertical writing genuinely vertical?
- [ ] Are punctuation and line breaks acceptable?
- [ ] Is the text role clear: annotation, title, metadata, page text
    or subtitle?
- [ ] Is the type readable at the final output size?
- [ ] Does the text remain editable where expected?

## 15.5 Motion

- [ ] Is every animated element intentionally animated?
- [ ] Does the frame remain stable when required?
- [ ] Does the subject move independently when required?
- [ ] Is temporal grain stable and reproducible?
- [ ] Are transitions applied to the correct layers?
- [ ] Does the animation support the music and composition rather than
    distract from them?

## 15.6 Technical output

- [ ] Are source assets preserved?
- [ ] Are masks and alpha edges clean?
- [ ] Are textures free of unintended shimmer?
- [ ] Are procedural effects deterministic?
- [ ] Are missing fonts or assets reported?
- [ ] Does the composition adapt correctly to the selected aspect
    ratio?

------------------------------------------------------------------------

# 16. Implementation priorities

The following order prioritizes the foundations that unlock the largest
number of later capabilities.

  -----------------------------------------------------------------------
  Priority                Module                  Why it matters
  ----------------------- ----------------------- -----------------------
  P0                      Native editable object  Required for all
                          and group model         reusable compositions

  P0                      Composition coordinate  Prevents texture and
                          spaces                  layout behaviour from
                                                  becoming inconsistent

  P0                      Layered compositing and Required for both
                          masks                   visual systems

  P0                      Texture/material        Central to the identity
                          pipeline

  P1                      ArchiveFrame and        Establishes the two
                          PrintedPage             primary composition
                                                  structures

  P1                      Japanese vertical       Essential to the
                          typography              editorial language

  P1                      Paper and film texture  Reusable physical-media
                          objects                 behaviour

  P1                      Non-destructive image   Enables print and
                          treatments              photocopy looks

  P2                      Calibration and         Makes technical
                          hatching objects        compositions efficient

  P2                      Waveform and signal     Supports
                          objects                 instrumentation
                                                  language

  P2                      Keyframed object        Enables restrained
                          behaviours              motion

  P3                      Audio-reactive controls Useful extension, not a
                                                  prerequisite

  P3                      Advanced procedural     Adds variation after
                          border generation       the core model works

P3                      Expanded transition     Should follow
                          library                 composition and motion
                                                  foundations
  -----------------------------------------------------------------------

## 16.1 Avoid premature implementation

Do not begin by building dozens of one-click effects. First establish: -
object identity; - parent/child relationships; - coordinate spaces; -
editable masks; - deterministic procedural rendering; - layer
compositing; - material ownership; - text layout.

Without these foundations, every new visual feature risks becoming an
isolated filter or a flattened graphic.

------------------------------------------------------------------------

# 17. Known limitations and open questions

This chapter is a visual reverse-engineering specification, not a
forensic analysis of original project files.

The supplied stills do not establish: - exact original applications; -
exact plugins; - exact fonts; - exact source footage settings; - exact
animation curves; - exact frame rate; - exact colour-management
settings; - exact source texture provenance; - exact waveform-generation
method.

The palette values are approximations. Suggested zoom ranges and
animation behaviours are production starting points, not measurements.
Some apparent effects may be baked into the source image rather than
generated in post-production.

Later chapters can improve the specification by examining: - the actual
video file frame by frame; - motion across adjacent frames; - source
assets and project files, if available; - exact Japanese text and font
choices; - audio and waveform correlation; - transitions and timing; -
render resolution, frame rate and codec.

Where source evidence is unavailable, the editor should provide flexible
controls rather than pretending the original process is known.

------------------------------------------------------------------------

# 18. Glossary

**ArchiveFrame** --- A technical composition frame with borders, insets
and optional roughness.

**Calibration mark** --- A cross, tick or registration-like symbol used
as a visual measurement cue.

**Composition-local texture** --- A texture fixed relative to the
overall canvas rather than an individual object.

**Deterministic seed** --- A stored random seed that makes procedural
output reproducible.

**Film grain** --- Fine distributed image noise, potentially changing
over time.

**Halftone** --- A printed dot-screen representation of tonal
information.

**Ink spread** --- Simulated expansion or softening of printed ink into
a surface.

**Misregistration** --- Small alignment differences between separate
print layers or colour channels.

**Negative space** --- Intentionally unused visual area that contributes
to hierarchy and balance.

**Paper surface** --- A material object representing the colour, texture
and physical properties of a page.

**Printed Memory** --- The paper- and illustration-led visual system
defined in this guide.

**PrintedPage** --- A composition container with paper, borders, image
slots and text.

**Technical Archive** --- The dark, instrumented visual system defined
in this guide.

**Temporal texture** --- Texture whose appearance changes over time.

**Tracking guide** --- A dashed or bracketed region used to frame or
indicate a subject.

------------------------------------------------------------------------

# 19. Chapter 01 summary

eli_lab's visual language is not a preset. It is a compositional system
built from two related modes:

- **Technical Archive:** dark, framed, instrumented, annotated and
    granular.
- **Printed Memory:** paper-based, illustration-led, editorial and
    imperfectly reproduced.

They share a controlled graphic vocabulary: rectangles, borders, ticks,
crosses, hatching, Japanese text, negative space and restrained colour.
They also share a material philosophy: physical imperfections should
remain visible, but must be controlled and composable.

For the video editor, the central architectural requirement is to
represent the language as **editable native objects, materials,
composition containers and motion behaviours**. The system should never
depend on flattened templates as its primary representation.

The next chapter should define the implementation model in greater
depth: object schemas, property contracts, coordinate spaces,
compositing order, procedural texture algorithms, animation data, preset
serialization, rendering performance and a concrete editor UI workflow.
