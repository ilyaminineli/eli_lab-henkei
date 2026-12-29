# HENKEI — Physical Material Process Graph

**Status:** Architecture proposal; implementation is gated behind the active C1.5 milestone.  
**Host workflow:** MATERIAL, with execution shared by the canonical renderer and OUTPUT.  
**Reference laboratory:** https://github.com/ilyaminineli/eli_lab-filters

## 1. Product boundary

HENKEI is the production workstation. MATERIAL owns authoring for source-media and layer-local material treatments; ELIHK owns persistent project state; the shared renderer owns deterministic evaluation. FILTERS is a reference laboratory and recipe-authoring source, not an application to embed and not a second project model.

A material treatment must remain a non-destructive, inspectable, reorderable and reusable process graph. It must survive ELIHK save/load and render identically in preview and OUTPUT for the same project frame. Source assets must never be replaced by a flattened processed image.

Keep three scopes distinct:

1. **Source/media treatment** — processes a selected image or footage source before composition.
2. **Layer treatment** — processes one native scene/object layer after its source has been resolved.
3. **Scene/output finishing** — processes the complete composite above the layer tree. This requires its own project-level stack; it is not a hidden extension of the selected layer's effects.

## 2. Why ordinary RGB filter stacks are insufficient

The current render-effect execution boundary is a sound foundation, but the material effects are mostly image-space drawing operations. That is not expressive enough for Eikyotan's hybrid print, photocopy, film and recording language. A halation overlay, generic blur, monochrome threshold and noise layer can imitate surface symptoms while missing the physical cause.

The next model should simulate **transfers between media**. A module consumes one typed representation, performs a specific physical process, and emits another representation. RGB is the final viewing result, not the only internal state.

## 3. Typed intermediate representations

Use a lazy, renderer-owned MaterialFieldSet. Allocate only the planes requested by the active graph, and allow reduced-resolution auxiliary fields where the process permits it. Do not serialize raw pixel planes into ELIHK; persist only graph descriptors, profile references, parameters and seeds.

Proposed representations:

| Representation     | Meaning                                                          | Example consumers                      |
| ------------------ | ---------------------------------------------------------------- | -------------------------------------- |
| linear-radiance    | Scene-linear light / energy before display encoding              | Lens, aperture, flare, halation        |
| spectral-exposure  | Coarse wavelength-band exposure response                         | Film stock, colour crossover, emulsion |
| negative-density   | Developed dye/silver density and base fog                        | Enlarger, contact print, scan          |
| paper-reflectance  | Paper substrate reflectance and local absorption                 | Print, ageing, surface wear            |
| ink-coverage       | Per-ink or toner coverage, trapping and spread                   | Offset, risograph, xerography          |
| relief-field       | Paper tooth, fibre, emboss/deboss and local surface height       | Ink transfer, shadows, abrasion        |
| registration-field | Spatial displacement between colour separations / passes         | Misregistration, gate/transport weave  |
| defect-field       | Persistent dust, scratch, stain, dropout and contamination masks | Film, paper, tape, scanner             |
| video-signal       | Luma/chroma transport plus timing and field state                | Composite video, VHS, interlace        |
| display-emission   | Scan/beam/phosphor excitation and persistence                    | CRT and other emissive displays        |

The first implementation should use a pragmatic subset: linear-radiance, negative-density, paper-reflectance, ink-coverage, registration-field and defect-field. More complex representations are added only when a process requires them.

## 4. Process modules, not generic filters

Each process is an independently registered module with a small explicit contract:

- stable kebab-case type and implementation version;
- declared input and output representations;
- serializable parameter schema and validation;
- deterministic seed and explicit frame/time inputs;
- declared auxiliary fields, bounds, cache needs and quality scale;
- one synchronous render operation for a given backend;
- focused tests for numerical behaviour and visible output.

The module must not own DOM, UI state, localStorage, project persistence or an application shell. Runtime buffers and caches are injected resources, never serialized project data.

### Optical capture

- Lens / aperture: point-spread response, distortion, field curvature, vignetting and chromatic focus separation.
- Highlight halation: extract energy from bright regions before display encoding; scatter it through a wavelength-dependent, multi-scale point-spread model. Do not implement it as a radial circle or as ordinary bloom.
- Diffusion / filtration: a controllable mixture of veiling flare and high-frequency retention, with highlight-dependent energy transfer. It must not be a uniform image blur.
- Lens flare: internal reflections and aperture geometry derived from bright sources, not a random gradient overlay.

### Film and photochemistry

- Film stock is a **profile resource**, not an effect. It describes spectral sensitivity, characteristic curves, toe/shoulder, layer crossover, grain statistics and halation response.
- Exposure converts radiance into per-layer exposure.
- Development converts exposure to negative density using characteristic curves and local chemical response.
- Grain is correlated, clumped emulsion structure dependent on exposure and colour layer, not independent white noise.
- Chemical diffusion / adjacency and base fog are separate processes.
- The negative can be inverted, enlarged or contact-printed by later nodes.

### Print and reprography

- Paper stock describes reflectance, fibre/tooth, absorbency, surface gloss and dimensional response.
- Enlargement/contact printing transfers a negative through an optical system onto paper.
- Halftone screening supports AM screen angle/frequency, dot geometry and FM/stochastic distributions.
- Ink/toner transfer models dot gain, edge spread, trapping, overprint, drying/fusing and local absorption.
- Colour separations can drift independently. Misregistration must produce coloured fringes and edge gaps based on separation masks, not global RGB offsets.
- Xerography is a process chain—drum charge, optical exposure, toner attraction, transfer and fusing—not a monochrome threshold effect.
- Risograph/screen print can be represented as separate colour drums / stencils, each with its own ink, registration, screen and transfer parameters.

### Recording, scanning and display

- Tape uses separate luma/chroma transport, bandwidth, phase, time-base, dropout and head-switch models.
- Scanner capture includes sensor response, line transport, illumination, focus, dust and platen/contact artefacts.
- CRT uses beam energy, phosphor excitation, mask geometry, scan timing and frame-to-frame persistence; scanlines alone are not a CRT model.

### Surface and ageing

Dust, fingerprints, scratches, stains, abrasion, paper fibres, emulsion damage and edge wear are separate defect fields with material-specific blending. A scratch on a negative, toner fleck on paper and tape dropout must not be the same generic overlay.

## 5. Profiles, operators and recipes are separate

A **profile** describes a material or device: film stock, paper stock, ink/toner, tape standard, lens, scanner or phosphor. Profiles are data-only, versioned and reusable.

An **operator** performs one process: expose, develop, scatter, enlarge, screen, transfer, fuse, scan, transport or emit.

A **recipe** is a reusable graph of operators and profile references. It may contain nested subgraphs, but never duplicates the application shell or owns private project state.

A **look** is a human-facing named recipe. It must not be a flat hard-coded chain of arbitrary sliders. A look can expose a small set of art-direction macros (for example highlight bloom, paper bite, ink spread, registration drift) which map to validated underlying physical parameters.

## 6. Graph structure and execution

The current render-effect descriptor already provides stable IDs, type/version, enabled state, order, stage, seed and JSON parameters. Preserve that foundation. Extend it in a backward-compatible, versioned way with an optional process contract:

    process: {
      inputs:  ["linear-radiance"],
      outputs: ["negative-density"],
      profileRefs: ["film-stock/tungsten-negative"],
      fieldReads:  ["registration-field"],
      fieldWrites: ["defect-field"]
    }

A graph compiler should validate representation compatibility, insert explicit conversion nodes where needed, topologically order process nodes, and produce a deterministic execution plan. Invalid or unavailable nodes remain visible in MATERIAL with a precise diagnostic; they must never disappear silently.

Use immutable descriptors in ELIHK. The renderer resolves profile references and process implementations from versioned registries. Legacy effect stacks remain valid and can be migrated into a simple linear graph without changing their appearance.

## 7. Unusual Eikyotan direction

The distinctive feature should be **cross-medium transfer**, not a larger list of retro presets. The same source can be passed through several physical histories:

- photograph → colour negative → contact print → xerox generation → scanner;
- vector artwork → CMYK separations → misregistered risograph drums → absorbent paper;
- footage → consumer tape transport → composite decode → CRT phosphor;
- printed page → photocopier → second-generation copy → scanner with platen dirt.

Each transfer preserves its own intermediate material state long enough for the next process to act on it. This enables hybrid outcomes that a stack of RGB filters cannot produce convincingly.

A particularly useful authoring control is **generation count**: repeated photocopy/scan/print generations should accumulate density loss, edge erosion, toner spread, paper contamination and registration errors from the prior generation, not simply increase one generic damage slider.

## 8. MATERIAL authoring experience

MATERIAL should present:

1. **Recipes** — grouped, searchable named process graphs with procedural previews generated from the actual renderer.
2. **Process graph** — reorderable modules and visible typed connections / representation conversions.
3. **Profiles** — independently selected film, paper, ink, toner, lens and device characteristics.
4. **Inspector** — physical-unit controls where meaningful, plus a restrained set of high-level art-direction macros.
5. **Material microscope** — inspect the current image and intermediate planes (radiance, density, separations, registration, defect, final composite) to diagnose and art-direct the cause of an effect.
6. **A/B and generation history** — compare the original, each transfer stage and repeated-generation output without flattening or mutating the source.

Every preset card must render its thumbnail from the same real process graph used by the main preview. A decorative placeholder or unrelated illustration is not an acceptable preview.

## 9. Determinism, performance and testing

- All random fields derive from project seed, node seed, source identity and explicit frame index. No wall-clock randomness.
- Cache keys include source identity/revision, graph version, profile versions, parameters, seed, dimensions, output scale and frame.
- Auxiliary fields use lazy allocation, bounded caches and documented downsampling. Do not allocate full-resolution Float32 planes for every possible process.
- The baseline renderer remains Canvas 2D. A later WebGL2 backend can accelerate field operations without changing project descriptors.
- Add tests for finite values, buffer dimensions, alpha preservation, identity parameters, parameter bounds, deterministic rerendering, graph compatibility, generation accumulation and source immutability.
- Add rendered fixtures at actual HENKEI document dimensions and at reduced dimensions for fast CI. Compare per-process intermediate outputs, not only final RGB.
- Eikyotan acceptance must include a photograph/footage treatment and a hybrid print/reprography composition. Paths Crossing / Station remains the shared technical scene for preview/export parity and layer/group effect boundaries.

## 10. Implementation order

Do not pre-empt the current HENKEI milestone. Once C1.5 group compositing, masks and effect boundaries is complete:

1. Extract a minimal typed MaterialFieldSet and graph validator; keep existing effect descriptors backward-compatible.
2. Implement a diagnostic Material microscope path that exposes pass-by-pass outputs and numerical health (alpha, finite pixels, luma range).
3. Port one optical process properly: image-derived, multi-scale halation from linear highlight energy, with intermediate-field tests.
4. Implement one film-negative → paper-print transfer chain with profiles and deterministic density/coverage fields.
5. Add toner/xerox generation and cumulative copy degradation.
6. Integrate recipe selection and process editing into existing MATERIAL through the canonical project session and ELIHK.
7. Add video/tape/CRT modules after the shared frame-time model is ready.
8. Verify the same process graph through SCENE preview and OUTPUT export; do not create a second renderer.

**Acceptance rule:** a physical process is complete only when its intermediate representation, parameter contract, deterministic renderer, MATERIAL editing, ELIHK persistence and HENKEI preview/export path all work together.
