# MATERIAL / SCENE — Hybrid Geometry and Physical-Media Graph

**Status:** Design decision and implementation brief. Respect the active C1.5 milestone; implementation starts only after its group compositing, masks and effect boundaries are complete.  
**Inputs:** HENKEI native scene/layer graph, SVG Composer editable-vector workflow, ELI LAB FILTERS media profiles and process experiments.  
**Owner:** HENKEI canonical project model and renderer.

## Decision

Use a **hybrid typed process graph**. SVG geometry remains editable and first-class for as long as the process can operate on vectors. Physical media operations use typed raster fields where necessary. SVG filter primitives and pixel/field operators are peers in one graph; neither becomes the universal backend.

Do not embed the SVG Composer or FILTERS application shells. Adapt their generators, editable definitions, stage descriptors and process algorithms into HENKEI's native ELIHK / command-history / canonical-renderer architecture.

## Why the SVG Composer contribution matters

SVG Composer has a valuable architectural split:

- source layers are editable SVG element descriptor trees;
- generator definitions are deterministic and return editable geometry;
- a versioned, ordered effect pipeline is evaluated separately from source geometry;
- per-stage intensity, bypass, reorder, removal and layer scope are represented as data;
- SVG filters use native primitives including Gaussian blur, morphology, displacement maps, turbulence, compositing, component transfer and merge;
- source project state remains authoritative; SVG is import/export/interchange.

Preserve this split in HENKEI. Do not flatten an editable SVG layer to a bitmap before a process requires raster samples.

## Hybrid graph model

Each process descriptor declares its domain and representations:

    {
      id: "registration-plate-cyan",
      type: "ink-registration",
      version: 1,
      enabled: true,
      order: 3,
      domain: "vector | raster-field | hybrid",
      inputs: ["svg-geometry", "registration-field"],
      outputs: ["registered-ink-coverage"],
      profileRefs: ["ink/cyan"],
      parameters: {},
      seed: 1701
    }

The descriptor schema is persisted in ELIHK. Runtime SVG DOM nodes, Canvas objects, ImageData, typed arrays, generated masks and cached intermediate surfaces are never serialized.

### Domains

**Vector-native**

- SVG geometry and descriptor trees;
- masks, clipping, paths, contours and object bounds;
- filter primitives where their semantics are appropriate.

**Raster-field**

- linear radiance, exposure/density, reflectance, ink/toner coverage, paper relief, registration and defect fields;
- convolution, stochastic deposition, accumulation and physical transfer;
- explicit alpha and numerical-health metadata.

**Hybrid**

- vector geometry converted into a mask/coverage field at a specified resolution;
- vector contour/path sampling driven by a raster defect or displacement field;
- raster-generated displacement/texture clipped and registered against editable vector layers;
- separate colour plates derived from source geometry without destroying the source tree.

The graph compiler inserts an explicit conversion node when a vector-only process feeds a raster-field process, or vice versa. Conversion nodes record bounds, working resolution, antialias policy, colour space and alpha handling. Never insert an implicit full-resolution rasterization as a hidden side effect.

## SVG Composer primitives to adapt

The following are candidate native HENKEI operators, not a mandate to keep SVG Composer's renderer wholesale:

| SVG Composer technique                      | HENKEI process operator | Physical use                                                      |
| ------------------------------------------- | ----------------------- | ----------------------------------------------------------------- |
| feMorphology / alpha dilation               | contour-expand          | Toner spread, ink gain, stencil edge growth                       |
| feComposite / morphology difference         | edge-transfer           | Edge deposits, worn ink rims, contour extraction                  |
| feTurbulence                                | stochastic-field        | Paper fibre, toner granularity, emulsion/print variation          |
| feDisplacementMap                           | material-displacement   | Paper deformation, registration drift, imperfect transfer         |
| feOffset / independently transformed plates | plate-registration      | CMYK / risograph / screen-print misregistration                   |
| feGaussianBlur + compositing                | optical-scatter         | Diffusion and halation when applied to a highlight-derived field  |
| feComponentTransfer / color matrix          | tone-response           | Density curves and transfer response, with explicit working space |
| SVG layer tree + stage scope                | geometry-scope          | Apply a process to a specific object, group, mask or scene scope  |

SVG primitives should be used directly when they provide correct, inspectable semantics. Where SVG filter behaviour is implementation-dependent or not sufficient, use a tested pixel-field operator with the same descriptor contract. A vector filter preview must not silently differ from OUTPUT.

## Physical representations

Initial lazy MaterialFieldSet representations:

- linear-radiance — scene-linear light, before display encoding;
- negative-density — developed film density/base fog;
- paper-reflectance — substrate reflectance and absorption;
- ink-coverage — per-plate ink/toner coverage;
- registration-field — per-plate spatial displacement;
- defect-field — persistent scratches, dust, stains, wear and dropout.

Later extensions: spectral-exposure, relief-field, video-signal, display-emission.

Field storage is renderer-owned and allocated on demand. Use reduced-resolution auxiliaries where justified; document units, range, channel semantics, alpha policy and downsample filter for each field. ELIHK stores descriptors/profiles/seeds only.

## Unusual Eikyotan process recipes

1. **Vector → Risograph:** editable SVG source → per-plate separation masks → independent plate displacement → stochastic ink coverage → paper absorption/tooth → second-pass overprint.
2. **Photo → Negative → Print:** source image → linear-radiance → film exposure/development density → negative inversion/enlarger → paper reflectance → optical/chemical grain.
3. **Xerox generations:** source geometry/image → optical charge/exposure proxy → toner coverage → edge spread/fusing → scanner capture → repeat using prior generation output. Each generation accumulates transfer loss, edge erosion, toner spread, density shifts, contamination and registration error.
4. **Contour lithography:** editable vector paths → rasterized edge/coverage masks → morphology-based ink expansion/erosion → uneven deposition → surface relief/absorption. Original paths stay editable.
5. **Tape / CRT:** frame-aware source → luma/chroma transport and time-base state → decode → display-emission / phosphor persistence. Do not mix this with still-image paper/film processes.

A generation count is a graph repetition with an explicit state transfer, not a generic damage-times-count shortcut.

## Material microscope

The microscope is a renderer diagnostic surface, not a decorative histogram panel. For every node it must inspect:

- input and output preview;
- actual intermediate representation / selected field plane;
- width, height, channel count and declared numeric range;
- finite / NaN / infinity count;
- min/max/mean and luminance distribution;
- alpha min/max/mean and transparent-pixel count;
- cache/scale metadata and execution time;
- source/layer scope and whether vector-to-raster conversion occurred.

A failed node must expose a diagnostic and must not silently poison downstream output. Add an explicit identity/bypass-on-error policy per project/render mode; default interactive preview may bypass with a visible warning, while export should fail clearly unless the user explicitly chooses otherwise.

## Preview and preset contract

Preset/recipe thumbnails must be rendered from the same graph and renderer as the main composition, using deterministic fixture geometry/source and fixed dimensions. No decorative stand-in preview and no remote image query. A look references profile IDs and a process graph; it does not own a separate list of hard-coded sliders.

## Integration boundaries

- SVG Composer remains a generator/authoring workflow that adapts editable geometry and vector-stage definitions into HENKEI SCENE.
- FILTERS remains a media-process experiment and recipe source.
- HENKEI MATERIAL owns material profiles, recipe authoring and layer-local process graph state.
- HENKEI SCENE owns composition hierarchy, transforms, geometry, groups, masks and scope boundaries.
- OUTPUT evaluates the canonical compiled graph, not a second approximation of MATERIAL preview.
- Preserve distinct source/media, layer and scene/output finishing scopes.

## Implementation sequence after C1.5

1. Add process descriptor domain, inputs, outputs, profile references and explicit conversion policy as optional backward-compatible fields.
2. Implement graph validation and a deterministic compiler. Preserve legacy linear effect stacks as valid vector/raster sequences.
3. Implement MaterialFieldSet plus microscope numerical-health instrumentation before adding new complex effects.
4. Adapt vector-native morphology, contour, turbulence, displacement and plate-registration primitives from SVG Composer.
5. Implement linear-radiance and multi-scale image-derived optical scatter/halation; support vector geometry as a source mask without flattening editable geometry.
6. Implement negative-density to paper-reflectance transfer with separate film/paper profiles.
7. Implement per-plate ink coverage, stochastic transfer, absorption, registration and cumulative xerox generation.
8. Integrate recipes and process editing through MATERIAL's existing project session, command history and ELIHK serialization.
9. Validate SCENE preview and OUTPUT parity using Eikyotan and Paths Crossing acceptance scenes.

## Acceptance tests

- vector-only graph stays vector-native and preserves editable source geometry;
- hybrid graph inserts explicit rasterization once and documents its conversion settings;
- two renders with identical project/node seeds are identical;
- bypassed or identity nodes preserve pixel values/alpha;
- all output fields contain finite values and remain within declared ranges;
- alpha is preserved unless a process explicitly declares alpha modification;
- each print plate can be shifted independently and produces measurable registration difference;
- repeated xerox generations differ cumulatively and deterministically;
- microscope diagnostics identify an injected NaN at the node that created it;
- preview and OUTPUT produce matching deterministic results;
- ELIHK round-trip preserves graph descriptors, profiles, versions, stage order and source geometry.

**Design principle:** keep geometry editable for as long as possible; cross into material fields only when the physical process requires it; preserve the physical intermediate state until the next transfer consumes it.
