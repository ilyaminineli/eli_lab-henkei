# HENKEI — UI Reference Library

These references are external pattern libraries for studying interface composition, information hierarchy, responsive layouts and interaction patterns while developing HENKEI.

They are **inspiration and implementation references, not a replacement design system**. Inspect individual examples in context; do not copy an entire site's visual identity or assume every pattern suits a desktop creative workstation.

## Reference sites

### [VibeUI](https://vibeui.online/)

A curated UI prompt library organized into 15 categories, including authentication, pricing, feature/bento layouts, hero sections, calls to action, navigation, testimonials, footers, FAQs, dashboards, onboarding, blog/content, contact and bonus patterns.

**Useful for HENKEI**

- Comparing alternative page and panel compositions.
- Studying hierarchy, spacing, grouping and visual emphasis.
- Exploring navigation, dashboard, onboarding, empty-state, command-palette and utility patterns.
- Finding structural starting points for editor panels and supporting views.

**How to use it:** treat each prompt as a layout hypothesis. Adapt the information architecture and interaction to HENKEI's actual workspace model and task flow.

### [VibePrompts](https://vibeprompts.dev/)

A larger UI prompt library that presents layout examples with a Tailwind CSS implementation orientation. Its categories cover the same broad interface areas, with additional examples for application and workflow patterns.

**Useful for HENKEI**

- Studying concrete component structures and implementation approaches.
- Comparing dashboard, navigation, data-table, inspector, timeline-adjacent and workflow layouts.
- Reviewing responsive and interaction-oriented patterns such as drawers, tabs, filters, sortable lists, steppers and command palettes.
- Translating a visual idea into a practical HTML/CSS component without adopting the source site's overall styling.

**How to use it:** use examples to understand structure and behavior; reimplement with HENKEI's native HTML/CSS/JavaScript architecture and existing design tokens.

## HENKEI adaptation rules

1. **Preserve the product's visual language.** References do not override HENKEI's established typography, palette, density, spacing, control vocabulary or visual restraint.
2. **Design for the workstation, not a marketing landing page.** Prioritize persistent context, editing focus, discoverability, precise controls and efficient repeated use.
3. **Keep workspace continuity.** A panel or interaction must operate on the shared ELIHK project model; do not introduce isolated demo state or a duplicate app shell.
4. **Prefer functional patterns.** A control must have a defined state, keyboard behavior where appropriate, accessibility semantics and a real operation behind it. Avoid decorative controls that imply nonexistent capabilities.
5. **Adapt responsively.** Consider HENKEI's actual desktop and narrow-screen constraints; do not assume a landing-page layout translates directly to an editor.
6. **Evaluate before adopting.** Record the specific reference/example, the problem it solves, the adaptation, and any usability or architectural trade-off in the relevant implementation notes.
7. **Do not import generated markup blindly.** Rebuild components using the project's conventions, avoid unnecessary dependencies, and test the integrated result.

## Review checklist

When using a reference, ask:

- What user task does this pattern improve?
- Is its hierarchy appropriate for a creative editing environment?
- Does it preserve context and avoid hiding frequently used controls?
- Does it work with keyboard, pointer and narrow viewports?
- Does it map cleanly to the shared project model and workspace contracts?
- Does it fit HENKEI's visual language rather than making the product look like a generic SaaS dashboard?
