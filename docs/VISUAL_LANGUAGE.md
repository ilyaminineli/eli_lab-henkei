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
