# eli_lab Visual Language

## Production Bible --- Chapter 04: Typography, Japanese Typesetting and Editorial Design

**Document status:** Technical art-direction and implementation
specification\
**Version:** 1.0 --- 26 December 2026\
**Depends on:** Chapter 01 --- Visual Grammar, Materials, Composition
and Motion; Chapter 02 --- Native Object Architecture; Chapter 03 ---
Material Engine\
**Intended use:** Native typography, text layout, title design and
subtitle architecture for the eli_lab video editor\
**Primary objective:** Define a text system capable of producing ELI
LAB's Japanese editorial language while preserving correct Japanese
composition, precise visual control, non-destructive material treatment
and animation.

------------------------------------------------------------------------

# 0. Purpose and scope

Typography in the supplied eli_lab frames is not merely information
placed over footage. It is part of the composition's visual
architecture.

The references show several different text roles:

- red vertical Japanese annotations beside a dark technical frame;
- small white or grey technical labels;
- large Japanese title lettering on a paper card;
- text integrated into illustrated printed pages;
- Japanese lyric or subtitle lines at the lower part of a frame;
- sparse English text used as a dedication or closing statement;
- lettering that appears stamped, printed, photocopied or embedded in
    an illustration.

These roles need different layout behaviour. A lyric subtitle should
follow time. A vertical annotation should follow a graphic composition.
A title card should preserve editorial hierarchy and page margins. An
imported piece of lettering may be artwork rather than editable text.

This chapter defines a typography system that supports all of them
without collapsing their distinctions.

The editor should treat text as a first-class native object, with an
additional option to use vector or raster artwork when the lettering
itself is part of the visual asset.

## 0.1 Core principle

> Japanese typography must be laid out as Japanese typography first,
> then styled as eli_lab visual material.

Do not achieve vertical writing by rotating a horizontal line of text.
Do not approximate Japanese line breaking with generic word wrapping. Do
not flatten text to an image just to apply grain. The editor should
preserve text content, layout rules, glyph metrics, source fonts, visual
treatment and animation as independently editable information.

## 0.2 Evidence, interpretation and recommendation

This specification distinguishes:

- **Observed:** visible in the supplied frames, such as vertical red
    annotations and Japanese title lettering.
- **Interpretation:** the likely editorial function of those text
    elements.
- **Implementation recommendation:** how the video editor should
    reproduce and extend the behaviour.

The exact fonts and typesetting software in the reference material
cannot be identified reliably from still frames. Any typeface examples
or settings in this document are recommendations, not claims about the
original production.

## 0.3 External typographic references

The implementation should use established language-layout references
rather than inventing Japanese rules independently.

Useful references include:

- [W3C Requirements for Japanese Text Layout
    (JLReq)](https://w3c.github.io/jlreq/?lang=en), which describes
    Japanese composition requirements for technologies including CSS,
    SVG and XSL-FO, and includes page-design concerns such as headings,
    illustrations and notes.
- [CSS Writing Modes](https://www.w3.org/TR/css-writing-modes/), which
    defines horizontal and vertical writing modes such as
    `horizontal-tb`, `vertical-rl` and `vertical-lr`, as well as text
    orientation.
- [Unicode Standard Annex #14 --- Unicode Line Breaking
    Algorithm](https://unicode.org/reports/tr14/), which defines default
    line-break behaviour and character classes, while allowing
    language-specific tailoring.
- [HarfBuzz
    documentation](https://harfbuzz.github.io/what-is-harfbuzz.html),
    which explains text shaping: mapping Unicode code points to
    correctly selected and positioned glyphs using font and script
    rules.

These references are technical foundations, not a requirement to
implement a specific library. A browser-native editor can rely on
browser shaping and layout for many cases, while still needing explicit
tests and controls for its own vertical text, line fitting, export and
animation behaviour. [JLReq](https://w3c.github.io/jlreq/?lang=en) [CSS
Writing Modes](https://www.w3.org/TR/css-writing-modes/) [UAX
# 14](https://unicode.org/reports/tr14/)
[HarfBuzz](https://harfbuzz.github.io/what-is-harfbuzz.html)

------------------------------------------------------------------------

# 1. Typography's role in the eli_lab visual language

## 1.1 Text as image, information and structure

Every text object should have an intended role. Its role determines its
layout, hierarchy, animation and interaction defaults.

A word can be: - an editorial annotation; - a title; - a lyric; - an
explanatory caption; - a technical label; - part of an illustration; - a
page heading; - a dedication; - a decorative typographic shape.

The editor should not guess a role from the content. The user chooses
the role or starts from a role-specific object preset.

## 1.2 Relationship between text and image

In Technical Archive, text often exists outside or beside the central
footage frame. It behaves like a marginal note or archival annotation.

In Printed Memory, text belongs to the page. It may be placed above,
below, beside or within an illustration. It can feel like a title
printed on paper or words that were always part of the original page.

In both cases, text must be composed with the image rather than
automatically placed over it.

## 1.3 Three levels of typographic authority

A practical hierarchy:

1. **Primary text:** title, dominant phrase or prominent annotation.
2. **Secondary text:** subtitle, caption, explanatory line or
    supporting title.
3. **Tertiary text:** metadata, measurement labels, small notes or
    decorative information.

This hierarchy should be adjustable. Some compositions use only one
level. Avoid adding metadata merely because the system supports it.

## 1.4 Text should not be uniformly distressed

A crucial production rule: not every text element should receive the
same texture.

Examples: - the red vertical annotation may be relatively solid and
legible; - a large title may have a stamped or rough ink edge; -
technical metadata may remain clean and subdued; - subtitles should
usually preserve strong readability; - lettering embedded in a scanned
drawing may retain the source's original marks.

Material effects should be applied per text object or group, not
automatically to the entire typography system.

------------------------------------------------------------------------

# 2. Text object taxonomy

The editor should provide distinct object types or clearly defined modes
for the following roles.

## 2.1 `AnnotationText`

Used for editorial annotations and marginal notes.

Typical eli_lab use: - vertical Japanese text on the left side of a
Technical Archive composition; - short phrases beside a frame; - text
that functions as a graphic anchor.

Expected behaviour: - static or keyframed; - independently positioned; -
vertical or horizontal layout; - colour and material treatment; -
character-level spacing controls; - optional per-character animation.

## 2.2 `TitleText`

Used for the main title, work name, section title or title-card
typography.

Expected behaviour: - horizontal or vertical layout; - strong control
over scale and alignment; - line breaks authored by the user; - optional
print treatment; - optional combination with a `PrintedPage` or
`EditorialCard`; - text-safe automatic fitting, disabled by default
unless selected.

Title text should not automatically shrink to fit. That behaviour often
destroys the intended hierarchy. The editor may show overflow and offer
a deliberate "fit to box" operation.

## 2.3 `MetadataText`

Used for small technical labels or supporting information.

Expected behaviour: - compact type sizes; - low-contrast or restrained
colour defaults; - horizontal or vertical layout; - optional tracking
and baseline adjustment; - optional group alignment; - low visual
priority.

Metadata should be opt-in and should not be automatically generated from
project properties unless the user asks for it.

## 2.4 `PageText`

Used for text belonging to a `PrintedPage`.

Expected behaviour: - page-local coordinates; - movement and scaling
with the page; - optional reflow when the page changes size; - support
for vertical and horizontal writing; - optional print/ink material; -
optional paragraph and text-block behaviour.

## 2.5 `CaptionText`

Used for image captions or short editorial notes.

Expected behaviour: - attached to a page or image frame; - optional
position relative to the image; - independent margins; - line
wrapping; - controlled alignment; - optional label/description
hierarchy.

## 2.6 `SubtitleBlock`

Used for time-based dialogue, lyric, translation or contextual subtitle.

Expected behaviour: - explicit in/out time; - track assignment; -
safe-area controls; - language metadata; - optional speaker or role
metadata; - style presets; - support for multiple subtitle tracks; -
exportable subtitle data where required.

Subtitle timing and text layout must not be confused with static page
typography.

## 2.7 `LetteringArtwork`

Used when the exact lettering is an imported image or vector asset.

Examples: - custom hand-painted Japanese lettering; - scanned title
lettering; - unusual brush calligraphy; - lettering integrated into a
drawing; - a title whose exact hand-drawn form is important.

Expected behaviour: - preserve the source asset; - support bounds, crop,
transform and masks; - allow material treatment where appropriate; -
allow an optional editable transcription as metadata, but do not pretend
the transcription reproduces the artwork.

## 2.8 `EditorialCard`

A higher-level composition object that may contain title text, secondary
text, metadata, border and surface. Its contents should remain
independently editable as described in Chapter 02.

------------------------------------------------------------------------

# 3. Japanese writing systems and text orientation

## 3.1 Horizontal writing

Horizontal Japanese text generally progresses from left to right, with
lines progressing downward.

Use this mode for: - subtitles; - many contemporary titles; - English
phrases; - captions; - metadata; - mixed Japanese/English text where
horizontal flow is intended.

The editor should not assume that Japanese always means vertical
writing.

## 3.2 Vertical writing

Vertical Japanese writing typically progresses top to bottom within a
column, with columns progressing from right to left. The CSS writing
mode `vertical-rl` expresses this block-flow direction; `vertical-lr`
expresses the opposite direction. Text orientation within vertical lines
is a separate concern. [CSS Writing
Modes](https://www.w3.org/TR/css-writing-modes/)

The editor should expose: - vertical right-to-left; - vertical
left-to-right; - text orientation; - column order; - column
width/height; - inter-column spacing; - text-box overflow.

The default for traditional Japanese vertical editorial annotation
should be vertical right-to-left, but presets should not force it for
every use.

## 3.3 Vertical writing is not rotated horizontal text

These operations are fundamentally different:

**Correct vertical layout** - characters are laid out in a vertical
line; - punctuation uses vertical forms/orientation when available; -
Latin characters and digits follow the selected vertical-text
orientation policy; - columns progress in the selected block direction.

**Rotated horizontal text** - a horizontal text line is rotated as one
object; - glyphs remain composed as a horizontal line; - Japanese
punctuation and mixed-script orientation do not become correct vertical
typesetting.

The editor must implement vertical writing as a layout mode. A
subsequent object rotation may be applied separately when visually
required.

## 3.4 `text-orientation` behaviour

The typographic system should expose equivalent behaviour to the CSS
text-orientation concepts:

- `mixed`: upright vertical-script characters with horizontal-only
    scripts turned sideways where appropriate;
- `upright`: keep typographic character units upright;
- `sideways`: set text as horizontal text and rotate it as a vertical
    line.

The final UI should use understandable names and provide previews. These
modes should not be confused with rotating the whole text object. [CSS
Writing Modes](https://www.w3.org/TR/css-writing-modes/)

## 3.5 Mixed Japanese, Latin and numerals

Mixed-script text may contain: - kanji; - hiragana; - katakana; - Latin
letters; - Arabic numerals; - punctuation; - symbols; - emoji or
pictographic characters.

The editor must preserve the original Unicode text and allow the layout
engine to handle runs with different scripts and orientation.

For vertical writing, provide a per-run or per-character orientation
override where needed. Do not rotate every Latin letter independently if
the intended design is a horizontal group of digits or a sideways Latin
word.

## 3.6 Tate-chu-yoko

*Tate-chu-yoko* is a horizontal group of characters placed within a
vertical line, commonly used for short numerals or abbreviations.

The editor should support: - automatic candidate grouping for short
digit runs; - manual enable/disable; - maximum run length; - horizontal
fit within the vertical line width; - scaling or tracking adjustment; -
per-run overrides.

Do not automatically turn every sequence of Latin letters into
tate-chu-yoko. Users need explicit control over the intended typographic
treatment.

## 3.7 Punctuation orientation

Japanese punctuation and brackets may have vertical presentation forms
or orientation rules. The system must use proper vertical-layout
behaviour rather than simply rotating ASCII punctuation.

Test: - `、` and `。`; - full-width parentheses and brackets; - corner
brackets `「」` and `『』`; - prolonged sound mark `ー`; - ellipsis
`…`; - dash-like marks; - full-width question and exclamation marks.

Font coverage and shaping behaviour can affect the final appearance.
Provide font fallback diagnostics where a required glyph is absent.

## 3.8 Ruby and furigana

Ruby is annotation text positioned alongside or above a base text run.
It is common in Japanese publishing but is not clearly present in the
supplied eli_lab references.

Treat ruby as a supported future capability rather than a core first
milestone.

The data model should eventually support: - base text; - ruby text; -
association between base and annotation; - placement rules for
horizontal and vertical writing; - size ratio; - offset; - alignment; -
collision/overlap handling.

Do not emulate ruby by placing unrelated tiny text objects beside a
title if a structured annotation is intended.

------------------------------------------------------------------------

# 4. Japanese line breaking and kinsoku

## 4.1 Why generic wrapping is insufficient

A generic wrap algorithm may break a Japanese line at a visually or
linguistically inappropriate point. Japanese layout has constraints
concerning punctuation and small kana, and different editorial contexts
may use stricter or looser line-breaking policies.

Unicode UAX #14 defines a default line-breaking algorithm with character
classes and permits tailoring. JLReq describes Japanese text-layout
requirements, including composition and page design. The editor should
use these references as the foundation for its Japanese layout
behaviour. [UAX #14](https://unicode.org/reports/tr14/)
[JLReq](https://w3c.github.io/jlreq/?lang=en)

## 4.2 Line-break modes

Expose at least:

- **Strict:** stricter kinsoku handling for formal or carefully
    composed text.
- **Normal:** general Japanese document behaviour.
- **Loose:** more permissive wrapping for short display lines where
    space is limited.

The exact rule profile must be documented and tested. These labels
should not be a vague stylistic slider; they select distinct
line-breaking policies.

## 4.3 Kinsoku processing

At a minimum, handle the following categories: - prohibited line-start
punctuation; - prohibited line-end punctuation; - small kana
restrictions; - prolonged sound mark behaviour; - opening and closing
brackets; - iteration marks and combining marks where applicable; -
non-breaking combinations and user-defined no-break spans.

The editor should maintain a line-break engine separate from the
text-box rendering code. This makes it possible to improve the rule set
without rewriting the inspector.

## 4.4 User-authored line breaks

The user must be able to insert explicit line breaks. The layout engine
should preserve them unless the selected fit policy explicitly allows
reflow.

Support: - hard line break; - paragraph break; - no-break span; -
keep-with-next; - keep-together; - line-break opportunity override.

For a title, user-authored line breaks are often part of the design.
Automatic reflow must not silently remove them.

## 4.5 Line fitting and punctuation compression

Japanese line composition may require adjustments around punctuation or
to fit a line. The editor should offer controlled options for: -
punctuation compression; - inter-character spacing adjustment; -
line-end fit; - tracking adjustment; - prohibition rules.

These should be bounded and visible. The system should not arbitrarily
squeeze glyphs until the line fits.

## 4.6 Overflow behaviour

Text boxes should expose: - overflow visible; - clip; - wrap; - expand
bounds; - shrink-to-fit (explicit opt-in); - truncate with an explicit
ellipsis or custom ending.

For titles and annotations, default to visible overflow or warning
rather than silently shrinking the text.

------------------------------------------------------------------------

# 5. Text shaping, glyphs and metrics

## 5.1 Character codes are not glyphs

The stored text is Unicode text. Rendering requires selecting glyphs
from fonts and placing them according to script, language, writing
direction and font features.

A shaping engine may transform a sequence of Unicode code points into
glyph IDs and positions. HarfBuzz describes this process and returns
glyph information and positions such as advances and offsets. [HarfBuzz
shaping concepts](https://harfbuzz.github.io/shaping-concepts.html)
[HarfBuzz positioning
output](https://harfbuzz.github.io/shaping-and-shape-plans.html)

This distinction matters for: - combining marks; - ligatures; -
script-specific substitutions; - vertical glyph forms; - mixed-script
runs; - font fallback; - precise animation.

## 5.2 Text layout pipeline

Recommended logical pipeline:

``` text
Unicode Text
    |
    v
Paragraph / Span Parsing
    |
    v
Script and Direction Analysis
    |
    v
Font Resolution and Fallback
    |
    v
Text Shaping
    |
    v
Line-Break Analysis
    |
    v
Line / Column Layout
    |
    v
Glyph Positioning
    |
    v
Text Box and Alignment
    |
    v
Glyph Rendering
    |
    v
Material / Stroke / Shadow
    |
    v
Object Transform and Compositing
```

The exact order of shaping and line-break analysis may be coordinated or
iterated by the layout engine, but the logical responsibilities must
remain separated.

## 5.3 Grapheme clusters and animation

A visible user-perceived character may contain more than one Unicode
code point. The editor must not blindly animate one code point at a
time.

Use grapheme-cluster-aware segmentation for user-facing character
operations. Where shaping creates glyph clusters, preserve the mapping
back to the source text.

This is necessary for: - per-character reveals; - selection; -
deletion; - text cursor movement; - character spacing; - ruby
associations; - lyric timing.

## 5.4 Glyph advances and offsets

A layout engine must use font metrics and shaping positions rather than
assume every glyph has identical dimensions.

For each shaped glyph or cluster, the renderer needs: - glyph
identity; - source text range/cluster mapping; - advance; - x/y
offset; - baseline position; - orientation; - font instance; -
colour/style span.

For vertical text, vertical advances and offsets are relevant.
HarfBuzz's shaping model includes x/y advances and offsets, which can be
used by a custom glyph renderer. [HarfBuzz shaping and
positions](https://harfbuzz.github.io/shaping-and-shape-plans.html)

## 5.5 Browser-native rendering versus custom shaping

For a local browser-native editor, CSS writing modes and the browser's
shaping stack can cover much of the required text rendering. This is
likely the most practical initial path.

However, the editor must test: - browser-specific vertical
punctuation; - fallback font behaviour; - export capture; - text
measurement consistency; - text animations; - font loading; -
high-resolution rendering.

A custom glyph renderer using a shaping engine may be considered if the
browser renderer cannot provide the required deterministic layout or if
glyph-level animation and outline export demand more control.

Do not build a custom shaping engine from scratch. Use an established
shaping implementation if that level of control becomes necessary.

------------------------------------------------------------------------

# 6. Font management and typography assets

## 6.1 Fonts are project dependencies

A project can render differently if a font is unavailable or silently
substituted. Font identity must therefore be part of project dependency
management.

A font reference should include: - family name; - style; - weight; -
stretch; - source asset or system-font reference; - variable axes where
applicable; - font version/metadata where available; - optional
PostScript name; - fallback chain; - licensing note supplied by the
user.

## 6.2 System fonts and imported fonts

Support: - installed system fonts; - imported font assets where
technically and legally appropriate; - project-local font references; -
font collections if supported by the runtime; - fallback fonts.

The editor must not assume an imported font can be redistributed with a
project. Font licensing is separate from the ability to load a local
font for the user's own work.

## 6.3 Font licensing

The editor should: - preserve license metadata when supplied; - make the
user responsible for confirming redistribution rights; - avoid embedding
fonts in exported project packages unless permitted; - offer a
dependency report; - support outlining or rasterizing a final text asset
when an export workflow requires portability and the user has the right
to do so.

Converting text to outlines should be an explicit operation, not an
automatic save/export side effect.

## 6.4 Font fallback

Fallback should be predictable and inspectable.

When a glyph is missing: - identify the missing code point or cluster; -
report the font used as fallback; - preserve the requested font
setting; - avoid silently replacing the entire text block; - provide a
way to choose a fallback font for Japanese glyphs separately from Latin
glyphs.

Mixed Japanese and Latin content may resolve to multiple fonts. The
inspector should make that understandable.

## 6.5 Font loading lifecycle

For web-native rendering: 1. register the font source; 2. wait for font
load; 3. measure and shape the text; 4. invalidate text-layout caches;
5. repaint; 6. verify export uses the same loaded font.

Do not capture a preview or final render before required fonts are
ready. A font-load failure should be shown as a project warning.

## 6.6 Font metadata and variable fonts

Where supported, preserve: - weight; - width/stretch; - slant; - optical
size; - custom variable axes.

Variable axes should be exposed in advanced controls only when the
selected font provides them. Do not show inactive controls for static
fonts.

------------------------------------------------------------------------

# 7. Typography object schema

## 7.1 Common text object structure

A text object should store semantic text content separately from visual
style and layout.

Conceptual structure:

``` json
{
  "id": "text_...",
  "type": "annotation-text",
  "name": "Left annotation",
  "content": {
    "text": "帰り道ひとり",
    "language": "ja",
    "spans": []
  },
  "layout": {
    "writingMode": "vertical-rl",
    "textOrientation": "mixed",
    "lineBreakMode": "normal",
    "wrap": "none",
    "alignment": "start",
    "direction": "ltr"
  },
  "font": {
    "family": "Project Font",
    "weight": 700,
    "size": 44,
    "fallback": []
  },
  "spacing": {
    "character": 0,
    "line": 1,
    "paragraph": 0
  },
  "appearance": {
    "fill": "#D94B4E",
    "stroke": null,
    "opacity": 1
  },
  "bounds": {
    "x": 0,
    "y": 0,
    "width": 100,
    "height": 420
  }
}
```

This is illustrative, not a final schema. The implementation should use
the project object conventions defined in Chapter 02.

## 7.2 Content model

The content model should preserve: - original Unicode string; - language
tag; - writing-system/script metadata where needed; - paragraph
boundaries; - explicit line breaks; - styled spans; - no-break spans; -
optional ruby annotations; - optional source text mapping for imported
or timed content.

Do not store the visible glyph sequence as the only form of the text.
The original text remains the editable source.

## 7.3 Span model

A span can override: - font family; - weight; - style; - size; -
colour; - tracking; - baseline offset; - text orientation; -
decoration; - material/effect reference; - animation group.

Span ranges should be robust under edits. If the user inserts text
before a styled span, the range must update according to a documented
text-editing model.

## 7.4 Layout model

The layout object should include: - writing mode; - text orientation; -
text direction; - line-break mode; - wrapping; - alignment; - vertical
alignment; - column/line spacing; - text box dimensions; - overflow
mode; - indentation; - margins/padding; - optional baseline grid.

## 7.5 Appearance model

The appearance object should include: - fill; - stroke; - stroke
width; - opacity; - blend mode; - optional material reference; -
optional shadow; - optional background shape; - optional clipping/mask.

Text appearance should use the same compositing and material system as
other native objects, but it should have sensible defaults that protect
legibility.

------------------------------------------------------------------------

# 8. Text measurement, bounds and layout

## 8.1 Required bounds

Text objects should expose: - content bounds; - line/column bounds; -
glyph ink bounds; - selection bounds; - visual bounds after
stroke/effects; - transformed world bounds.

These are not identical. A font's line box may be larger than the
visible ink. The selection box may include padding. A stroke may extend
beyond the glyph path.

## 8.2 Intrinsic and fixed boxes

Support two primary layout models:

**Auto-sized text** - bounds derive from content and font metrics; -
useful for short annotations and metadata.

**Fixed text box** - bounds are authored; - wrapping and overflow rules
apply; - useful for paragraphs, captions and page text.

Switching between these modes should preserve the visible text position
as much as possible.

## 8.3 Alignment

Horizontal text: - start; - centre; - end; - justify, where appropriate.

Vertical text: - top/start; - centre; - bottom/end; - column
alignment; - line/column distribution where appropriate.

Avoid using left/right labels where start/end is more semantically
correct for mixed writing directions.

## 8.4 Baseline and optical alignment

Mathematical alignment is not always visually balanced. The editor
should support small manual offsets for: - baseline; - text block; -
individual glyph or cluster; - text relative to a frame; - text relative
to an illustration.

Do not automatically centre every vertical annotation in its bounding
box. The intended composition may align it to the top or to a nearby
frame edge.

## 8.5 Optical margin and punctuation

For editorial page layouts, consider optional hanging punctuation or
optical margin alignment. This should be a deliberate typography feature
and should not modify the stored text.

For short title compositions, manual adjustment may remain preferable to
complex automatic optical alignment.

## 8.6 Baseline grid

A page composition may optionally use a baseline or character grid. This
is useful for orderly editorial layouts, but should not force a grid
onto expressive title cards or technical annotations.

Support: - grid origin; - grid step; - snap; - visible guide; -
per-object opt-in.

------------------------------------------------------------------------

# 9. Typography styles and visual roles

## 9.1 Editorial Japanese

Purpose: - titles; - section headings; - printed page text; - strong
captions.

Characteristics: - deliberate hierarchy; - controlled spacing; - clear
relation to margins; - readable glyph forms; - little or selective
distress.

## 9.2 Technical annotation

Purpose: - vertical phrases; - labels beside a frame; - small technical
notes.

Characteristics: - independent position; - narrow text box where
vertical; - controlled colour accent; - compact scale; - minimal
decoration; - optional adjacent calibration marks.

## 9.3 Metadata

Purpose: - small supporting information; - measurements; - tiny
labels; - source or archive notation.

Characteristics: - low visual priority; - restrained opacity; - careful
spacing; - consistent alignment; - should not compete with the subject.

## 9.4 Stamped or printed title

Purpose: - large title cards; - project titles; - editorial identity.

Characteristics: - strong weight; - clear shape; - optional ink
texture; - optional slightly irregular density; - careful negative
space.

The stamped appearance should be created through the material system
where possible, not by choosing a font that merely looks distressed.

## 9.5 Hand-lettered artwork

Purpose: - unique lettering that is part of an illustration or physical
source.

Characteristics: - exact source artwork; - preserve irregularity; - use
`LetteringArtwork`; - optional editable transcription for
accessibility/search; - do not substitute generic type for the original
artwork.

## 9.6 Subtitle typography

Purpose: - lyrics, spoken text and translation.

Characteristics: - high contrast; - clear reading size; - restrained
texture; - predictable placement; - safe-area compliance; - timing
precision.

Subtitles should not inherit distressed title styling by default.

------------------------------------------------------------------------

# 10. Layout and composition systems

## 10.1 Technical Archive annotation layout

A recommended vertical annotation assembly:

``` text
Composition
├── AnnotationText (vertical)
├── CalibrationTicks (beside annotation)
├── ArchiveFrame
│   ├── Footage
│   ├── Optional FrameMask
│   └── Optional TrackingGuide
└── Right-side CalibrationMarks
```

The annotation should be anchored to the composition edge or a layout
guide, not permanently tied to footage bounds. This allows the footage
to change without moving the text unexpectedly.

## 10.2 Title-card layout

A title card should support: - main title; - optional author/project
label; - optional phonetic reading or subtitle; - paper surface; -
border; - controlled negative space.

The text elements should remain separate objects. A small author line
should not be baked into the title's pixels.

## 10.3 Printed-page layout

A page text block should support: - page-local coordinates; - columns; -
vertical or horizontal writing; - paragraph spacing; - illustration
exclusions; - caption relationships; - text flow around images in a
later phase.

For the first implementation, manual positioning around illustrations is
acceptable. Full automatic text flow around arbitrary image shapes is
not required.

## 10.4 Side captions and marginalia

Marginalia may be: - vertical Japanese; - short English or Japanese
notes; - page-side labels; - a phrase aligned with the outer frame.

These should have their own text boxes and not be simulated through
raster artwork.

## 10.5 Responsive layout

When a composition changes aspect ratio, text adaptation should be
explicit:

- anchored to canvas edge;
- anchored to frame;
- anchored to page;
- anchored to subject;
- proportional position;
- fixed size;
- proportional size;
- reflow;
- manual.

A 4:3 vertical annotation should not automatically be stretched or
repositioned in an arbitrary way when adapting to 9:16.

------------------------------------------------------------------------

# 11. Japanese typography controls in the inspector

## 11.1 Basic controls

The default inspector should expose: - text content; - font family; -
size; - weight; - fill colour; - writing mode; - alignment; - character
spacing; - line/column spacing; - bounds; - opacity.

## 11.2 Japanese layout controls

When the text language or writing mode indicates Japanese, expose: -
vertical/horizontal mode; - vertical text orientation; - line-break
mode; - punctuation handling; - tate-chu-yoko; - manual line breaks; -
no-break spans; - column direction; - optional character-grid snap.

## 11.3 Advanced controls

Advanced controls may include: - font feature settings; - variable
axes; - glyph-level offsets; - baseline shift; - punctuation
compression; - optical alignment; - ruby; - per-run orientation; -
per-character animation grouping; - custom line-break overrides.

Do not overload the default inspector. Show advanced controls in a
clearly separated section.

## 11.4 Quick-edit modes

Provide focused controls for common tasks: - annotation editor; - title
editor; - subtitle editor; - metadata editor.

The same underlying text engine should power them. These modes are
tailored interfaces, not separate rendering systems.

------------------------------------------------------------------------

# 12. Text material integration

## 12.1 Non-destructive material stack

Text should support material treatments without losing its editable
content.

Recommended stages:

``` text
Unicode Text
    |
    v
Font Resolution / Shaping
    |
    v
Layout and Glyph Geometry
    |
    v
Fill / Stroke
    |
    v
Optional Ink or Print Treatment
    |
    v
Optional Texture Mask
    |
    v
Object Opacity / Blend
    |
    v
Composition
```

A browser-native renderer may rasterize text to an intermediate surface
for certain effects, but the original text object and its layout data
must remain intact.

## 12.2 Text-safe material defaults

Default recommendations: - subtitles: no aggressive grain, threshold or
ink spread; - metadata: subtle or no distress; - vertical annotations:
preserve stroke clarity; - printed titles: optional restrained ink
density variation; - scanned lettering artwork: material treatment may
be stronger because the source is already artwork.

## 12.3 Selective texture

Support: - whole text object; - selected span; - glyph/cluster mask; -
text fill only; - stroke only; - text background only; - group
containing text and associated border.

The effect panel should clarify which part is affected.

## 12.4 Outline and rasterization

Text can be: - rendered live; - converted to vector outlines; -
rasterized to a still image; - baked into a final export.

These are distinct operations.

The source text must remain available after outlining or rasterization
if the user chooses a duplicate/bake workflow. Provide: -
`Convert to Outlines`; - `Rasterize Copy`; - `Bake Appearance`; -
`Keep Editable Source`.

The default should preserve editable text.

------------------------------------------------------------------------

# 13. Subtitle and lyric system

## 13.1 Subtitle tracks

The editor should support multiple independent text tracks: -
original-language lyrics; - translated lyrics; - dialogue; -
commentary; - optional speaker labels.

Track identity, language and style should be stored separately from
individual subtitle events.

## 13.2 Subtitle event data

A subtitle event should include: - event ID; - track ID; - start time; -
end time; - text; - optional speaker; - optional style override; -
optional positioning override; - optional notes.

Do not encode timing by hard-coding animation keyframes on a generic
`AnnotationText` object. A subtitle event has a temporal data model.

## 13.3 Timing behaviour

Support: - exact start/end; - frame snapping; - split; - merge; - ripple
adjustment; - track offset; - duration adjustment; - overlap warning; -
gap visualization.

The event should be editable on a timeline and on the canvas.

## 13.4 Lyric layout

For lyrics: - preserve line breaks; - allow phrase grouping; - support
timed line reveals; - optionally support per-character or per-grapheme
timing; - support multiple language tracks; - permit a lyric to remain
on screen while the visual scene changes.

The editor should not assume a karaoke-style word-by-word reveal. Static
subtitles and lyric cards are valid modes.

## 13.5 Subtitle placement

Support: - bottom centre; - bottom left/right; - top centre; - custom
position; - safe-area relative placement; - page-local placement when
intentionally embedded in a printed page.

## 13.6 Subtitle styles

Recommended base styles: - clean white with outline/shadow; - restrained
monochrome; - printed-page caption; - custom project style.

The supplied frames use subtitles with strong legibility against
textured images. The editor should support outline or shadow controls,
but not force a heavy subtitle treatment onto every text object.

## 13.7 Export

Support: - burned-in subtitles; - separate subtitle file export where
the chosen format supports it; - language-specific tracks; -
preservation of timing; - optional translation track.

The editor should keep subtitle source events independent of the
rendered video.

------------------------------------------------------------------------

# 14. Typography animation

## 14.1 Animation philosophy

Typography animation should support the editorial rhythm of the video.
It should not turn every phrase into a kinetic typography demonstration.

Many eli_lab text elements should remain static. A reveal, fade or short
movement may be enough.

## 14.2 Animation levels

Support: - whole text object; - paragraph/block; - line/column; -
word/run; - grapheme cluster; - shaped glyph, where safe and meaningful.

For Japanese text, grapheme-aware grouping is generally safer than raw
code-point animation.

## 14.3 Core animation behaviours

### Fade

Opacity changes over time.

### Position reveal

Text block moves into place or is revealed through a mask.

### Type-on

Characters or grapheme clusters appear sequentially.

### Column reveal

Vertical columns appear or are uncovered in order.

### Line reveal

Text lines are revealed independently.

### Tracking/spacing change

Character spacing changes over time.

### Print appearance

Text opacity or ink density appears to develop, as if printed or
exposed.

### Signal interruption

A brief restrained displacement or visibility change.

### Hold

Text appears at a chosen time and remains static.

## 14.4 Reveal order

For horizontal Japanese: - left-to-right or right-to-left; -
line-by-line; - custom authored sequence.

For vertical Japanese: - top-to-bottom within a column; - columns
right-to-left or left-to-right; - custom authored sequence.

The reveal order must be based on the text layout, not merely the order
of Unicode code points.

## 14.5 Timing model

An animation should store: - target; - start time; - duration; -
start/end values; - easing; - grouping mode; - reveal order; -
stagger; - optional hold; - optional loop; - override state.

Per-character or per-cluster timing should be authorable through a
timing table or curve where required.

## 14.6 Avoid destructive glyph separation

Do not permanently split a text block into independent objects simply to
animate each character. Use a text animation model that references glyph
clusters from the current shaped layout.

If the text changes, the animation should be re-evaluated and invalid
mappings reported. The editor may offer a command to convert a text
animation into independent objects when the user wants manual control.

## 14.7 Animation and font loading

Text animation must not begin with fallback glyphs and then jump when
the intended font loads. Font readiness is a prerequisite for stable
glyph animation.

------------------------------------------------------------------------

# 15. Accessibility, readability and editorial safety

## 15.1 Readability is contextual

The visual language uses small technical text and distressed surfaces,
but intentional ambiguity should not make all important content
unreadable.

Prioritize: - primary titles; - lyrics and subtitles; - essential
credits; - necessary metadata; - important annotation text.

## 15.2 Contrast checks

Provide optional contrast preview or warnings for text over footage and
paper textures.

The tool should not automatically change the art direction. It should
identify possible problems and offer: - outline; - shadow; - backing
shape; - background patch; - opacity/colour adjustment; - alternate
placement.

## 15.3 Safe-area guides

Provide: - subtitle safe area; - title safe area; - general action-safe
guide; - custom margins.

These are guides and should not render unless explicitly enabled.

## 15.4 Language metadata

Store language tags for text and subtitle tracks. This supports: -
correct shaping; - font fallback; - subtitle export; - project
organization; - future localization.

## 15.5 Searchable text

Text objects should remain searchable within the project. Imported
lettering artwork may include optional transcription metadata for search
and accessibility, but the transcription must not be treated as the
original visual lettering.

------------------------------------------------------------------------

# 16. Responsive typography and aspect-ratio adaptation

## 16.1 Text adaptation modes

Each text object should choose one of these policies:

- **Fixed size:** text size remains the same in output pixels.
- **Proportional size:** size scales with a chosen composition
    dimension.
- **Fixed box:** box dimensions remain relative to the canvas.
- **Anchored:** object position follows a named anchor.
- **Reflow:** text recomputes layout inside a new box.
- **Manual:** preserve values and request user review.

## 16.2 Vertical annotation adaptation

A vertical annotation should usually preserve: - writing mode; - column
width; - character order; - type size policy; - edge anchor; - offset
from the main frame.

When adapting to a new canvas, the editor should not automatically
rotate it or convert it into horizontal text.

## 16.3 Title adaptation

A title may: - remain a fixed size; - scale proportionally; - reflow to
a new line arrangement; - preserve manual line breaks; - be manually
repositioned.

Automatic line reflow should not be enabled silently for title cards.

## 16.4 Subtitle adaptation

Subtitle tracks should preserve event timing while adapting placement
and size to the output profile. The editor should show a separate
preview for each target aspect ratio.

## 16.5 Multi-profile composition

A composition may have multiple output profiles. Text can share one
source object but require per-profile overrides for: - position; -
scale; - line breaks; - font size; - safe-area placement.

Keep profile-specific overrides visible and serializable. Do not create
invisible duplicates.

------------------------------------------------------------------------

# 17. Typography presets and style library

## 17.1 Style preset versus font

A style preset is not just a font name. It contains a role-specific set
of choices.

A typography style may include: - font family; - weight; - size; -
tracking; - line height; - writing mode; - orientation; - colour; -
stroke; - alignment; - line-break policy; - optional material treatment.

## 17.2 Suggested style families

### `Annotation / Red Vertical`

- vertical Japanese;
- red accent;
- strong but not oversized glyphs;
- narrow text box;
- independent left-edge placement;
- restrained or no texture by default.

### `Metadata / Technical`

- small type;
- subdued white/grey;
- compact line spacing;
- optional horizontal or vertical mode;
- low visual priority.

### `Title / Printed`

- large editorial title;
- Japanese or Latin content;
- strong hierarchy;
- optional ink/print treatment;
- paper-aware placement.

### `Caption / Page`

- page-local text;
- controlled margins;
- readable size;
- optional vertical or horizontal layout.

### `Subtitle / Clean`

- high legibility;
- safe-area positioning;
- optional outline/shadow;
- no aggressive distress by default.

### `Dedication / Minimal`

- restrained English or Japanese line;
- generous negative space;
- subtle contrast;
- suitable for closing cards.

## 17.3 Preset instantiation

Applying a typography preset should set style properties on an editable
text object. It should not convert the text to artwork.

## 17.4 Style inheritance

A text object may inherit a style and override selected properties. The
inspector should distinguish: - inherited values; - local overrides; -
reset-to-style action; - detach-style action.

------------------------------------------------------------------------

# 18. Testing and verification

## 18.1 Japanese test corpus

Maintain text fixtures containing: - hiragana; - katakana; - kanji; -
full-width punctuation; - parentheses and corner brackets; - prolonged
sound marks; - small kana; - Latin words; - Arabic numerals; -
mixed-script runs; - emoji or symbols as fallback tests; - explicit line
breaks; - no-break spans.

Use representative short phrases from the supplied reference material
only where transcription is clear. Do not invent or normalize the source
text during a visual comparison.

## 18.2 Vertical layout tests

Verify: - column progression; - punctuation orientation; - mixed Latin
orientation; - tate-chu-yoko; - glyph fallback; - line/column spacing; -
clipping; - alignment; - object rotation separate from writing mode.

## 18.3 Kinsoku tests

Test lines containing: - opening punctuation at a possible line end; -
closing punctuation at a possible line start; - small kana; - prolonged
sound mark; - mixed punctuation; - explicit line breaks; -
strict/normal/loose policies.

The test suite should document expected line-break outcomes. It should
not assume that all browsers or text engines have identical defaults
without verification.

## 18.4 Font tests

Test: - font available; - font missing; - one missing glyph; -
mixed-script fallback; - font loading after document open; -
variable-font axis; - font change invalidation; - export after font
load.

## 18.5 Layout and bounds tests

Test: - auto-sized text; - fixed text boxes; - overflow; - clipping; -
text with stroke; - text with shadow; - vertical text inside a page; -
text moved by parent transforms; - text adapted to 4:3, 16:9 and 9:16.

## 18.6 Animation tests

Test: - whole block fade; - horizontal type-on; - vertical column
reveal; - grapheme-aware reveal; - text edit after animation creation; -
font change after animation creation; - subtitle event timing; - export
at frame boundaries.

## 18.7 Visual regression set

Maintain these fixed examples: 1. red vertical annotation beside a
Technical Archive frame; 2. small white technical metadata around a
subject; 3. large Japanese title on warm paper; 4. Japanese page caption
beside an illustration; 5. clean lyric subtitle over textured footage;
6. mixed Japanese/Latin vertical annotation; 7. vertical text with
tate-chu-yoko; 8. printed title with restrained ink texture.

------------------------------------------------------------------------

# 19. Failure modes and corrective actions

  -----------------------------------------------------------------------
  Failure                 Likely cause            Correction
  ----------------------- ----------------------- -----------------------
  Vertical Japanese looks Horizontal layout       Use a true vertical
  like rotated text       rotated as one object   writing mode

  Punctuation is sideways Incorrect orientation   Use vertical text
  or misplaced            or missing font glyph   orientation and inspect
                                                  font coverage

  Lines start or end with Generic line wrapping   Use Japanese line-break
  unsuitable punctuation                          policies and kinsoku
                                                  handling

  Latin text appears      No per-run orientation  Support mixed, upright
  awkward in vertical     policy                  and sideways runs
  writing

  Numbers are too tall in No tate-chu-yoko        Add an explicit
  a vertical column                               tate-chu-yoko grouping
                                                  mode

  Text jumps after font   Layout measured before  Wait for font load and
  load                    fonts are ready         invalidate layout cache

  Text changes on another Font dependency is      Report font
  machine                 unresolved              dependencies and
                                                  fallback chain

  Subtitle looks like a   Shared style system     Use separate
  title card              without role            `SubtitleBlock`
                          distinction             defaults

  Texture makes text      Material applied        Apply text-safe
  unreadable              globally                defaults and
                                                  object-level effect
                                                  scope

  Animation reveals       Code-point-based        Use grapheme/shaping
  broken character pieces splitting               cluster-aware grouping

  Text shrinks            Automatic fit-to-box    Default to overflow
  unexpectedly            enabled                 warning and explicit
                                                  fitting

  Title changes when      Uncontrolled text       Use per-profile layout
  aspect ratio changes    reflow                  policies

Outlined text loses     Destructive conversion  Preserve source text or
  editability                                     create a duplicate
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 20. Implementation sequence

Implement in dependency order.

## T1 --- Text object and content model

Deliver: - native text object; - Unicode content; - spans; - language
metadata; - common transform and bounds; - serialization; - inspector
basics.

Acceptance: - text survives save/load; - content remains editable; -
object identity is stable; - source text is preserved.

## T2 --- Font registry and lifecycle

Deliver: - font references; - system/imported font resolution; -
fallback chain; - missing-font warnings; - font-loading readiness; -
cache invalidation.

Acceptance: - missing fonts are reported; - intended fonts are loaded
before measurement/export; - mixed-script fallback is inspectable.

## T3 --- Horizontal and vertical writing

Deliver: - horizontal layout; - vertical-rl; - vertical-lr; -
mixed/upright/sideways orientation; - independent object rotation; -
text bounds and alignment.

Acceptance: - Japanese vertical annotation works without rotating a
horizontal line; - mixed-script orientation is controllable; -
punctuation tests pass.

## T4 --- Japanese line breaking

Deliver: - strict/normal/loose policy; - kinsoku handling; - explicit
line breaks; - no-break spans; - overflow modes; - manual line-break
override.

Acceptance: - the Japanese test corpus produces documented expected
outcomes; - text does not silently shrink to fit.

## T5 --- Typography inspector and styles

Deliver: - typography role presets; - span formatting; - alignment; -
spacing; - style inheritance; - advanced typography controls.

Acceptance: - styles remain editable; - inherited and overridden values
are visible; - changing a style does not destroy content.

## T6 --- Printed material integration

Deliver: - text fill/stroke; - ink and print treatment; - per-span or
per-object effect scope; - editable source text; - optional
outline/rasterize copy operations.

Acceptance: - text can look printed without being flattened; - subtitles
can remain clean when the page is distressed.

## T7 --- Subtitle and lyric system

Deliver: - subtitle tracks; - timed events; - language metadata; -
timeline editing; - safe-area placement; - subtitle export where
supported.

Acceptance: - timing survives save/load; - multiple language tracks stay
separate; - subtitle styling is independent from static annotations.

## T8 --- Typography animation

Deliver: - block/line/column reveal; - grapheme-aware type-on; - fade
and position; - spacing animation; - animation serialization.

Acceptance: - Japanese reveal order is correct; - text remains
editable; - animation updates safely after text edits.

## T9 --- Responsive typography and verification

Deliver: - aspect-ratio profiles; - font dependency report; - layout
regression corpus; - preview/export verification; - missing glyph
reporting.

Acceptance: - typography adapts without unintended stretching; - 4:3,
16:9 and 9:16 profiles are reviewable; - output is consistent with the
preview.

------------------------------------------------------------------------

# 21. Chapter 04 acceptance contract

### Content and object model

- [ ] Text content is stored as Unicode and remains editable.
- [ ] Annotation, title, metadata, page text, caption and subtitle
    roles are distinct.
- [ ] Lettering artwork can be imported without pretending it is
    editable text.
- [ ] Spans and language metadata are serialized.

### Japanese layout

- [ ] Horizontal writing works.
- [ ] Vertical-rl and vertical-lr work.
- [ ] Vertical text is not implemented as a rotated horizontal line.
- [ ] Mixed-script orientation is supported.
- [ ] Punctuation orientation is tested.
- [ ] Tate-chu-yoko is controllable.
- [ ] Strict/normal/loose line-break modes are present.
- [ ] Kinsoku constraints are tested.
- [ ] Explicit line breaks and no-break spans are preserved.

### Fonts and shaping

- [ ] Font references are project dependencies.
- [ ] Missing fonts and glyphs are reported.
- [ ] Fallback is predictable and inspectable.
- [ ] Text layout waits for font loading.
- [ ] Glyph metrics and shaping are used rather than assumed fixed
    character widths.
- [ ] Grapheme-aware operations are available.

### Appearance

- [ ] Text supports fill and stroke.
- [ ] Print treatment is non-destructive.
- [ ] Material scope can be limited to selected text objects or spans.
- [ ] Subtitle-safe defaults exist.
- [ ] Editable source survives outlining or rasterization through a
    copy/bake workflow.

### Timing and animation

- [ ] Subtitle events have their own timing model.
- [ ] Multiple language tracks remain independent.
- [ ] Vertical and horizontal reveal order is supported.
- [ ] Per-character animation uses grapheme/shaping-aware groups.
- [ ] Animation survives save/load and text editing.

### Responsive layout

- [ ] Text can anchor to page, frame, subject or canvas.
- [ ] Fixed and proportional size policies are explicit.
- [ ] Per-profile line-break/position overrides are supported.
- [ ] 4:3, 16:9 and 9:16 layouts can be reviewed independently.

------------------------------------------------------------------------

# 22. Chapter 04 summary and handoff to Chapter 05

The eli_lab typography system should treat text as structured content, a
layout result and a visual object at the same time.

The most important requirements are:

1. Japanese vertical writing must be genuine vertical typesetting, not
    rotated horizontal text.
2. Japanese line breaking must account for kinsoku and offer strict,
    normal and loose policies.
3. Font selection, shaping, fallback and loading must be explicit and
    testable.
4. Text roles must remain distinct: annotation, title, metadata, page
    text, caption, subtitle and imported lettering artwork.
5. Text material treatment must remain non-destructive and scoped.
6. Subtitle timing must have its own data model.
7. Text animation must operate on layout-aware clusters rather than
    blindly splitting Unicode code points.
8. Aspect-ratio adaptation must preserve editorial intent.

The next chapter should define the temporal system that animates these
objects and connects them to music:

- keyframe and interpolation architecture;
- object-level motion behaviours;
- slow zoom and framing shifts;
- page and frame transitions;
- waveform and audio-analysis inputs;
- envelope following and frequency-band mapping;
- trigger/onset events;
- deterministic procedural motion;
- animation layers and property precedence;
- timeline authoring;
- preview, synchronization and render tests.

**Chapter 05 --- Animation, Motion Curves and Audio Reactivity.**

------------------------------------------------------------------------

# Appendix A. External references and implementation reading

The following references inform the Japanese layout and shaping
requirements.

1. **W3C --- Requirements for Japanese Text Layout (JLReq)**\
    <https://w3c.github.io/jlreq/?lang=en\>
    Use for Japanese page composition, character arrangement,
    punctuation, headings, illustrations and broader layout
    requirements.

2. **W3C --- CSS Writing Modes**\
    <https://www.w3.org/TR/css-writing-modes/\>
    Use for the distinction between horizontal and vertical block flow
    and for text orientation behaviour.

3. **Unicode --- UAX #14: Unicode Line Breaking Algorithm**\
    <https://unicode.org/reports/tr14/\>
    Use as the baseline line-break model, with Japanese tailoring where
    required.

4. **HarfBuzz --- What is HarfBuzz?**\
    <https://harfbuzz.github.io/what-is-harfbuzz.html\>
    Use to understand shaping as the process of selecting and
    positioning glyphs from Unicode text and font data.

5. **HarfBuzz --- Shaping concepts**\
    <https://harfbuzz.github.io/shaping-concepts.html\>
    Use to understand script-specific shaping and the relationship
    between input character sequences and output glyphs.

6. **HarfBuzz --- Shaping and shape plans**\
    <https://harfbuzz.github.io/shaping-and-shape-plans.html\>
    Use for glyph positions, advances, offsets and mapping between
    source text and shaped output.

These sources describe general platform and text-layout behaviour. The
editor's own tests remain authoritative for the actual supported output
path, browser runtime and export implementation.
