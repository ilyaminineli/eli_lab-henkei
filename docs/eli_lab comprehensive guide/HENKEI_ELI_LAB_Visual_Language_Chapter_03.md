# eli_lab Visual Language

## Production Bible --- Chapter 03: Material Engine --- Grain, Paper, Ink, Halftone and Reproduction Effects

**Document status:** Technical production specification\
**Version:** 1.0 --- 26 December 2026\
**Depends on:** Chapter 01 --- Visual Grammar, Materials, Composition
and Motion; Chapter 02 --- Native Object Architecture\
**Intended use:** Material-engine design and implementation guide for
the eli_lab video editor\
**Primary objective:** Define a controllable, deterministic and
non-destructive system for generating the physical-media surface
qualities used by the eli_lab visual language.

------------------------------------------------------------------------

# 0. Purpose and scope

Chapter 01 established that the visual language depends on a tension
between controlled composition and imperfect physical material. Chapter
02 defined the native object architecture needed to preserve editable
frames, pages, source media, effects and materials.

This chapter defines the material engine: the subsystem that makes a
clean digital image behave like a printed, copied, photographed, scanned
or otherwise physically mediated image.

The material engine must not be a single global "vintage" or "film"
filter. It must model distinct phenomena and allow the user to combine
them intentionally.

The first material family includes:

- film grain;
- paper fibres and surface grain;
- dust;
- scratches;
- halftone;
- photocopy reproduction;
- ink spread and density variation;
- print misregistration;
- edge wear;
- vignette;
- exposure flicker;
- material-aware compositing.

The implementation should remain non-destructive. Source footage,
illustrations, text and vector graphics must remain editable. The
material engine creates a rendering stack or material graph; it does not
replace source assets with flattened effects unless the user explicitly
chooses to bake an output.

## 0.1 Evidence and interpretation

This specification is based on the supplied visual references. The
references show grainy dark surfaces, visible paper texture, monochrome
or restricted-colour illustrations, photocopy-like reproduction,
imperfect borders and sparse colour accents.

The frames do not reveal the exact source of those textures. Grain may
be generated, scanned or already embedded in footage; paper may be
scanned or photographed; a photocopy look may be part of the source art.
Consequently:

- **Observed characteristics** describe what is visible.
- **Recommended algorithms** describe reproducible ways to create
    comparable behaviour.
- **Suggested parameter ranges** are starting points for editor
    controls, not measurements of the original video.
- **Reference matching** should be based on comparison with actual
    supplied frames, not on assumptions about the original software.

## 0.2 Material-engine principles

1. Every material phenomenon must be independently controllable.
2. Spatial and temporal behaviours must be separate.
3. Coordinate space must be explicit.
4. Procedural output must be deterministic from stored parameters and
    seeds.
5. Materials must be composable and non-destructive.
6. Effects must expose processing order.
7. Preview quality may be reduced, but the evaluation semantics must
    match export.
8. Texture must support both subtle integration and deliberate
    visibility.
9. Material controls must preserve source-image legibility.
10. The system should support both generated textures and imported
    scans.

## 0.3 What this chapter does not prescribe

This chapter does not require a specific GPU API, canvas renderer, WebGL
version, WebGPU implementation, image library or programming language.
Algorithms are described in backend-neutral terms. The actual editor may
choose an implementation suited to its local browser-native
architecture, but it should preserve the properties and behaviours
defined here.

------------------------------------------------------------------------

# 1. Material-engine architecture

## 1.1 Separation of material and effect

A **material** describes a surface or reproduction behaviour. An
**effect** is a processing operation applied to source media or a
rendered object.

Examples:

- `PaperSurface` describes paper colour, fibres, speckles, unevenness
    and edge character.
- `FilmGrain` creates fine temporal or static image noise.
- `HalftoneEffect` transforms tonal information into a dot screen.
- `PhotocopyEffect` transforms an image into a high-contrast
    reproduction.
- `InkSpreadEffect` expands or softens dark printed marks.
- `MisregistrationEffect` displaces separate print channels or layers.

A material may contain multiple processing modules, but the editor
should retain the distinction between the reusable material definition
and an effect instance applied to an object.

## 1.2 Recommended subsystem boundaries

``` text
Material Library
      |
      v
Material Instance / Effect Stack
      |
      +----------------------+
      |                      |
      v                      v
Texture Sources        Procedural Sources
(scans, images)        (noise, particles,
                       patterns, geometry)
      |                      |
      +----------+-----------+
                 |
                 v
       Coordinate Mapping
                 |
                 v
       Material Evaluation
      (spatial + temporal)
                 |
                 v
       Effect Processing Graph
                 |
                 v
       Mask / Blend / Opacity
                 |
                 v
        Object or Group Render
                 |
                 v
         Final Composition
```

This is a logical architecture. A performance-oriented implementation
may fuse operations into fewer render passes, provided the visual result
and parameter semantics remain equivalent.

## 1.3 Material registry

Each material or effect type should declare:

- stable type ID;
- version;
- display name;
- category;
- default parameters;
- parameter schema;
- required inputs;
- supported coordinate spaces;
- temporal behaviour;
- seed behaviour;
- render cost class;
- preview quality options;
- validation rules;
- renderer implementation;
- cache dependencies.

The material inspector should be generated from this metadata where
practical.

## 1.4 Material instance versus material definition

A material definition is reusable. A material instance is assigned to an
object or group and may contain overrides.

Example:

``` text
Material Definition: Cold Photocopy
    - contrast default
    - noise profile
    - edge softness
    - paper interaction

Material Instance: Page 04 photocopy
    - references Cold Photocopy
    - contrast override
    - local seed
    - source-specific threshold
```

Editing the definition should update linked instances unless an instance
overrides a property. The UI must show which parameters are inherited
and which are overridden.

A user must be able to: - create a material from current settings; -
duplicate a material definition; - assign a material; - override local
parameters; - reset local overrides; - make a local/unique copy; - save
a modified instance as a new material.

------------------------------------------------------------------------

# 2. Shared rendering concepts

## 2.1 Input signal

A material module usually receives one or more of:

- source colour image;
- alpha or coverage mask;
- luminance;
- source coordinates;
- composition coordinates;
- object coordinates;
- current time/frame;
- audio-analysis values, if explicitly connected;
- material parameters;
- deterministic random seed.

The module should declare what it consumes. A paper material does not
need an audio input. A waveform material does.

## 2.2 Linear and display-referred processing

Image processing can differ depending on whether values are treated as
linear-light or display-referred values.

The editor should define a consistent colour-management policy: - decode
source colour profiles where available; - perform physically meaningful
compositing in a known working space where supported; - document whether
each effect operates in linear or display-referred values; - convert to
the output colour space at the defined stage.

For a stylized photocopy treatment, a display-referred tonal response
may be desirable. For alpha compositing and light-based operations,
linear-light processing may be more appropriate.

Do not silently mix colour-space assumptions between effects.

## 2.3 Luminance

Many print and reproduction effects operate on image luminance. Use a
documented luminance calculation appropriate to the working colour
space. Do not assume that a simple average of RGB channels is
perceptually or technically equivalent to luminance.

The implementation should make the luminance method consistent across
threshold, halftone and photocopy modules.

## 2.4 Alpha and coverage

Texture and print effects should define how they interact with
transparency.

Possible modes: - **preserve alpha:** process RGB while retaining source
alpha; - **affect alpha:** modify both colour and coverage; -
**composite on paper:** blend source over a paper surface, then process
the combined image; - **matte-driven:** use an explicit matte to
restrict the effect.

A texture should not unexpectedly turn transparent pixels opaque. The
inspector should clearly show when an effect changes alpha.

## 2.5 Effect order

A processing stack is ordered. Reordering effects changes the result.

Examples: - contrast → threshold → grain differs from grain → contrast →
threshold; - halftone → paper compositing differs from paper compositing
→ halftone; - ink spread before a border mask differs from ink spread
after it; - dust composited at the end differs from dust embedded into a
photocopied source.

The effect panel must show the order and support: - enable/disable; -
reorder; - duplicate; - reset; - bypass all; - compare before/after; -
save stack as preset.

## 2.6 Common effect contract

Every effect should expose:

  Field               Purpose
  ------------------- -----------------------------------------
  `id`                Stable effect-instance identity
  `type`              Registered effect type
  `version`           Effect schema version
  `enabled`           Evaluation switch
  `parameters`        Effect-specific values
  `coordinateSpace`   Spatial reference
  `seed`              Deterministic randomness where required
  `quality`           Preview/final quality profile
  `maskRef`           Optional effect mask
  `blendMode`         Optional compositing mode
  `opacity`           Effect contribution
  `editor`            Inspector metadata

Effects should be serializable independently from their UI widgets.

------------------------------------------------------------------------

# 3. Determinism, random fields and temporal sampling

## 3.1 Why determinism matters

Procedural texture must not change merely because the editor repaints
the canvas. If random values are regenerated on every preview update,
grain crawls unpredictably, dust jumps, borders mutate and renders
cannot be reproduced.

The same project state and render time should generate the same output.

## 3.2 Seed hierarchy

Use a deterministic seed hierarchy:

``` text
Project Seed
  └── Object Seed
       └── Material Instance Seed
            └── Effect Seed
                 └── Frame / Time Sample
```

A module can derive a stable sub-seed from its parent seed and its own
stable ID. This prevents unrelated objects from changing their texture
merely because another object is added.

Do not derive the seed from display names, array order or current
wall-clock time.

## 3.3 Static random field

A static random field returns the same value for the same spatial
coordinate and seed.

Use for: - paper fibres; - paper speckles; - static dust on a scanned
page; - fixed scratches; - stable edge wear; - fixed roughness masks.

The field should be sampled in the declared coordinate space.

## 3.4 Temporal random field

A temporal field varies with time in a reproducible manner.

Use for: - animated film grain; - moving dust; - intermittent
scratches; - exposure flicker; - unstable signal noise.

Avoid naïvely using an independent random pattern for every rendered
frame. It can create harsh visual noise and temporal aliasing. Instead,
offer temporal modes and interpolation.

## 3.5 Temporal modes

Recommended modes:

1. **Static:** same pattern for all frames.
2. **Frame-stepped:** a new deterministic pattern at each frame.
3. **Interpolated:** values change smoothly between temporal samples.
4. **Drifting:** spatial texture moves through the image.
5. **Intermittent:** particles or defects appear and disappear
    according to deterministic lifetimes.
6. **Looping:** temporal sequence repeats over a specified duration.

Every effect should state which modes it supports.

## 3.6 Randomness must be art-directable

A seed is not enough. Users need to control the character of
randomness: - density; - scale; - distribution; - clustering; -
direction; - temporal rate; - smoothness; - repeat/loop behaviour.

The seed should control variation, not replace these meaningful
parameters.

------------------------------------------------------------------------

# 4. Film grain

## 4.1 Visual role

The supplied technical compositions show a visibly granular dark surface
and grain over image material. Grain contributes to the sense of
recorded or reproduced media. It should integrate the footage and
graphic elements without automatically obscuring detail.

Grain is a distributed texture. It is not the same as dust, paper fibres
or scratches.

## 4.2 Recommended model

A practical grain module can combine one or more spatial noise fields
sampled at different scales.

Conceptually:

``` text
Grain =
    fineNoise × fineAmount
  + mediumNoise × mediumAmount
  + optionalCoarseVariation × coarseAmount
```

The combined field is centred around neutral so that it can modulate
luminance or colour without introducing an uncontrolled brightness
shift.

The module should support monochrome grain and optional chroma grain as
separate controls.

## 4.3 Parameters

  -----------------------------------------------------------------------
  Parameter                           Meaning
  ----------------------------------- -----------------------------------
  `amount`                            Overall grain strength

  `size`                              Grain scale

  `fineAmount`                        Fine component contribution

  `mediumAmount`                      Medium component contribution

  `coarseAmount`                      Broad variation contribution

  `monochrome`                        Use shared luminance noise rather
                                      than independent channel noise

  `chromaAmount`                      Colour-channel grain contribution

  `distribution`                      Gaussian-like, uniform-like or
                                      selected procedural profile

  `temporalMode`                      Static, stepped, interpolated or
                                      looping

  `temporalRate`                      Rate of pattern change

  `seed`                              Stable random seed

  `blendMode`                         How grain affects the image

`opacity`                           Overall contribution
  -----------------------------------------------------------------------

## 4.4 Application modes

**Luminance modulation** - modifies brightness while preserving hue more
strongly; - useful for restrained monochrome film-like grain.

**RGB modulation** - adds independent channel variation; - useful for
rougher analogue or colour-reproduction looks; - should be restrained to
avoid accidental digital colour speckle.

**Overlay texture** - composites an actual grain texture over the
image; - useful when a scanned grain source is supplied.

## 4.5 Grain scale and output resolution

Grain size must be interpreted relative to the render resolution or
declared coordinate space.

If an effect is applied to a 960 × 720 composition and later rendered at
1920 × 1440, the user should be able to choose whether grain: - scales
proportionally with the composition; - maintains the same output-pixel
size; - is sampled from a source texture at a fixed scale.

Do not allow an accidental change in grain character when switching
output dimensions.

## 4.6 Temporal behaviour

Suggested modes: - static grain for still artwork and printed pages; -
frame-stepped grain for visibly moving film-like noise; - interpolated
grain for softer temporal evolution; - looping grain for seamless
repeated material.

The editor should expose a preview of temporal behaviour. A still
preview cannot communicate whether the grain is static or animated.

## 4.7 Recommended starting ranges

These ranges are generic authoring starting points, not measured from
the reference frames. Use normalized controls in the UI, with optional
numeric precision in advanced settings.

- Fine grain amount: low to medium.
- Medium grain: lower than fine grain.
- Coarse variation: very low by default.
- Chroma grain: off or restrained by default.
- Temporal rate: selectable rather than fixed.
- Opacity: controlled independently of amount.

The preset should provide a recognizable starting result but should not
impose a fixed grain scale across every output size.

## 4.8 Failure modes

- Grain too strong: subject details disappear.
- Grain too small: output looks like digital pixel noise.
- Grain too large: image looks dirty or posterized.
- Grain too colourful: effect resembles digital compression artifacts
    rather than restrained film texture.
- Grain regenerated every repaint: preview crawls and becomes
    unusable.
- Grain applied after subtitles unintentionally: text loses
    readability.
- Grain scale changes unpredictably with output resolution.

## 4.9 Editor controls

Basic: - amount; - size; - monochrome; - animation on/off.

Advanced: - fine/medium/coarse mix; - chroma amount; - distribution; -
temporal mode; - temporal rate; - seed; - coordinate space; - blend
mode; - source texture.

------------------------------------------------------------------------

# 5. Paper surface and paper fibres

## 5.1 Visual role

The Printed Memory references use warm cream paper and cooler grey-white
paper. Their surfaces show speckles, subtle grain and uneven tone. These
surfaces give the impression of a page or printed object rather than a
clean digital canvas.

Paper texture should remain distinct from film grain. A paper surface
usually belongs to a page and is spatially fixed relative to that page.

## 5.2 Paper material components

A paper material may contain:

1. base paper colour;
2. low-frequency tonal variation;
3. medium-scale fibre or mottling field;
4. fine fibre detail;
5. discrete speckles;
6. optional crease or stain textures;
7. optional edge darkening or wear;
8. optional scan/photograph artefacts.

Each component should be independently enabled and controlled.

## 5.3 Base colour

The base colour should be a first-class property, not a tint hidden
inside an image texture.

This allows: - changing cream to grey-white; - adapting the page to a
different colour palette; - retaining the same fibre structure; -
creating a clean paper version and a distressed version from the same
material definition.

## 5.4 Low-frequency tonal variation

Paper rarely has perfectly uniform colour. A low-frequency field can
create subtle areas of warmth, coolness or exposure variation.

Suggested controls: - amount; - scale; - softness; - colour variation; -
seed; - coordinate space.

The variation should be gentle. Large cloudy patches may make the paper
look stained or dirty when that is not intended.

## 5.5 Fibre structure

Fibres can be represented by: - imported scanned paper texture; -
generated directional noise; - line-like procedural marks; - a
combination of these.

Parameters: - fibre density; - fibre length; - orientation; - width; -
contrast; - opacity; - clustering; - scale; - seed.

Fibre direction should be controllable. A paper texture with directional
fibres can feel materially different from a uniformly speckled surface.

## 5.6 Speckles

Speckles are discrete particles or marks.

Parameters: - density; - size distribution; - tonal range; - opacity; -
clustering; - shape; - seed.

Speckles should be distinct from grain. The user should be able to hide
speckles while retaining paper fibres and surface variation.

## 5.7 Paper coordinate space

Default behaviour should be page-local when the material is assigned to
a `PrintedPage`.

If the page moves, its fibres move with it. If the page scales, the
material scales according to the chosen policy.

Possible scale policies: - proportional with page; - fixed physical
scale; - fixed output-pixel scale.

The coordinate policy must be visible in advanced material settings.

## 5.8 Edge treatment

Edge wear can include: - mild darkening; - fibre disturbance; - small
irregularities; - softened or rough edge masks; - isolated stains or
damage.

Do not confuse a decorative page border with the actual edge of the
paper. `PrintedBorder` describes ink printed on a page; paper edge
treatment describes the surface boundary.

## 5.9 Scanned paper sources

The editor should allow imported texture images. A scanned source should
be treated as a material input with controls for: - tile/repeat; -
stretch/fit; - crop; - scale; - rotation; - contrast; - colour; -
opacity; - seamless tiling if supported.

The source scan must remain available and editable. A procedural paper
material and a scanned paper texture should be combinable.

------------------------------------------------------------------------

# 6. Dust and particulate defects

## 6.1 Visual role

Dust creates discrete specks and small marks on a recorded or scanned
surface. It is visually different from distributed grain and from paper
fibres.

The references include particulate texture over dark imagery. Some of it
may be source texture rather than a separate dust layer; the editor
should nonetheless provide a controllable dust module.

## 6.2 Particle representation

A dust particle may be represented by: - position; - size; - opacity; -
shape; - blur; - rotation; - lifetime; - motion vector; - optional tonal
value.

The system may generate particles procedurally or use an imported dust
plate.

## 6.3 Distribution modes

- uniform;
- clustered;
- edge-biased;
- directional;
- mask-constrained;
- hand-placed.

The default should not distribute every particle evenly. Controlled
irregularity tends to look more natural than a uniform dot grid.

## 6.4 Temporal modes

**Static dust** - fixed positions; - useful for a scanned surface or
stable overlay.

**Drifting dust** - particles move slowly; - useful for a film-like or
atmospheric overlay.

**Intermittent dust** - particles appear and disappear; - useful for
occasional surface defects.

**Dust plate** - imported video or image texture; - useful when the user
has a real scanned or filmed dust source.

## 6.5 Parameters

- particle density;
- minimum/maximum size;
- size distribution;
- opacity range;
- shape profile;
- blur;
- clustering;
- movement speed;
- direction;
- lifetime;
- temporal mode;
- seed;
- clipping mask;
- blend mode.

## 6.6 Performance

Do not create thousands of individual editor objects for procedural
dust. A dust field should be one material/effect object with an internal
particle representation.

Individual particles may be exposed for hand editing only when a user
explicitly chooses to expand or convert the field.

------------------------------------------------------------------------

# 7. Scratches and surface damage

## 7.1 Visual role

Scratches are elongated marks. They should be controlled separately from
dust and grain.

They may be: - thin or broad; - short or long; - vertical, horizontal or
angled; - static or intermittent; - bright or dark; - sharp or blurred.

## 7.2 Procedural scratch model

Represent each scratch with: - start point; - end point or path; -
width; - opacity; - curvature; - direction; - edge softness; - optional
branching; - temporal visibility.

A scratch field is generated from a deterministic seed and bounded
density.

## 7.3 Parameters

- scratch count/density;
- length range;
- width range;
- orientation distribution;
- curvature;
- brightness/darkness;
- opacity;
- blur;
- branching;
- temporal persistence;
- seed;
- coordinate space.

## 7.4 Imported scratch plates

Allow a user to import real scratch textures or footage. The imported
plate should be composited as a source, with controls for contrast,
opacity, blend mode, speed and crop.

## 7.5 Avoiding generic damage

The references are not evidence that every frame must be covered with
scratches. Scratches should be optional and usually subordinate to the
subject and graphic composition.

An archival frame may use grain and dust with no scratches. A printed
page may use paper fibres and speckles without film damage.

------------------------------------------------------------------------

# 8. Halftone engine

## 8.1 Visual role

Halftone converts continuous tonal information into a printed dot
pattern. It is particularly appropriate for manga-like, photocopied or
illustrated material.

It must not be implemented as ordinary pixelation. Halftone has a screen
frequency, screen angle, dot geometry and tonal mapping.

## 8.2 Input modes

- luminance;
- individual colour channels;
- selected channel;
- alpha/coverage;
- masked region.

The common default for monochrome illustration is luminance-based
halftone.

## 8.3 Basic dot-screen model

Conceptually, the source luminance is sampled against a periodic screen
pattern. The screen determines the position and shape of dots; the
source tone determines their size, coverage or density.

A conceptual process:

1. map source pixel coordinates into screen coordinates;
2. evaluate the screen pattern at that position;
3. read source luminance;
4. map luminance to dot coverage or radius;
5. render the dot shape;
6. composite with the selected ink and paper colours.

The exact algorithm may use a threshold screen, ordered pattern,
clustered dot screen or a more advanced process. The editor should
expose the visible controls rather than exposing implementation details
that users do not need.

## 8.4 Dot shape

Support at minimum: - round; - square; - diamond; - line; - custom
texture/mask if feasible.

Round dots are a sensible default, but not the only valid printed
appearance.

## 8.5 Screen angle

Screen angle affects the direction of the dot pattern. It must be stored
in degrees and interpreted consistently.

For a monochrome image, one screen angle may be sufficient. For
multi-channel reproduction, channel-specific angles may be supported
later.

## 8.6 Frequency and dot size

The UI may expose either: - screen frequency; - dot spacing; - dot size.

Internally these are related, but the inspector should avoid
contradictory simultaneous controls unless their relationship is clearly
defined.

The user should be able to choose whether dot size changes with output
resolution or remains fixed in output pixels.

## 8.7 Tonal response

Support: - linear mapping; - contrast-shaped mapping; - thresholded
mapping; - custom tonal curve.

The tonal curve controls how source brightness maps to dot area or
coverage.

A useful editor may provide a small curve editor and a few named
response presets.

## 8.8 Ink and paper colours

A monochrome halftone should support: - paper/background colour; - ink
colour; - optional transparency; - optional blend mode.

This allows black ink on cream paper, dark grey on white, or a
restrained coloured ink.

## 8.9 Registration and antialiasing

Dots should be stable and correctly sampled at different scales. The
implementation should avoid shimmering when a source or composition
moves subpixel amounts.

Use suitable antialiasing or supersampling. The preview can use lower
quality, but the final render should have controlled dot edges.

## 8.10 Masking and scope

Halftone should be applicable to: - entire source image; - selected
illustration; - selected layer group; - masked region; - entire
composite.

The default should be source- or object-level, not automatically the
entire composition.

## 8.11 Failure modes

- frequency too low: dots dominate the image;
- frequency too high: pattern disappears or aliases;
- incorrect tonal curve: shadows or highlights collapse;
- screen angle inconsistent across render sizes;
- halftone applied after text: type becomes unnecessarily degraded;
- moving screen pattern: visible crawling or moiré;
- no stable sampling: dots shimmer during motion.

------------------------------------------------------------------------

# 9. Photocopy and reproduction engine

## 9.1 Visual role

The supplied printed references include high-contrast, grainy,
monochrome or restricted-tone reproduction. The result resembles a
photocopy or reproduced printed page rather than a clean original
drawing.

Photocopy appearance is a pipeline, not one threshold slider.

## 9.2 Pipeline stages

Recommended sequence:

1. source colour management;
2. optional desaturation or channel mix;
3. exposure/brightness;
4. contrast;
5. black and white point;
6. gamma or tonal curve;
7. optional threshold/posterization;
8. reproduction noise;
9. optional blur/resampling;
10. optional edge degradation;
11. ink density treatment;
12. composite onto paper;
13. optional secondary scan artefacts.

Every stage should be individually toggleable or at least represented as
an ordered set of parameters.

## 9.3 Tonal controls

- brightness/exposure;
- contrast;
- black point;
- white point;
- gamma;
- threshold;
- threshold softness;
- tonal steps;
- channel mix;
- desaturation.

A high-contrast photocopy need not be pure binary black and white. The
editor should allow intermediate grey values and a soft threshold
response.

## 9.4 Reproduction noise

Noise may imitate toner irregularity or scanner reproduction.

Parameters: - amount; - scale; - distribution; - dark/light bias; -
clustering; - temporal or static mode; - seed.

For a printed page, reproduction noise should generally be static
relative to the page. For a moving scan or film-like process, temporal
noise may be selected.

## 9.5 Blur and resampling

A photocopy or scanned reproduction may have softened fine details or
uneven resampling. Support a small blur radius or source-resolution
reduction as optional stages.

This must be restrained. Too much blur destroys pencil and ink detail.

## 9.6 Edge degradation

Edge treatment may: - break fine lines; - soften boundaries; - introduce
local density variation; - create small gaps or roughness.

It should not simply apply a global erode/dilate operation to the entire
illustration unless the user explicitly chooses that behaviour.

## 9.7 Exposure unevenness

A scan or reproduction may have a slight brightness gradient or uneven
exposure. Support: - gradient direction; - intensity; - scale; -
irregular modulation; - seed.

This should remain subtle unless the user is intentionally creating a
damaged copy.

## 9.8 Paper compositing

A photocopied image can be: - processed against an existing paper
layer; - processed as a transparent ink layer and placed over paper; -
flattened internally as a material result but remain editable as a
stack.

The second option is preferable for flexible compositions because paper
and ink can be changed independently.

## 9.9 Photocopy presets

Provide starting presets such as: - soft monochrome copy; -
high-contrast copy; - rough copy; - pale copy; - multi-generation copy.

These are starting parameter configurations, not fixed outputs.

A "multi-generation copy" preset can simulate repeated reproduction by
applying controlled resampling, contrast and noise stages more than
once. It should expose the number and strength of generations.

------------------------------------------------------------------------

# 10. Ink spread, edge softness and density

## 10.1 Visual role

Ink spread simulates printed marks interacting with a porous surface. It
can make lines appear slightly fuller, softer or uneven.

It is especially useful for integrating text, borders and illustrations
with paper.

## 10.2 Processing model

A simplified ink-spread process may: 1. derive an ink coverage mask; 2.
expand or soften that mask; 3. apply local density variation; 4.
composite the ink colour onto the paper; 5. preserve or modify edges
according to the selected mode.

The operation should work from coverage or alpha where possible rather
than indiscriminately blurring the final RGB image.

## 10.3 Parameters

- spread radius;
- spread strength;
- edge softness;
- density;
- density variation;
- local irregularity;
- ink colour;
- opacity;
- seed;
- paper interaction mode.

## 10.4 Separate controls

Do not merge the following into one generic "ink" control: - geometric
expansion; - blur/softness; - density; - local irregularity.

They create different visual outcomes and need independent controls.

## 10.5 Text protection

Typography is especially vulnerable to excessive ink spread. Provide: -
per-object effect scope; - text-safe defaults; - optional maximum spread
relative to glyph size; - before/after comparison.

## 10.6 Ink density variation

Density variation can be static or lightly irregular. It should preserve
the underlying shape while changing how strongly the ink appears.

Possible model: - multiply the ink coverage by a low-frequency
deterministic density field; - apply small local variations; - constrain
the result to avoid holes unless desired.

------------------------------------------------------------------------

# 11. Print misregistration and channel displacement

## 11.1 Visual role

Misregistration refers to alignment differences between separate printed
layers or channels. It can create small coloured or dark edge offsets.

This is not the same as a digital RGB glitch. The displacement should
resemble a reproduction or printing error, with controlled direction and
limited distance.

## 11.2 Modes

- whole-layer offset;
- per-channel offset;
- per-ink separation offset;
- local distortion field;
- static misregistration;
- subtle time-varying registration instability.

## 11.3 Parameters

- horizontal offset;
- vertical offset;
- rotation;
- channel/layer selection;
- offset scale;
- opacity;
- edge blend;
- local variation;
- seed;
- temporal mode.

## 11.4 Colour-channel handling

For RGB imagery, individual channel offsets may be used, but the editor
should also support named ink layers or custom separation colours.

This allows a two-colour print to use two deliberate ink layers rather
than forcing every misregistration into RGB.

## 11.5 Restraint

The default amount should be small. Large offsets become an obvious
stylized glitch. Use misregistration when a printed-material cue is
required, not as a mandatory finishing step.

------------------------------------------------------------------------

# 12. Edge wear, stains and vignettes

## 12.1 Separate phenomena

These effects should not be treated as interchangeable:

- **Edge wear:** physical degradation near the page or film boundary.
- **Stain:** localized change in surface colour or density.
- **Vignette:** broad tonal falloff toward the image perimeter.
- **Border distress:** damage to a printed line or frame.
- **Mask roughness:** irregularity in an image boundary.

Each should have its own scope and material logic.

## 12.2 Edge wear

Parameters: - affected edges; - corner intensity; - width; -
irregularity; - softness; - colour/density; - seed; - page-local or
composition-local mode.

## 12.3 Stains

A stain may be represented by a source image or procedural shape field.

Parameters: - position; - size; - shape; - colour; - opacity; - edge
softness; - tonal variation; - seed; - optional temporal stability.

A procedural stain should be a material component rather than a large
collection of manually created objects unless the user chooses to expand
it.

## 12.4 Vignette

Parameters: - radius; - softness; - strength; - shape; - centre
position; - horizontal/vertical scale; - asymmetry; - colour or tonal
direction.

Use as an optional focus treatment. It should not be part of every
preset by default.

## 12.5 Border distress

A printed border may have: - uneven density; - small breaks; - irregular
edges; - corner deterioration; - slight skew; - local ink loss.

These parameters belong to `PrintedBorder`, not the paper's physical
edge.

------------------------------------------------------------------------

# 13. Flicker and exposure instability

## 13.1 Visual role

Flicker changes brightness or opacity over time. It can create a
film-recording or unstable exposure impression, but should be
restrained.

## 13.2 Modes

- periodic;
- irregular deterministic;
- stepped;
- smoothed;
- keyframed;
- audio-linked, only when explicitly connected.

## 13.3 Parameters

- rate;
- amplitude;
- minimum/maximum exposure;
- smoothing;
- waveform/profile;
- temporal seed;
- loop duration;
- affected channels;
- affected layers/groups;
- start/end;
- blend mode.

## 13.4 Flicker target

The user should choose whether flicker affects: - source footage only; -
a complete group; - paper surface; - final composite; - a selected
graphic layer.

A flicker applied to the final composite is not equivalent to flicker
applied only to the footage.

## 13.5 Avoiding uncontrolled flash

Provide sensible limits and a preview warning for high-amplitude rapid
changes. The effect should not unexpectedly produce harsh flashing when
the user selects a subtle archival preset.

------------------------------------------------------------------------

# 14. Texture coordinate spaces and scale behaviour

## 14.1 Required spaces

As established in Chapter 02: - object-local; - parent-local; -
composition-local; - source-local; - output/frame-local.

Every procedural or imported texture must declare its coordinate space.

## 14.2 Coordinate choice examples

  -----------------------------------------------------------------------
  Material                Typical default         Reason
  ----------------------- ----------------------- -----------------------
  Paper fibres            Page-local              Fibres belong to the
                                                  page

  Paper stains            Page-local              Stains are attached to
                                                  the surface

  Film grain              Source- or              Depends on whether
                          output-local,           grain belongs to
                          selectable              footage or final image

  Dust overlay            Composition- or         Depends on whether it
                          source-local            represents surface dust
                                                  or scene dust

  Scratches               Source- or output-local Depends on the intended
                                                  film surface

  Halftone                Source/object-local     Dot screen normally
                                                  follows the printed
                                                  image

  Misregistration         Object/layer-local      Offset belongs to print
                                                  separations

Vignette                Object or               Depends on whether it
                          composition-local       frames a source or
                                                  entire composition
  -----------------------------------------------------------------------

These are defaults, not restrictions.

## 14.3 Scale policies

- **Proportional:** texture scales with the object.
- **Fixed physical scale:** texture maintains its material scale
    relative to a defined unit.
- **Fixed output-pixel scale:** texture keeps the same size in
    rendered pixels.
- **Source-resolution scale:** texture follows the source image
    resolution.
- **Custom:** user-defined mapping.

## 14.4 Reframing and texture continuity

When a user changes the crop of footage, source-local grain should
follow the source pixels. Composition-local dust should remain fixed on
the composition. Output-local grain should be applied after the final
transformation.

This difference must be visible and testable in the editor.

------------------------------------------------------------------------

# 15. Material graph and reusable processing stacks

## 15.1 Graph model

A simple ordered stack is sufficient for many effects. A graph becomes
useful when: - one source feeds multiple effects; - a mask is shared; -
a material combines multiple texture sources; - separate ink channels
are processed; - a paper surface receives several independent overlays.

The editor can begin with an ordered stack and introduce a node graph
later. The data model should not prevent that evolution.

## 15.2 Suggested material graph

``` text
Source Image
    |
    v
Tone / Desaturation
    |
    +-------------------+
    |                   |
    v                   v
Halftone           Photocopy Noise
    |                   |
    +---------+---------+
              |
              v
        Ink Coverage
              |
              v
        Ink Spread
              |
              v
      Misregistration
              |
              v
        Paper Surface
              |
              v
      Final Material Output
```

This graph is illustrative. In a given preset, halftone and photocopy
may be alternatives, or the user may choose to combine them.

## 15.3 Graph node contract

A graph node should define: - node ID; - node type; - version; - input
ports; - output ports; - parameters; - enabled state; - coordinate
space; - cache key dependencies; - validation.

Connections should be typed where practical: colour image, scalar, mask,
geometry, audio envelope or texture field.

## 15.4 Circular dependency prevention

The graph must reject cycles unless a specific temporal feedback system
is implemented intentionally. A material graph should not accidentally
feed an output back into itself and create undefined evaluation.

## 15.5 Editable stack view

For an accessible initial implementation, expose the graph as: - a list
of ordered effects; - expandable advanced connections; - clear
input/output labels; - per-node bypass.

The user should not be required to understand a node graph to use basic
paper or grain presets.

------------------------------------------------------------------------

# 16. Imported material assets

## 16.1 Supported sources

The material engine should accept: - still image textures; - seamless
texture tiles; - scanned paper; - photographed paper; - dust plates; -
scratch plates; - grain plates; - custom masks; - alpha overlays.

Video texture plates may be added where the editor's source-media system
supports them.

## 16.2 Import metadata

Record: - asset ID; - source path/reference; - dimensions; - colour
profile where available; - alpha availability; - intended usage; -
tiling mode; - import time; - optional user description.

## 16.3 Tiling

Texture sources may use: - stretch; - fit; - crop; - repeat; - mirrored
repeat; - seamless tile; - custom placement.

A non-seamless paper scan should not be repeated automatically without
warning if a visible join will occur.

## 16.4 Texture plate controls

For an imported plate: - contrast; - levels; - hue/tint; - opacity; -
scale; - rotation; - offset; - speed for video sources; - blend mode; -
mask; - coordinate space.

## 16.5 Source preservation

Imported textures should be referenced as assets. Adjustments should
remain in the material instance. The editor should not overwrite the
original scan.

------------------------------------------------------------------------

# 17. Caching, invalidation and performance

## 17.1 Cache categories

Potential caches: - decoded source; - source colour conversion; - static
noise fields; - paper texture tiles; - particle layout; - scratch
geometry; - halftone screen; - text or mask coverage; - effect
intermediate; - final object surface.

## 17.2 Cache dependency keys

A cache key should include every value that affects its output, for
example: - source asset version; - effect type and version; - relevant
parameters; - coordinate space; - output dimensions; - scale policy; -
random seed; - time/frame for temporal outputs; - colour-management
configuration.

Do not include unrelated project properties. Changing the title text
should not invalidate a paper-fibre texture cache.

## 17.3 Static versus temporal cache

Static materials can be cached independently of time. Temporal effects
require: - frame-specific cache; - temporal sample cache; - or a
deterministic function that can be evaluated on demand.

A looping texture can reuse frames or samples within its loop period.

## 17.4 Preview quality

Preview quality may reduce: - particle count; - noise resolution; -
halftone supersampling; - texture sample count; - effect intermediate
resolution.

Preview quality must not change: - object semantics; - coordinate-space
behaviour; - effect order; - deterministic seed derivation; - timing
interpretation.

The UI should indicate when an effect is shown in reduced preview
quality.

## 17.5 GPU and CPU paths

The system may use GPU acceleration for large-scale image effects and
CPU paths for deterministic preprocessing, asset decoding or fallback.

Do not make the visual language dependent on one specific hardware API.
The same parameters should produce comparable results across preview and
export paths.

## 17.6 Memory management

- bound intermediate surface sizes;
- reuse render targets where safe;
- dispose obsolete caches;
- avoid allocating full-resolution surfaces for tiny local effects;
- use tiles for large surfaces where supported;
- avoid retaining every preview frame indefinitely;
- provide graceful fallback when memory is constrained.

------------------------------------------------------------------------

# 18. Practical material recipes

These recipes translate the architecture into repeatable starting
workflows. They are not exact reconstructions of the reference files.

## 18.1 Technical Archive --- dark granular surface

1. Create a near-black base surface.
2. Add a low-contrast static surface variation.
3. Add fine monochrome grain.
4. Add a smaller amount of medium grain.
5. Add sparse dust.
6. Keep scratches off initially.
7. Add the white frame and graphic elements above the background.
8. Decide whether grain affects only the background, the footage or the
    final composite.
9. Preview motion to check for crawling.
10. Save the material stack as a reusable dark archive surface.

Key decision: the frame and text should remain readable. Do not
automatically apply the heaviest texture to every graphic layer.

## 18.2 Printed Memory --- warm archival paper

1. Choose a warm cream base colour.
2. Add subtle low-frequency tone variation.
3. Add low-density paper fibres.
4. Add restrained speckles.
5. Keep heavy stains and edge wear off initially.
6. Apply a page-local coordinate space.
7. Add printed illustration and text above the paper.
8. Apply ink treatment to selected objects rather than the whole page.
9. Save the material definition.

Key decision: paper texture should follow the page, not drift
independently of it.

## 18.3 Cold photocopy page

1. Choose a grey-white paper surface.
2. Desaturate or mix source channels.
3. Increase contrast.
4. Adjust black and white points.
5. Add threshold or tonal compression as required.
6. Add fine reproduction noise.
7. Apply halftone where useful.
8. Apply restrained ink density variation.
9. Place the processed image over paper.
10. Add a printed border.
11. Check small line details and Japanese text.

Key decision: avoid crushing every grey into pure black or white unless
the desired print is intentionally binary.

## 18.4 Manga-like halftone illustration

1. Import the illustration as a preserved source asset.
2. Create an illustration instance.
3. Apply luminance-based halftone.
4. Set dot shape and screen angle.
5. Adjust frequency and tonal response.
6. Add paper surface beneath the illustration.
7. Add optional photocopy noise.
8. Keep titles and captions outside the halftone effect unless
    deliberately included.
9. Check at target output resolution.

Key decision: screen stability matters during movement. A halftone
pattern that crawls will undermine the printed-page illusion.

## 18.5 Hand-drawn border with printed page

1. Create a page-local border object.
2. Choose geometric or hand-worked edge mode.
3. Add controlled roughness.
4. Add subtle ink density variation.
5. Keep paper edge wear separate.
6. Test resize and aspect-ratio adaptation.
7. Save the border as a reusable object preset.

Key decision: roughness should be stable and art-directable, not newly
randomized every frame.

## 18.6 Film-like dust and flicker

1. Choose the affected group or footage layer.
2. Add sparse dust.
3. Choose static, drifting or intermittent mode.
4. Add low-amplitude flicker if needed.
5. Keep grain in a separate module.
6. Set deterministic seeds.
7. Review several consecutive seconds.
8. Verify no sudden flashes or particle jumps.

Key decision: dust, grain and flicker are separate systems and should be
adjusted independently.

------------------------------------------------------------------------

# 19. Preset and material library specification

The material library should be organized by function rather than by
vague aesthetic labels alone.

Suggested categories:

## 19.1 Paper

- Warm archival paper;
- pale cream paper;
- cold photocopy paper;
- fine-fibre paper;
- rough paper;
- lightly aged paper;
- heavily worn paper.

## 19.2 Film and surface

- fine monochrome grain;
- medium archival grain;
- static grain plate;
- drifting dust;
- sparse dust;
- fine scratches;
- aged-film surface;
- subtle flicker.

## 19.3 Print and reproduction

- soft halftone;
- coarse halftone;
- round-dot screen;
- line screen;
- soft photocopy;
- high-contrast photocopy;
- multi-generation copy;
- ink spread;
- uneven ink density;
- subtle misregistration.

## 19.4 Material metadata

Each preset should include: - name; - description; - version; -
preview; - category; - tags; - required texture assets; - default
parameters; - parameter ranges; - compatible object types; - exposed
controls; - author/source metadata if useful.

## 19.5 Preset naming

Use functional names first and optional character descriptors second.
For example: - `Paper — Warm Archival` - `Paper — Cold Photocopy` -
`Film — Fine Monochrome Grain` - `Print — Soft Halftone` -
`Copy — High Contrast` - `Ink — Uneven Density`

Avoid names that imply a specific film stock, camera or historical
process unless the effect has been deliberately calibrated to that
reference.

------------------------------------------------------------------------

# 20. Testing and visual verification

## 20.1 Determinism tests

For every procedural material: 1. render at fixed time and seed; 2.
repaint the preview repeatedly; 3. verify the output remains unchanged;
4. save and reload; 5. render again; 6. compare outputs.

For temporal effects, render a known sequence and verify that repeated
renders produce the same sequence.

## 20.2 Coordinate-space tests

Test each material while: - moving the object; - scaling the object; -
rotating the object; - moving the parent group; - changing the
composition dimensions; - changing the crop; - reparenting the object.

Confirm that object-local, source-local, composition-local and
output-local behaviour remains distinct.

## 20.3 Resolution tests

Render the same composition at: - 960 × 720; - 1280 × 960; - 1920 ×
1440.

These sizes are useful because they correspond to resolutions present in
the supplied reference material. They are not the only supported output
sizes.

Check: - grain scale; - halftone stability; - paper-fibre detail; -
scratch visibility; - stroke thickness; - edge softness; - cache
behaviour.

## 20.4 Visual regression set

Maintain fixed test compositions:

1. dark Technical Archive background with fine grain and sparse dust;
2. character footage inside a rough double frame;
3. printed warm-paper title card;
4. cold photocopy illustration with halftone;
5. printed border with ink density variation;
6. hybrid technical overlay over paper;
7. static grain versus temporal grain comparison;
8. source-local versus composition-local texture comparison.

Each test should use fixed source assets, dimensions, time and seeds.

## 20.5 Performance tests

Measure: - first render; - subsequent cached render; - parameter-change
invalidation; - full-resolution export; - memory use over long
sequences; - multi-layer material stacks; - temporal texture playback.

A fast preview that uses a different algorithm from export is not a
successful optimization.

## 20.6 Manual quality review

- [ ] Grain is distinct from dust and paper fibres.
- [ ] Paper fibres follow the paper object.
- [ ] Dust behaviour is stable and intentional.
- [ ] Scratches have controllable direction and persistence.
- [ ] Halftone dots are stable under motion and scaling.
- [ ] Photocopy treatment preserves useful line detail.
- [ ] Ink spread does not destroy text legibility.
- [ ] Misregistration remains restrained.
- [ ] Edge wear and printed-border distress are separate.
- [ ] Flicker does not create unintended harsh flashes.
- [ ] Effects remain editable and non-destructive.
- [ ] Preview and export preserve the same parameter semantics.

------------------------------------------------------------------------

# 21. Common failure patterns and corrections

  -----------------------------------------------------------------------
  Failure                 Likely cause            Correction
  ----------------------- ----------------------- -----------------------
  Every frame looks       One global texture pass Scope materials by
  equally dirty           affects everything      object/group and
                                                  separate material roles

  Paper seems to slide    Paper texture uses      Set page-local
                          composition space       coordinates
                          instead of page-local
                          space

  Grain crawls            Random field            Use deterministic
  unpredictably           regenerated on repaint  frame/time sampling

  Halftone shimmers       Screen is sampled       Use stable screen
                          inconsistently during   coordinates and
                          scaling or movement     suitable antialiasing

  Text becomes illegible  Ink spread or grain is  Scope effects and use
                          too strong              typography-safe
                                                  defaults

  Photocopy looks like a  Threshold is too        Adjust tonal curve and
  binary stencil          aggressive              allow intermediate
                                                  greys

  Dust looks like grain   Particles are too dense Reduce density,
                          or too small            increase size variation
                                                  and separate fields

  Scratches look          Uniform spacing and     Use bounded
  decorative              repeated length         irregularity and
                                                  directional controls

  Misregistration looks   Excessive channel       Reduce offsets and use
  like RGB glitch         displacement            explicit print
                                                  separations

  Material changes after  Texture scale policy is Declare and expose
  resizing                implicit                scale policy

  Export differs from     Separate effect         Share evaluation and
  preview                 semantics or different  seed logic
                          random sequence

Editing one material    Shared material and     Make inheritance and
  changes unrelated       local override          instance overrides
  objects                 semantics are unclear   visible
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 22. Implementation sequence

Implement the material engine in dependency order.

## M1 --- Material/effect contract and deterministic seeds

Deliver: - common effect schema; - material definitions and instances; -
stable seed derivation; - coordinate-space declaration; - effect-stack
ordering; - validation.

Acceptance: - effect parameters survive save/load; - repainting does not
alter static procedural output; - temporal sequences are repeatable.

## M2 --- Paper surface

Deliver: - base colour; - low-frequency variation; - fibres; -
speckles; - source texture import; - page-local coordinates; - scale
policies.

Acceptance: - texture follows page transforms correctly; - same material
can be reused; - paper source remains intact.

## M3 --- Grain, dust and scratches

Deliver: - fine/medium grain; - monochrome and chroma controls; -
temporal modes; - dust particle field; - scratch field; - deterministic
sampling.

Acceptance: - each phenomenon is independently adjustable; - temporal
behaviour is predictable; - no per-repaint random changes.

## M4 --- Halftone

Deliver: - luminance input; - dot shapes; - frequency/size; - angle; -
tonal response; - stable sampling; - masking.

Acceptance: - pattern remains stable under transforms; - output scales
predictably; - text and unrelated layers are unaffected.

## M5 --- Photocopy

Deliver: - tonal controls; - threshold/soft threshold; - reproduction
noise; - optional resampling/blur; - exposure unevenness; - paper
integration.

Acceptance: - source remains non-destructive; - multiple reproduction
styles are achievable; - output can preserve intermediate tones.

## M6 --- Ink and misregistration

Deliver: - coverage-based spread; - softness; - density variation; -
layer/channel offsets; - deterministic local variation.

Acceptance: - typography-safe settings exist; - print offsets are
independently controllable; - no unwanted global image displacement.

## M7 --- Edge materials and flicker

Deliver: - edge wear; - stains; - vignette; - exposure flicker; -
selected-layer scope.

Acceptance: - each effect has explicit target scope; - temporal
behaviour is repeatable; - high-amplitude settings are clearly
previewable.

## M8 --- Caching, profiling and material library

Deliver: - cache keys; - invalidation; - preview quality modes; -
material presets; - visual regression suite; - profiling report.

Acceptance: - static materials are cached; - unrelated edits do not
invalidate all materials; - preview and export agree; - all preset
dependencies are declared.

------------------------------------------------------------------------

# 23. Chapter 03 acceptance contract

The chapter's requirements are considered implemented when the editor
can demonstrate:

### Material architecture

- [ ] Material definitions and instances are distinct.
- [ ] Effect order is visible and editable.
- [ ] Effect parameters are schema-driven where practical.
- [ ] Unknown compatible material data is preserved.

### Determinism

- [ ] Procedural seeds are stable.
- [ ] Static fields do not change on repaint.
- [ ] Temporal fields render repeatably.
- [ ] Adding an unrelated object does not alter another object's
    random pattern.

### Paper

- [ ] Base colour is independently editable.
- [ ] Fibres, speckles and tonal variation are separate.
- [ ] Paper texture follows the declared coordinate space.
- [ ] Scanned paper can be imported without modifying the source.

### Film texture

- [ ] Grain, dust and scratches are separate modules.
- [ ] Grain supports spatial scale and temporal mode.
- [ ] Dust supports static and moving modes.
- [ ] Scratches support direction, length and persistence.
- [ ] Texture scale policies behave predictably.

### Print

- [ ] Halftone supports frequency, shape, angle and tonal response.
- [ ] Halftone is stable under motion and resizing.
- [ ] Photocopy processing is a configurable pipeline.
- [ ] Ink spread and density are separate controls.
- [ ] Misregistration supports controlled layer/channel offsets.
- [ ] Printed-border distress is distinct from paper edge wear.

### Time and composition

- [ ] Flicker has explicit target scope.
- [ ] Temporal texture has deterministic time sampling.
- [ ] Materials can be applied to individual objects or groups.
- [ ] Preview and export use equivalent evaluation semantics.

### Performance

- [ ] Static textures are cached.
- [ ] Cache invalidation is dependency-aware.
- [ ] Preview quality can be reduced safely.
- [ ] Long renders do not accumulate unbounded intermediate surfaces.

------------------------------------------------------------------------

# 24. Handoff to Chapter 04

Chapter 03 defines how eli_lab's physical-media surfaces and
reproduction effects should be generated. It treats grain, paper, dust,
scratches, halftone, photocopy, ink, misregistration, edge wear and
flicker as distinct, editable modules.

The central rule is that **material identity is separate from source
media and separate from composition geometry**. A paper surface can be
reused without flattening a page. A film-grain module can affect footage
without degrading Japanese annotations. A photocopy treatment can be
revised without destroying its illustration source.

The next chapter should focus on typography and Japanese editorial
layout in greater depth:

- horizontal and vertical writing systems;
- Japanese line-breaking and punctuation;
- font loading, fallback and missing-font behaviour;
- text boxes and glyph metrics;
- character and line spacing;
- vertical annotations;
- title cards and metadata;
- printed/stamped text;
- subtitle separation;
- per-character animation;
- editable text versus imported lettering artwork;
- typography-safe texture and compositing;
- layout testing across 4:3, 16:9 and 9:16.

**Chapter 04 --- Typography, Japanese Typesetting and Editorial
Design.**
