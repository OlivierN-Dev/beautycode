# Slop tells

The defaults an AI reaches for when nobody decides. **Detection only**: read by `critic` and the design lint, never by the agents that build. Version 2026.1 — review the list every release; the reasoning stays, the entries move.

## How the list is used

- **A pattern counts** when it is seen on the screen, it applies to the screen's surface mode (`Applies to`), and `DESIGN.md` or `DECISIONS.md` does not justify it.
- **The count sets the Distinctiveness axis:** 0 → 4, 1 → 3, 2 → 2, 3–4 → 1, 5 or more → 0.
- **Hard bans (⛔) fail gate G4 alone**, on the surfaces listed, unless explicitly justified.
- Invented figures, logos and testimonials are not listed here: they are content, handled by the Content rules and the honesty checks.

Surfaces: **P** persuade · **O** operate · **R** read · **E** experience.

## Colour

| ID | Pattern | Applies to | Detect (fail example) | Pass example |
| --- | --- | --- | --- | --- |
| C01 | Default purple or indigo accent or gradient | P O R E | `from-indigo-500 to-purple-500`, `#6366f1`, `#a855f7` | Accent token chosen and justified in `DESIGN.md` |
| C02 ⛔ | Gradient text | P O R E | `bg-clip-text text-transparent` | Solid text colour, emphasis by weight |
| C03 | Gradient atmosphere: near-black page, radial glow, tinted cards | P O E | `radial-gradient` page backgrounds, many gradient surfaces | Flat surfaces from the palette |
| C04 | Dark theme by default, not by usage scene | P O R E | dark page with no usage-scene reason in `DESIGN.md` | Theme chosen from who, where and the ambient light |
| C05 | Coloured glow shadows | P O R E | saturated `box-shadow`, blur ≥ 15px, zero offset | Neutral shadow with offset, or none |
| C06 | Warm "cozy" default: cream or beige with amber and a serif | P O R E | `bg-[#fdf6ec]`, `stone-*` / `amber-*` on beige | Neutral base + one warm accent chosen for a reason |
| C07 | Stock semantic rainbow boxes | O R | `bg-*-50 text-*-600` status boxes in every colour | Semantic role tokens, state carried by words first |
| C08 | Grey text on a coloured surface | P O R E | `text-gray-*` on a tinted background | Muted text derived from the surface hue |
| C09 | One-hue palette | P O R E | every colour token in the same hue family | Dominant + accent from different families |

## Typography

| ID | Pattern | Applies to | Detect (fail example) | Pass example |
| --- | --- | --- | --- | --- |
| T01 | Default sans as the whole identity | P R E | Inter, Roboto, Arial, Open Sans, Lato, DM Sans, Plus Jakarta Sans, Manrope, system stack, with no reason in `DESIGN.md` | A face chosen for this product (a neutral sans is legitimate on Operate) |
| T02 | Trend face used as a default | P R E | Space Grotesk, Instrument Serif, Fraunces, Bricolage Grotesque, Sora, Syne, Geist, Young Serif, unjustified | A face justified by the product's world |
| T03 | Mixed hero: one word in serif italic, accent colour or gradient | P | `<em>` or `<span>` in another family or colour inside an h1 | One voice per headline |
| T04 | Serif as costume on a tool | O | Playfair, Lora, Cormorant on an Operate screen | Faces chosen for legibility at small sizes |
| T05 ⛔ | Eyebrow label above the main heading | P | `text-xs uppercase tracking-widest` right before the h1 or a section h2 | Heading stands alone; small uppercase labels are fine on Operate |
| T06 | Oversized full-sentence headline | P | `text-6xl font-extrabold` over 3–4 lines | Short display line, ≤ 6rem |
| T07 | Flat type scale | P O R E | many sizes between 14 and 18px, steps under 1.25× | Few sizes, steps ≥ 1.25× |
| T08 | Decorative marks | P R | highlighter swipes, strikethrough on nothing, sprinkled bold | Emphasis that means something |

## Layout

| ID | Pattern | Applies to | Detect (fail example) | Pass example |
| --- | --- | --- | --- | --- |
| L01 | Centred hero in a generic sans | P | centred h1 + subline + two buttons | Composition derived from the content |
| L02 | Identical icon-card grid as page structure | P | 3 or 6 equal cards: icon, title, one line | Sections with different shapes for different content |
| L03 | Ornamental numbering | P R | "01 02 03" or giant faint numerals on unordered content | Numbers only for real sequences |
| L04 | Filler FAQ accordion | P | generic questions at the bottom of the page | Real questions from the brief, or none |
| L05 ⛔ | Card inside a card | P O R E | nested bordered or shadowed boxes | Spacing and hairline dividers inside one surface |
| L06 | Uniform spacing | P O R E | `gap-4 p-4 space-y-4` everywhere | Tight within groups, real jumps between them |
| L07 | Badge and pill spam | P O R E | "New", "Beta", "Popular" without a real status | Badges only for real status |
| L08 | KPI-tile grid as the default dashboard | O | big number + label tiles as the first thing on every dashboard | Layout from the user's jobs |
| L09 | Decorative charts | P O | sparklines and rings with no real data behind them | Charts only for real data |

## Components and effects

| ID | Pattern | Applies to | Detect (fail example) | Pass example |
| --- | --- | --- | --- | --- |
| K01 | Coloured stripe on a card edge | P O R E | `border-l-4` + tinted background | State carried by text and icon |
| K02 | Decorative glassmorphism | P O R E | `backdrop-blur bg-white/10 border-white/20` with nothing beneath | Solid surfaces |
| K03 | Pulsing dot without live state | P O R E | `animate-ping` on static content | Motion only for real live status |
| K04 | Icon in a tinted tile above every heading | P | `rounded-xl bg-*-100` wrapping an icon, repeated | Icons only where they help recognition |
| K05 ⛔ | Emoji or Unicode glyphs as icons | P O R E | emoji in nav, buttons, bullets | One real icon set |
| K06 | Maxed or mixed radii | P O R E | 4, 12, 24 and 9999px on one page; pills on cards | One radius scale from the tokens |
| K07 | Non-concentric nested corners | P O R E | same radius on outer and inner box | inner = outer − gap |
| K08 | Border vanishing at the corners | P O R E | `overflow-hidden rounded-*` clipping a bordered child | Border and radius on the same element |
| K09 | Ghost card: border + wide soft shadow | P E | both on the same element, shadow blur ≥ 24px | Border or shadow, not both (soft shadows are fine on Operate) |
| K10 | Huge or tinted shadows | P O R E | `0 40px 120px`, coloured shadows | Small neutral shadows from the tokens |
| K11 | AI-drawn mascot, doodle or blob | P E | placeholder SVG shapes as illustration | Real imagery, or none |

## Motion

| ID | Pattern | Applies to | Detect (fail example) | Pass example |
| --- | --- | --- | --- | --- |
| M01 | Springy hover | P O R E | `hover:scale-105`, `hover:-translate-y-1`, overshoot easing | Colour, border or shadow change |
| M02 | `transition: all` | P O R E | `transition-all` | Named properties: transform, opacity, colour |
| M03 | Motion without purpose | P O R E | autoplay loops, wiggling icons, the same entrance on every section | One authored moment per page |

## Words

| ID | Pattern | Applies to | Detect (fail example) | Pass example |
| --- | --- | --- | --- | --- |
| W01 | Formula constructions | P R | "It's not just X, it's Y", "Say goodbye to…", punchy triads | Plain sentences with concrete nouns |
| W02 | Buzzwords | P O R E | streamline, empower, supercharge, seamless, world-class, unlock | The product's own vocabulary |
| W03 | Em-dash overuse | P R | more than two per page | Full stops and commas |
| W04 | Emoji in headings, buttons, bullets | P O R E | 🚀 in an h2 | Words |
| W05 | Redundant helper text | O | label, hint and helper repeating each other | One clear label, help only when needed |
| W06 | Vague action labels | P O R E | "Get started", "Learn more", "Continue" where a specific verb exists | "Create invoice", "Save API key" |
| W07 ⛔ | Placeholder text | P O R E | lorem ipsum, "Your title here" | Realistic copy in the product's domain |

## Condensed

C01 purple/indigo default · C02⛔ gradient text · C03 gradient atmosphere · C04 dark by default · C05 coloured glow · C06 cream-amber-serif default · C07 rainbow status boxes · C08 grey on colour · C09 one-hue palette · T01 default sans (P R E) · T02 trend face · T03 mixed hero (P) · T04 serif costume (O) · T05⛔ eyebrow (P) · T06 oversized headline (P) · T07 flat scale · T08 decorative marks · L01 centred hero (P) · L02 icon-card grid (P) · L03 ornamental numbers · L04 filler FAQ (P) · L05⛔ nested cards · L06 uniform spacing · L07 badge spam · L08 KPI tiles (O) · L09 decorative charts · K01 edge stripe · K02 glass · K03 pulsing dot · K04 icon tiles (P) · K05⛔ emoji icons · K06 mixed radii · K07 non-concentric · K08 vanishing border · K09 ghost card (P E) · K10 huge shadows · K11 blob art (P E) · M01 springy hover · M02 transition-all · M03 purposeless motion · W01 formulas · W02 buzzwords · W03 em-dashes · W04 emoji in text · W05 redundant help (O) · W06 vague labels · W07⛔ placeholder text

---

Distilled, in our own words, from frontend-craft (nattergabriel), Impeccable (pbakaus, Apache-2.0) and No Slop UI (LeoStehlik, MIT).
