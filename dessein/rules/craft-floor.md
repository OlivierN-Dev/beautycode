# Craft floor

The minimum quality bar for every interface Dessein ships. It sets the mechanics; it never chooses the direction.

- **Read by:** `ui-builder` (to build), `critic` (to judge). **Checked by:** design lint, `measure`, `a11y_audit`, `render`, `perf_audit`, `reviewer`.
- **Overrides:** a brief or a logged decision that pins an aesthetic, a font or a palette overrides any rule here **except** those marked `Floor: yes`. Floor rules are never lowered.
- **Gates:** a failed floor rule checked by `measure` or `a11y_audit` fails gate G1. A failed floor rule checked by `critic` or `reviewer` is a critical issue. Other rules produce issues of the severity the checker assigns.
- **Large text** below means ≥ 24px regular or ≥ 18.66px bold.

Format: see `FORMAT.md`. Cite as `craft TYPE-01`.

---

## Surfaces

### SURF-01 · Classify the surface
Every screen has a surface mode: persuade, operate, read or experience.
- **Check:** spec — the screen's entry in `SCREENS.md` has a `mode` before any build; `state.json` carries it.
- **Pass:** `mode: operate` on the settings screen
- **Fail:** a screen with no mode

### SURF-02 · Ambition matches the surface
Operate, read and experience screens carry no marketing devices: no hero, no decorative sections, no promotional copy.
- **Check:** critic — on captures of non-persuade screens.
- **Applies to:** operate, read, experience
- **Pass:** the dashboard opens on the user's own data
- **Fail:** the dashboard opens on a full-width hero with a slogan

---

## Typography

### TYPE-01 · Minimum text size
Running text is at least 16px; interface labels and dense data at least 14px; nothing below 14px.
- **Check:** measure — computed `font-size` of every visible text node, at every width.
- **Floor:** yes (G1)
- **Pass:** paragraphs at `var(--text-body)` = 16px, table cells at 14px
- **Fail:** captions or table text at 12px

### TYPE-02 · Inputs do not trigger zoom
Text inputs are at least 16px on widths below 768px.
- **Check:** measure — computed `font-size` of `input`, `textarea`, `select` at 375px.
- **Floor:** yes (G1)
- **Pass:** inputs at 16px on mobile
- **Fail:** inputs at 14px on mobile, iOS zooms on focus

### TYPE-03 · Line length
Paragraphs of running text are 45–75 characters wide.
- **Check:** measure — paragraph width ÷ average character width, at 1440px.
- **Applies to:** persuade, read, operate (running text only)
- **Pass:** `max-width: 65ch` on article paragraphs
- **Fail:** a paragraph spanning a 1200px container

### TYPE-04 · Line height
Running text has a line height of 1.4–1.65; headings 1.0–1.3.
- **Check:** measure — computed `line-height` ÷ `font-size`.
- **Pass:** body 1.55, h1 1.1
- **Fail:** body 1.2, h1 1.6

### TYPE-05 · A real type scale
Sizes come from the type scale tokens; adjacent heading steps are at least 1.25× apart; one screen uses at most 6 sizes.
- **Check:** lint (sizes outside tokens) and measure (count of distinct sizes, ratios between heading levels).
- **Pass:** 14 · 16 · 20 · 25 · 31 · 39
- **Fail:** 14 · 15 · 16 · 17 · 18 · 20 · 22 on one screen

### TYPE-06 · Display size
Display text never exceeds 6rem. On persuade screens, display is about 3× the body size.
- **Check:** measure — largest computed `font-size`.
- **Pass:** 48px display over 16px body
- **Fail:** a 128px headline

### TYPE-07 · Letter-spacing
Tracking is never tighter than −0.04em; running text tracking is at most 0.05em; uppercase is reserved for labels of a few words.
- **Check:** measure — computed `letter-spacing`; lint — `uppercase` on elements longer than 4 words.
- **Pass:** display at −0.02em, a 2-word uppercase label at 0.06em
- **Fail:** display at −0.08em, a full sentence in uppercase

### TYPE-08 · One voice per headline
A heading uses one family, one style and one solid colour. Emphasis comes from weight or line breaks.
- **Check:** lint — `h1`–`h3` containing elements with another `font-family`, `font-style`, colour or `background-clip`; critic on captures.
- **Pass:** a two-line h1 in one face
- **Fail:** an h1 with one word in italic serif and an accent colour

### TYPE-09 · Legible faces
Text faces have a generous x-height and distinguish I / l / 1 and 0 / O.
- **Check:** critic — from the type specimen in the direction and the captures.
- **Applies to:** operate, read (text faces)
- **Pass:** a text face where "Il1" and "0O" are distinct
- **Fail:** codes and IDs set in a face where "l" and "1" look alike

### TYPE-10 · Typographic details
Running text is left-aligned; quotes are curly; the ellipsis is one character; numbers compared in columns use `tabular-nums`.
- **Check:** lint — `text-align: justify|center` on paragraphs longer than 2 lines, straight quotes in copy, `...` in strings, numeric table columns without `tabular-nums`.
- **Pass:** `“Saved”`, `Loading…`, prices aligned in a column
- **Fail:** `"Saved"`, `Loading...`, prices jumping in width

### TYPE-11 · Chosen faces actually load
The faces in `tokens.json` are self-hosted and render; no silent fallback.
- **Check:** measure — `document.fonts` reports each family loaded; computed family on text nodes matches the tokens.
- **Pass:** the display face renders on first load
- **Fail:** the page renders in the system fallback because the font file 404s

---

## Colour

### COLR-01 · Colours from tokens
Every colour on screen comes from `tokens.json`.
- **Check:** lint and measure — colours not present in the exported tokens (gate G2).
- **Pass:** `color: var(--color-text-muted)`
- **Fail:** `color: #6b7280`

### COLR-02 · Dominant and accent
The palette has one dominant colour and one accent, plus neutrals and semantic roles. The accent marks what matters most, not everything.
- **Check:** measure — count of distinct non-neutral, non-semantic hues (≤ 2); critic — accent usage.
- **Pass:** neutrals, a deep green dominant, a single orange accent on primary actions
- **Fail:** five saturated hues spread evenly across the screen

### COLR-03 · Contrast
Text, including placeholders, reaches 4.5:1 against its real background; large text and interface components (borders of inputs, icons that carry meaning, focus indicators) reach 3:1.
- **Check:** measure and `a11y_audit` — computed pairs at every width and state; `palette_check` on tokens.
- **Floor:** yes (G1)
- **Pass:** muted text at 4.8:1, input border at 3.2:1
- **Fail:** placeholder at 2.9:1, input border at 1.6:1

### COLR-04 · Comfortable contrast on dark themes
On dark themes, running text aims for about 7:1.
- **Check:** measure — body text pairs on dark backgrounds.
- **Pass:** body at 8.2:1 on a dark surface
- **Fail:** mid-grey body at 4.6:1 on near-black, technically passing and tiring to read

### COLR-05 · Not by colour alone
Meaning carried by colour is also carried by text, an icon or a shape.
- **Check:** critic — on captures of states and charts; a11y_audit where detectable.
- **Floor:** yes
- **Pass:** an error field with a red border, an icon and a message
- **Fail:** required fields marked only by a red label

### COLR-06 · Semantic roles
Success, warning, error and info are tokens derived from the palette. State is carried by words and weight first, colour second.
- **Check:** lint — semantic role tokens exist in `tokens.json` and are the only source of state colours.
- **Pass:** `--color-error` derived from the palette, with the message "Card expired"
- **Fail:** stock red, amber and green boxes unrelated to the palette

### COLR-07 · Muted text on tinted surfaces
Secondary text on a coloured surface is derived from that surface's hue, not a plain grey.
- **Check:** measure — muted text on a non-neutral background; critic.
- **Pass:** muted text on a green panel is a dark desaturated green
- **Fail:** `#6b7280` grey on a green panel

### COLR-08 · Solid text
Text is a solid colour. Pure black on pure white is softened.
- **Check:** lint — gradient or transparent text fills; measure — `#000` text on `#fff`.
- **Pass:** near-black text on an off-white background
- **Fail:** gradient-filled heading

### COLR-09 · Theme chosen by usage scene
Light or dark is chosen from who uses the product, where and in which light, and the reason is written in `DESIGN.md`.
- **Check:** critic — `DESIGN.md` states the reason.
- **Pass:** "dark, because it is used at night in a control room"
- **Fail:** dark "because it is a developer tool"

### COLR-10 · Interactive states stand out
Hover, active and focus states differ visibly from the rest state, with more contrast, not less.
- **Check:** measure — computed styles in forced `:hover`, `:active`, `:focus-visible`.
- **Pass:** hovered row gets a darker surface
- **Fail:** hovered button becomes lighter and loses contrast

---

## Layout

### LAYT-01 · One dominant element
Each screen has one element that is unmistakably the most important.
- **Check:** critic (hierarchy axis).
- **Pass:** the invoice total and the "Pay" action dominate the payment screen
- **Fail:** five equally weighted blocks compete

### LAYT-02 · Grouping by proximity
Spacing inside a group is at least one scale step smaller than spacing between groups; headings have more space above than below.
- **Check:** measure — gaps between siblings and around headings; critic.
- **Pass:** 8px inside a field group, 32px between groups; 40px above a heading, 12px below
- **Fail:** 16px everywhere

### LAYT-03 · One surface per region
A region has one surface. No card inside a card; inner grouping uses spacing and hairline dividers.
- **Check:** measure — nested elements that both have a border or shadow and a background.
- **Pass:** a settings panel with sections separated by 1px dividers
- **Fail:** a bordered card containing bordered cards

### LAYT-04 · Matching orders
Reading order, DOM order, focus order and visual order match.
- **Check:** a11y_audit — keyboard walk order against element positions at each width.
- **Floor:** yes (G1)
- **Pass:** focus moves left to right, top to bottom
- **Fail:** CSS `order` moves the primary button first visually, last in focus order

### LAYT-05 · Breathing room
Page edge padding is at least 16px; padding inside filled or bordered containers at least 12px.
- **Check:** measure at 375px.
- **Pass:** 20px page gutters on mobile
- **Fail:** text touching the screen edge

### LAYT-06 · Reflow and zoom
Content reflows at 320px width without horizontal scrolling, and remains usable at 200% zoom.
- **Check:** render and measure at 320px — `scrollWidth ≤ clientWidth`; render at 200% zoom.
- **Floor:** yes (G1)
- **Applies to:** everything except content that needs two dimensions (maps, data tables, editors)
- **Pass:** columns stack at 320px
- **Fail:** a fixed 400px card forces horizontal scroll

### LAYT-07 · Content extremes
Layouts hold with short, average and very long content, and with empty, sparse and dense data.
- **Check:** render with the long-content fixture; measure — no overflow, no clipped text, no stray scrollbar.
- **Pass:** a 60-character name truncates with a tooltip
- **Fail:** a long name pushes the action button off screen

### LAYT-08 · Tested widths
Each screen is rendered at 375, 768 and 1440px, and checked at 2560px for a respected maximum width.
- **Check:** render.
- **Pass:** content capped at its max width on a 2560px screen
- **Fail:** lines stretching across 2560px

---

## Components and surfaces

### COMP-01 · Decoration carries meaning
Every icon, badge, glow, divider or callout means something. What means nothing is removed.
- **Check:** critic (restraint axis).
- **Pass:** a badge showing a real status
- **Fail:** a "New" badge on a feature that is not new

### COMP-02 · One radius scale
Radii come from one scale: cards at most 16px (8–12px on operate screens), controls 6–10px, full pills only for small controls such as tags.
- **Check:** lint and measure — radii outside the scale or above the limits.
- **Pass:** cards 12px, buttons 8px, tags 999px
- **Fail:** cards 24px, buttons as full pills, inputs 4px on one screen

### COMP-03 · Concentric corners
A nested rounded element has inner radius = outer radius − the gap between them.
- **Check:** measure — nested rounded elements.
- **Pass:** 16px card, 8px padding, 8px inner image radius
- **Fail:** 16px card, 8px padding, 16px inner image radius

### COMP-04 · Border and radius together
A border and its border-radius live on the same element.
- **Check:** lint — `overflow: hidden` + radius on a parent whose child carries the border.
- **Pass:** `border` and `border-radius` on the card itself
- **Fail:** the rounded parent clips a square bordered child, the border vanishes at the corners

### COMP-05 · Elevation declared once
An element gets a border or a shadow, rarely both. Shadows are neutral, offset, with a blur smaller than the element.
- **Check:** measure — elements with both a border and a shadow of blur ≥ 24px; shadow colours with saturation.
- **Pass:** `0 1px 2px` neutral shadow on a menu
- **Fail:** a 1px border plus `0 20px 60px` purple shadow

### COMP-06 · One icon set
Icons come from one set or are authored SVG, with one stroke weight, inheriting `currentColor`. No emoji or Unicode glyphs as icons.
- **Check:** lint — imports from more than one icon library, emoji in JSX/templates, hardcoded icon colours.
- **Pass:** all icons from one library at 1.5px stroke
- **Fail:** mixed icon libraries and a 🚀 in the navigation

### COMP-07 · Real illustration or none
Illustrations and images are real or absent: no placeholder blobs, doodles or generic mascots.
- **Check:** critic.
- **Applies to:** persuade, experience
- **Pass:** a photograph of the actual workshop
- **Fail:** abstract gradient blobs behind the hero

### COMP-08 · Browser surfaces themed
Text selection, caret, scrollbars, focus ring and link underline offset follow the tokens.
- **Check:** lint — global styles define `::selection`, `caret-color`, `scrollbar-color`, the focus ring token, `text-underline-offset`.
- **Pass:** selection in the accent at low opacity
- **Fail:** default blue selection on a warm palette

---

## Interaction

### INTR-01 · Keyboard operable
Everything works with the keyboard alone, following WAI-ARIA patterns, with no keyboard trap.
- **Check:** a11y_audit — keyboard walk reaches and operates every interactive element and can leave every component.
- **Floor:** yes (G1)
- **Pass:** a custom select opens with Enter, moves with arrows, closes with Escape
- **Fail:** a `div` with `onClick` that cannot be reached with Tab

### INTR-02 · Skip link
When navigation precedes the main content, the first focusable element is a link to skip to it.
- **Check:** a11y_audit.
- **Floor:** yes (G1)
- **Pass:** "Skip to content" appears on first Tab
- **Fail:** 30 Tab presses to reach the main content

### INTR-03 · Visible focus
Every focusable element shows a focus indicator on `:focus-visible`, with 3:1 contrast, never hidden behind sticky elements.
- **Check:** a11y_audit — screenshot each focus stop; measure — indicator contrast and overlap with fixed elements.
- **Floor:** yes (G1)
- **Pass:** a 2px ring in the focus token, offset 2px
- **Fail:** `outline: none` with no replacement

### INTR-04 · Dialog focus
Dialogs move focus inside on open, keep it inside, close with Escape and return focus to their trigger.
- **Check:** a11y_audit — keyboard walk through each dialog.
- **Floor:** yes (G1)
- **Pass:** native `<dialog>` with focus returned to the "Delete" button
- **Fail:** focus stays behind the dialog on the page

### INTR-05 · Target size
Interactive targets are at least 24 × 24px (or spaced so that a 24px circle around each does not overlap another); 44 × 44px is preferred on touch.
- **Check:** measure — bounding boxes of interactive elements.
- **Floor:** yes for 24px (G1); 44px is a recommendation
- **Pass:** 44px rows in a mobile list
- **Fail:** 16px icon buttons packed together

### INTR-06 · Native first
Native elements come before ARIA; navigation uses real links; anything that looks interactive is interactive, and anything interactive looks it.
- **Check:** lint — click handlers on non-interactive elements, `role="button"` on `div`, navigation via `onClick`; a11y_audit.
- **Floor:** yes
- **Pass:** `<a href="/invoices">`
- **Fail:** `<div onClick={() => router.push('/invoices')}>`

### INTR-07 · Announced results
Async results (saved, failed, validated) are announced to assistive technology with a polite live region.
- **Check:** lint — toast and inline validation components use `aria-live="polite"` or `role="status"`.
- **Floor:** yes
- **Pass:** "Saved" announced after saving
- **Fail:** a toast appears visually and is silent to a screen reader

### INTR-08 · Paste and zoom allowed
Paste is never blocked and zoom is never disabled.
- **Check:** lint — `onPaste` with `preventDefault`, `user-scalable=no` or `maximum-scale=1` in the viewport.
- **Floor:** yes
- **Pass:** password managers can fill and paste
- **Fail:** pasting into the "confirm email" field is blocked

---

## States and feedback

### STAT-01 · Four states, reachable
Every screen has empty, loading, error and success states, each reachable for rendering (`?state=empty` in development, or a story).
- **Check:** render — captures each state listed in `SCREENS.md` (feeds the States axis).
- **Pass:** four captures for the bookings list
- **Fail:** only the filled state exists

### STAT-02 · Stable dimensions
Switching between states does not shift the layout.
- **Check:** measure — layout shift between state captures of the same screen.
- **Pass:** the skeleton occupies the same space as the loaded list
- **Fail:** the page jumps 200px when data arrives

### STAT-03 · Loading feedback timing
Loading indicators appear after 150–300ms and stay at least 300–500ms once shown; skeletons match the final layout; button labels stay visible while loading.
- **Check:** reviewer — reads the loading logic; critic — loading captures.
- **Pass:** a spinner beside the "Saving" label, after a 200ms delay
- **Fail:** a spinner flashes for 50ms on every click

### STAT-04 · State in the URL
Filters, tabs, sorting and pagination live in the URL, so they survive a reload and can be shared.
- **Check:** reviewer.
- **Applies to:** operate, read
- **Pass:** `/invoices?status=late&page=2`
- **Fail:** filters lost on reload

### STAT-05 · Safe mutations
Optimistic updates roll back on failure and say so; destructive actions are confirmed or undoable.
- **Check:** reviewer — mutation code paths; critic — error and confirmation captures.
- **Pass:** "Invoice deleted · Undo" for 10 seconds
- **Fail:** a delete that fails silently and leaves the row missing

---

## Forms

### FORM-01 · Visible labels
Every field has a visible label, above it. A placeholder is never the label.
- **Check:** a11y_audit — accessible names; critic — visible label on captures.
- **Floor:** yes
- **Pass:** "Email" above the field, an example in the placeholder
- **Fail:** the only label is a placeholder that disappears on typing

### FORM-02 · Readable form layout
Forms are one column (short related fields may share a row); fields have visible borders at 3:1.
- **Check:** critic; measure — border contrast.
- **Pass:** one column, city and postcode on one row
- **Fail:** a three-column form with borderless fields

### FORM-03 · Input semantics
Fields use the right `type`, `inputmode` and `autocomplete`; spellcheck is off for emails, codes and usernames.
- **Check:** lint.
- **Pass:** `type="email" autocomplete="email" spellcheck="false"`
- **Fail:** a plain text input for an email address

### FORM-04 · Submit stays available
The submit button stays enabled until the request starts, then shows progress. Validation explains what is missing instead of disabling the button.
- **Check:** lint — submit `disabled` bound to form validity; reviewer.
- **Pass:** clicking submit on an incomplete form shows the errors
- **Fail:** a greyed-out button with no explanation

### FORM-05 · Helpful errors
Errors sit next to their field, are linked to it (`aria-describedby`), use more than colour, say how to fix, and on submit focus moves to the first error.
- **Check:** a11y_audit — association and focus on submit; critic — error captures.
- **Floor:** yes
- **Pass:** "Enter a date after today" under the field, focus moved there
- **Fail:** a red banner at the top saying "Invalid form"

### FORM-06 · Unsaved changes
Leaving a form with unsaved changes asks for confirmation.
- **Check:** reviewer.
- **Pass:** "Leave without saving?" on navigation
- **Fail:** a half-filled form lost on a misclick

---

## Motion

### MOTN-01 · Purposeful motion
Motion shows cause and effect: where something came from, where it went, what changed.
- **Check:** critic.
- **Pass:** a deleted row collapses
- **Fail:** cards float up and down continuously

### MOTN-02 · Cheap, short transitions
Transitions animate only `transform`, `opacity` and colour, last 120–200ms for interface feedback, and ease out. Never `transition: all`.
- **Check:** lint — `transition-all`, layout properties in transitions, durations outside the motion tokens.
- **Pass:** `transition: opacity 160ms var(--ease-out)`
- **Fail:** `transition: all 500ms`

### MOTN-03 · One authored moment
A page has at most one authored animation moment, such as one staggered entrance.
- **Check:** lint — count of entrance animations per page; critic.
- **Pass:** the hero assembles once on load
- **Fail:** every section fades up on scroll

### MOTN-04 · Calm hover
Hover changes colour, border or shadow. It does not scale, lift or bounce, unless `DESIGN.md` justifies it.
- **Check:** lint — `hover:scale-*`, `hover:-translate-*`, spring easing.
- **Pass:** hovered card border darkens
- **Fail:** every card grows 5% on hover

### MOTN-05 · Reduced motion respected
Under `prefers-reduced-motion: reduce`, non-essential motion stops.
- **Check:** render with reduced motion emulated; lint — animations without a reduced-motion alternative.
- **Floor:** yes (G1)
- **Pass:** the entrance becomes an instant fade
- **Fail:** parallax keeps running

---

## Copy

### COPY-01 · Action labels
Buttons and links name their action in the product's vocabulary.
- **Check:** critic; lint — a list of vague labels ("Continue", "Learn more", "Get started", "Submit").
- **Pass:** "Create invoice", "Save API key"
- **Fail:** "Continue" on a screen that saves a payment method

### COPY-02 · Errors that recover
Error messages say what happened and how to recover; every screen offers a next step.
- **Check:** critic — error captures.
- **Pass:** "The card was declined. Try another card or contact your bank."
- **Fail:** "Something went wrong."

### COPY-03 · Honest claims
No invented figures, results, customers, testimonials, logos or charts. Only content supplied by the user; drafts are marked `TODO(content): to validate`.
- **Check:** reviewer — `TODO(content)` count and unsupported figures in copy; critic.
- **Floor:** yes
- **Pass:** a testimonial the user provided, or a marked draft
- **Fail:** "Trusted by 10,000+ teams" with no source

### COPY-04 · Plain language
Plain sentences with concrete nouns. No buzzwords, no formula constructions, no decorative emoji.
- **Check:** lint — word list from `slop-tells.md` (W01–W04); critic.
- **Pass:** "Send invoices and get paid on time"
- **Fail:** "Supercharge your workflow — seamlessly"

### COPY-05 · Accessible text
Link text describes its destination; images have meaningful `alt` (empty for decoration); the page has a unique `<title>` and a `lang` attribute.
- **Check:** a11y_audit.
- **Floor:** yes (G1)
- **Pass:** `<a>Download the March report (PDF)</a>`
- **Fail:** `<a>Click here</a>`, an image with `alt="image"`

### COPY-06 · Locale-ready text
All user-facing strings go through the translation layer; dates, numbers and currencies are formatted with the locale APIs.
- **Check:** lint — hardcoded strings in components, manual date or number formatting.
- **Pass:** `t('invoice.due', { date })` with `Intl.DateTimeFormat`
- **Fail:** `"Due on " + date.toLocaleString()` hardcoded in a component

---

## Performance

### PERF-01 · Images
Images have explicit dimensions, use modern formats, are lazy-loaded below the fold; only the above-the-fold hero image is preloaded.
- **Check:** lint — `<img>` without `width`/`height`; perf_audit.
- **Pass:** AVIF hero with `fetchpriority="high"`, gallery images `loading="lazy"`
- **Fail:** a 4MB PNG without dimensions causing layout shift

### PERF-02 · Fonts
At most 2 families and 4 font files on first load, subset, critical faces preloaded, `font-display: swap` or `optional`.
- **Check:** measure — font requests on first load.
- **Pass:** 3 subset WOFF2 files
- **Fail:** 9 font files, including unused weights

### PERF-03 · Responsiveness
Interactions give feedback within 100ms; mutations complete within 400ms or show progress; lists over 200 rows are virtualised or paginated.
- **Check:** reviewer; perf_audit — INP.
- **Pass:** a 5,000-row table paginated by 50
- **Fail:** 5,000 rows rendered at once

### PERF-04 · Core Web Vitals
LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 on a mid-range phone profile.
- **Check:** perf_audit on key screens. Does not block a screen; blocks the definition of done.
- **Pass:** LCP 1.9s, INP 120ms, CLS 0.02
- **Fail:** CLS 0.3 from images without dimensions

---

## Condensed

**Floor (never lowered):** TYPE-01 text ≥ 16px running, ≥ 14px anywhere · TYPE-02 inputs ≥ 16px on mobile · COLR-03 contrast 4.5:1 text, 3:1 large text and components · COLR-05 not by colour alone · LAYT-04 orders match · LAYT-06 reflow at 320px, usable at 200% zoom · INTR-01 keyboard operable · INTR-02 skip link · INTR-03 visible focus · INTR-04 dialog focus · INTR-05 targets ≥ 24px · INTR-06 native first · INTR-07 announced results · INTR-08 paste and zoom allowed · MOTN-05 reduced motion · FORM-01 visible labels · FORM-05 helpful errors · COPY-03 honest claims · COPY-05 accessible text.

**Rest:** SURF-01 classify the surface · SURF-02 ambition matches · TYPE-03 45–75ch · TYPE-04 line height 1.4–1.65 / 1.0–1.3 · TYPE-05 scale from tokens, steps ≥ 1.25×, ≤ 6 sizes · TYPE-06 display ≤ 6rem · TYPE-07 tracking ≥ −0.04em · TYPE-08 one voice per headline · TYPE-09 legible faces · TYPE-10 typographic details · TYPE-11 faces load · COLR-01 colours from tokens · COLR-02 dominant + accent · COLR-04 ~7:1 on dark · COLR-06 semantic roles · COLR-07 muted text from the surface hue · COLR-08 solid text · COLR-09 theme by usage scene · COLR-10 interactive states stand out · LAYT-01 one dominant element · LAYT-02 grouping by proximity · LAYT-03 one surface per region · LAYT-05 ≥ 16px edges · LAYT-07 content extremes · LAYT-08 tested widths · COMP-01 decoration means something · COMP-02 one radius scale · COMP-03 concentric corners · COMP-04 border and radius together · COMP-05 elevation once · COMP-06 one icon set · COMP-07 real illustration or none · COMP-08 browser surfaces themed · STAT-01 four states reachable · STAT-02 stable dimensions · STAT-03 loading timing · STAT-04 state in the URL · STAT-05 safe mutations · FORM-02 one column, visible borders · FORM-03 input semantics · FORM-04 submit stays available · FORM-06 unsaved changes · MOTN-01 purposeful motion · MOTN-02 transform/opacity/colour, 120–200ms · MOTN-03 one authored moment · MOTN-04 calm hover · COPY-01 action labels · COPY-02 errors that recover · COPY-04 plain language · COPY-06 locale-ready text · PERF-01 images · PERF-02 fonts · PERF-03 responsiveness · PERF-04 Core Web Vitals.

---

Distilled, in our own words, from frontend-craft (nattergabriel), Impeccable (pbakaus, Apache-2.0), No Slop UI (LeoStehlik, MIT), Modern Web Guidance (GoogleChrome, Apache-2.0) and WCAG 2.2.
