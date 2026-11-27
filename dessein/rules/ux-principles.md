# UX principles

How products built by Dessein behave: how people get their jobs done. `craft-floor.md` covers how screens look and are built; where the two meet, this file points to the craft rule instead of repeating it.

- **Read by:** `ux-architect` (to design flows and screens), `critic` (to judge captures), `dessein` (to check the spec). **Checked by:** `spec` (the main agent reading `SCREENS.md` before any build), `critic`, `reviewer`, `a11y_audit`, `measure`, end-to-end tests.
- **Overrides:** an explicit user requirement overrides any rule here except where it would break a craft floor rule. A deliberate break of a convention (LAW-01) is logged in `DECISIONS.md`.

Format: see `FORMAT.md`. Cite as `ux FLOW-02`.

---

## Flows

### FLOW-01 · Jobs first
`SCREENS.md` lists the 3 to 5 jobs users come to do, most frequent first, and the build order follows them.
- **Check:** spec — a "Jobs" section, ranked, exists before any screen.
- **Pass:** "1. Log a booking (several times a day) · 2. See today's schedule · 3. Invoice a client (weekly)"
- **Fail:** screens listed in menu order with no jobs

### FLOW-02 · Shortest path
The most frequent job has the fewest steps. Every step serves the job; information is asked only when it is needed.
- **Check:** spec — each flow lists its steps and the step count; critic — walkthrough of the primary action.
- **Pass:** booking in 3 steps, phone number asked only at confirmation
- **Fail:** account creation required before seeing availability

### FLOW-03 · Orientation
Every screen answers: where am I, what can I do here, what happens next.
- **Check:** critic — on captures: a visible location (title, active nav item, breadcrumb), a visible primary action, a visible next step.
- **Pass:** "Invoices › March" with "Send invoice" as primary action
- **Fail:** a page with no title and three equal buttons

### FLOW-04 · No dead ends
Every screen and every state has a way forward and a way back, including errors and zero results.
- **Check:** spec — each state in `SCREENS.md` names its exits; critic — state captures.
- **Pass:** "No bookings match these filters · Clear filters"
- **Fail:** an error page with no link and no action

### FLOW-05 · Undo over confirmation
Reversible actions are undoable instead of confirmed. Irreversible actions are confirmed, naming the consequence.
- **Check:** spec — each destructive action is marked reversible or not; reviewer — undo implemented; critic — confirmation copy.
- **Pass:** "Archived · Undo"; "Delete 12 invoices? This cannot be undone."
- **Fail:** "Are you sure?" before archiving, which could have been undone

### FLOW-06 · Never lose input
What the user typed survives errors, validation, navigation inside a flow and, for long forms, a reload (draft saved).
- **Check:** reviewer — form state on error paths; end-to-end test — submit with a server error, input still present.
- **Pass:** after a server error, the form keeps every value and shows the error
- **Fail:** a failed submit empties the form

### FLOW-07 · Abuse cases
Each main flow lists what happens when it is done 1,000 times, out of order, twice at once, or with hostile input.
- **Check:** spec — an "Abuse cases" line per main flow; reviewer — matching protections (see `security A06`).
- **Pass:** "Booking: same slot booked twice at once → second request refused, user told the slot was just taken"
- **Fail:** no abuse cases for a flow that takes payments

### FLOW-08 · Persona walkthrough
Each main flow is walked as five people, and what each would trip on is fixed or logged.
- **Check:** spec — walkthrough notes per main flow; critic — two or three personas on the primary action of each screen.

| Persona | Asks |
| --- | --- |
| Impatient power user | Is there a fast path: shortcuts, bulk actions, no forced steps? |
| Confused first-timer | Is the first step obvious? Are the words clear without context? |
| Keyboard or screen-reader user | Can every step be done and understood without a mouse or without sight? |
| Someone trying to break it | Odd input, double clicks, back button mid-flow, two tabs, slow network? |
| Distracted person on a phone | Can they finish one-handed, get interrupted and resume? |

- **Pass:** "First-timer: 'slot' is unclear → renamed 'time'. Breaker: double-click on Pay → button locked after first click."
- **Fail:** no walkthrough, or one written for a single persona

---

## Laws

### LAW-01 · Keep the conventions (Jakob)
The conventions of the product's category are kept: navigation placement, icon meanings, gestures, form patterns. Breaking one needs a reason in `DESIGN.md` or `DECISIONS.md`.
- **Check:** critic — against the "conventions to keep" listed by the art director in `DESIGN.md`.
- **Pass:** the basket stays at the top right of an online shop
- **Fail:** settings hidden behind an unlabelled custom glyph

### LAW-02 · Fewer choices, a default (Hick)
Each decision offers as few options as the job allows, with a recommended default when one is reasonable.
- **Check:** critic; spec — choices listed per screen.
- **Pass:** three plans, the usual one marked "Recommended"
- **Fail:** nine plans of equal weight

### LAW-03 · Reachable primary action (Fitts)
The primary action is large and close to where attention already is; on mobile, frequent actions sit in the lower half of the screen.
- **Check:** measure — size and position of the primary action at 375px; critic.
- **Applies to:** operate, persuade
- **Pass:** a sticky "Pay" button at the bottom on mobile
- **Fail:** the primary action is a small link in the top-left corner on mobile

### LAW-04 · Nothing to remember (working memory)
Users never have to remember something from a previous screen: it is shown where it is needed.
- **Check:** critic — walkthrough of multi-step flows.
- **Pass:** the order summary stays visible on the payment step
- **Fail:** "Enter the code shown on the previous page"

### LAW-05 · The system absorbs complexity (Tesler)
Defaults, inference and tolerant input move the work to the system, not to the user.
- **Check:** reviewer — input parsing; end-to-end test with common input variations.
- **Pass:** a phone number accepted with or without spaces
- **Fail:** "Invalid format" because of a space

### LAW-06 · Responsive system (Doherty)
The system answers within 400ms, or shows that it is working. Timings in detail: `craft STAT-03`, `craft PERF-03`.
- **Check:** perf_audit — INP; reviewer — progress shown on long operations.
- **Pass:** saving shows "Saving…" after 200ms, done in 300ms
- **Fail:** a 3-second save with no feedback

### LAW-07 · Design the peak and the end
The hardest step of a flow and its last step are designed on purpose: errors recoverable at the hard step, a clear success with a next step at the end.
- **Check:** critic — error and success captures of each main flow.
- **Pass:** "Invoice sent to Marie Dupont · View invoice · Create another"
- **Fail:** the flow ends by silently returning to the list

### LAW-08 · Clarity before style
Visual style never costs clarity. When the direction and clarity conflict, clarity wins and the conflict is logged.
- **Check:** critic — raises ESCALATE when a direction rule hurts comprehension (priority: UX principles before visual direction).
- **Pass:** a light grey label from the direction darkened to remain readable, logged
- **Fail:** low-contrast navigation kept "for the mood"

---

## Heuristics

The critic rates each heuristic 0–4 on every screen. A rating below 2 raises a major issue citing the heuristic.

### HEUR-01 · Visibility of system status
Every action gets feedback: under 100ms, an immediate change; up to 1s, a subtle busy state; beyond 1s, a progress indicator; beyond 10s, progress with an estimate and the freedom to do something else.
- **Check:** critic — loading captures; reviewer — long operations.
- **Pass:** an export shows "Preparing 2 of 5 files" and can run in the background
- **Fail:** a frozen screen during a 15-second import

### HEUR-02 · Match with the real world
The interface uses the users' words and their natural order, never internal or technical terms.
- **Check:** critic; lint — technical terms in user-facing strings (`null`, `undefined`, `id`, `error 500`, `entity`, `payload`).
- **Pass:** "Booking confirmed"
- **Fail:** "Entity created (id 4821)"

### HEUR-03 · User control and freedom
Cancel, back, close and undo exist wherever they make sense; Escape closes overlays; the browser back button works inside flows.
- **Check:** a11y_audit — Escape on overlays; end-to-end test — back button mid-flow; critic.
- **Pass:** back from step 3 returns to step 2 with its data
- **Fail:** back exits the whole checkout

### HEUR-04 · Consistency and standards
The same word, the same action and the same place mean the same thing across the product, and follow platform conventions.
- **Check:** critic — across the screens built so far; the voice glossary in `DESIGN.md`.
- **Pass:** "Delete" everywhere, always in the same menu position
- **Fail:** "Delete", "Remove" and "Trash" for the same action

### HEUR-05 · Error prevention
Errors are prevented before they are reported: constrained inputs, sensible defaults, impossible options explained, a warning before data loss.
- **Check:** critic; reviewer.
- **Pass:** past dates disabled in a booking calendar, with "Bookings start tomorrow"
- **Fail:** any date accepted, then rejected after submit

### HEUR-06 · Recognition over recall
Options, recent items and examples are shown instead of being remembered.
- **Check:** critic.
- **Pass:** recent clients listed when creating an invoice
- **Fail:** an empty field asking for a client ID

### HEUR-07 · Flexibility and efficiency
Frequent users get shortcuts, bulk actions and saved filters, without cluttering the interface for beginners.
- **Check:** critic; spec — frequent jobs have a fast path.
- **Applies to:** operate
- **Pass:** select several invoices and mark them as paid at once
- **Fail:** forty invoices marked paid one by one

### HEUR-08 · Minimalist design
Every element serves the current job. See `craft COMP-01`.
- **Check:** critic (restraint axis).
- **Pass:** the payment step shows the amount, the method and the button
- **Fail:** promotions and a newsletter form on the payment step

### HEUR-09 · Recovery from errors
Errors say what happened, why, and how to fix it, next to where it happened. See `craft COPY-02`, `craft FORM-05`.
- **Check:** critic — error captures.
- **Pass:** "This time was just booked by someone else. Choose another time."
- **Fail:** "Error 409"

### HEUR-10 · Help at the point of need
Help comes inline first, then as a tooltip, then in documentation.
- **Check:** critic.
- **Pass:** "VAT number (on your registration certificate)" under the field
- **Fail:** a link to a help centre as the only explanation

---

## Cognitive load

### LOAD-01 · Load checklist
Each screen is checked against eight items: one clear focus; information chunked into small groups; related items grouped visually; hierarchy shows what matters first; one decision at a time; at most about 4 options visible at once (never 8 or more without grouping); nothing to remember between screens; advanced options revealed progressively.
- **Check:** critic — marks each item pass or fail. 4 or more fails → major issue; 2–3 → minor issue.
- **Pass:** 0–1 item failing
- **Fail:** a settings page with 14 ungrouped toggles, no hierarchy and no sections

### LOAD-02 · Options at once
A group shows at most about 4 options at once; 8 or more are grouped, searched or progressively disclosed.
- **Check:** measure — sibling interactive choices in one group; critic.
- **Pass:** 4 sort options, the rest under "More"
- **Fail:** 11 equal filter buttons in a row

### LOAD-03 · Progressive disclosure
Advanced or rare options are hidden behind a clear entry point, never removed.
- **Check:** critic; spec — options marked frequent or rare.
- **Pass:** "Advanced settings" collapsed under the main form
- **Fail:** rare options mixed with frequent ones, or removed entirely

---

## Patterns

### PATN-01 · Empty states teach
A first-use empty state says what goes here, why it matters and the one action to start, ideally with an example. No product tour by default.
- **Check:** critic — empty-state captures.
- **Pass:** "No clients yet. Add your first client to send an invoice. · Add client"
- **Fail:** "No data"

### PATN-02 · Navigation
Navigation is shallow, labelled in the users' words, shows the current location, and has at most 7 top-level items.
- **Check:** measure — top-level item count; critic — labels and active state.
- **Pass:** 5 top-level items, the current one highlighted
- **Fail:** 11 top-level items and no active state

### PATN-03 · Form behaviour
Forms ask only what is needed, use smart defaults, validate a field when it is left (not while typing) and keep the user's input. Visual and accessibility rules: `craft FORM-01` to `FORM-06`.
- **Check:** spec — each field has a reason; reviewer — validation timing.
- **Pass:** country pre-filled from the locale, email validated on blur
- **Fail:** "Invalid email" shown after the first keystroke

### PATN-04 · Search and filters
Results update predictably; active filters are visible and removable one by one; zero results suggest what to try.
- **Check:** critic — filtered and zero-result captures.
- **Pass:** filter chips with "×", "No results for 'facture 2023' · Search all years"
- **Fail:** filters hidden in a drawer with no sign they are active

### PATN-05 · Tables and lists
Long tables have sticky headers and sorting where it helps; repeated work gets bulk actions; on mobile, rows stack or show only the priority columns.
- **Check:** critic — 375px and 1440px captures.
- **Applies to:** operate
- **Pass:** on mobile, each invoice becomes a row with client, amount and status
- **Fail:** a 9-column table squeezed to 375px

### PATN-06 · Notifications
Toasts confirm; errors are inline where they happened; anything that needs action is never only a toast. A toast with an action stays until dismissed.
- **Check:** critic; reviewer — toast usage.
- **Pass:** "Saved" toast; a failed payment shown inline with "Retry"
- **Fail:** "Payment failed" in a toast that disappears after 3 seconds

### PATN-07 · Destructive actions
Destructive actions look different, are never the default, and are separated from the primary action.
- **Check:** critic; measure — distance between destructive and primary actions.
- **Pass:** "Delete account" in the danger zone at the bottom of settings
- **Fail:** "Delete" right next to "Save", in the same style

### PATN-08 · Loading patterns
Skeletons for content, inline indicators for actions, optimistic updates when success is likely. Timings: `craft STAT-03`.
- **Check:** critic — loading captures.
- **Pass:** a list skeleton matching the final rows
- **Fail:** a full-page spinner for a single button action

### PATN-09 · Microcopy tone
Buttons are verbs, errors never blame the user, and the tone defined in `DESIGN.md` holds everywhere.
- **Check:** critic; lint — blaming phrases ("you entered an invalid", "you failed to").
- **Pass:** "This card number seems incomplete"
- **Fail:** "You entered an invalid card number"

---

## Condensed

**Flows:** FLOW-01 jobs first, ranked · FLOW-02 shortest path for the most frequent job · FLOW-03 where am I, what can I do, what next · FLOW-04 no dead ends · FLOW-05 undo over confirmation, name irreversible consequences · FLOW-06 never lose input · FLOW-07 abuse cases per main flow · FLOW-08 five-persona walkthrough.

**Laws:** LAW-01 keep category conventions (Jakob) · LAW-02 fewer choices, a default (Hick) · LAW-03 reachable primary action (Fitts) · LAW-04 nothing to remember · LAW-05 system absorbs complexity (Tesler) · LAW-06 answer within 400ms or show progress (Doherty) · LAW-07 design the peak and the end · LAW-08 clarity before style.

**Heuristics (rated 0–4, < 2 = major):** HEUR-01 status · HEUR-02 real-world words · HEUR-03 control and freedom · HEUR-04 consistency · HEUR-05 error prevention · HEUR-06 recognition over recall · HEUR-07 efficiency for frequent users · HEUR-08 minimalism · HEUR-09 recovery from errors · HEUR-10 help at the point of need.

**Load:** LOAD-01 8-item checklist (≥ 4 fails = major) · LOAD-02 about 4 options at once, never 8+ ungrouped · LOAD-03 progressive disclosure.

**Patterns:** PATN-01 empty states teach · PATN-02 shallow navigation, ≤ 7 items · PATN-03 form behaviour · PATN-04 search and filters · PATN-05 tables and lists · PATN-06 notifications · PATN-07 destructive actions · PATN-08 loading patterns · PATN-09 microcopy tone.

---

Built on Jakob Nielsen's 10 usability heuristics and response-time limits, the laws of UX (Jakob, Hick, Fitts, Tesler, Doherty, peak–end, aesthetic–usability), research on working memory, and the walkthrough practice of frontend-craft and Impeccable, in our own words.
