# HENKEI — Visual Language

This document records the visual direction extracted from the composition references discussed for HENKEI. It is a production constraint for presets, generators and material treatments, not a UI theme guide.

## Composition grammar

- Build images from layered geometric plates, fields, frames, registration marks and typography-like geometry.
- Prefer deliberate asymmetry, strong negative space and clear hierarchy over decorative density.
- Use orthogonal grids as the base structure. Square forms remain axis-aligned; when rotation is meaningful, constrain it to exact 90-degree increments.
- Pseudo-3D and axonometric structures are welcome when they clarify the composition rather than becoming ornamental effects.
- Treat typography as a compositional object: alignment, scale, spacing and crop matter as much as the words.

## Surface and palette

- Use muted, desaturated colors and archival paper-like surfaces.
- Keep the palette restrained: dark graphite, aged paper, soft ink and one controlled accent.
- Preserve the paper pass as a first-class material layer.
- Grain, scanlines, halation, flicker, photocopy wear and signal disturbance belong to explicit, independently adjustable material/effect passes.
- Do not make gradients or shader effects the default visual language.

## Reference library interpretation

The current object-sheet references are the source material for the first HENKEI object families. The composition-preset registry and reusable-object registry are separate, even though both instantiate editable SVG vector layers:

- Frames: clipped, rounded, double-line, torn-paper, perforated, film-gate and folder-like containers.
- Marks: crop corners, crosshairs, target rings, calibration scales, ticks and registration crosses.
- Geometry: modular grids, golden-ratio divisions, radial systems, perspective grids and concentric fields.
- Editorial elements: labels, tabs, speech balloons, index plates, dividers and multi-panel layouts.
- Materials: paper stock, torn edges, halftone, photocopy noise, scratches and signal traces. The initial vector library includes a clean torn-paper silhouette; grain and distressed masks remain a separate non-destructive material pass.

Keep these as separate semantic families. A guide is not a visible frame; a paper object is not a grain filter; an editorial panel is not a canvas workspace. The asset's intended role determines its layer type and controls.

## Test Hub reference

`eli_lab-test-hub` is an important visual and rendering reference, not only a source of testing utilities. Preserve its independent creative studios, clean text-free scene plates, deterministic frame evaluation, analogue film transport and shared preview/export rendering. HENKEI should absorb the rendering contract and visual behavior rather than transplant the whole site or its interface.

## System behavior

- Presets must expose meaningful geometry and palette parameters instead of flattening into opaque images.
- Materials and effects remain non-destructive and independently reorderable.
- A visual generator must support deterministic seeds and bounded work.
- Cache expensive intermediate results; avoid full-frame recomposition when only one layer changes.
- Preview quality may adapt to interaction, but final output must be deterministic and use the same project interpretation.

## Preset acceptance

A preset is ready when it:

1. Has a clear compositional role and editable parameters.
2. Recolors without breaking contrast or hierarchy.
3. Can be layered with external media and other presets.
4. Preserves source geometry and remains editable after save/reopen.
5. Scales across common aspect ratios without losing its visual structure.
