# Shipping

What a product needs beyond working screens to go live: performance budgets, discoverability, languages, privacy, operations and licences.

- **Read by:** `dessein`, `backend` (to build), `reviewer` (to judge). **Checked by:** `run_checks` (bundle sizes, translation keys, licence scan), `measure` (headers, HTML before JavaScript, cookies and requests on first load), `render` (pseudo-locale, right-to-left), `perf_audit`, integration tests, `reviewer`.
- **When:** most rules are checked at the **final review**, against the definition of done, not on every screen. Rules marked *per screen* are checked in the build loop.
- **Severity:** a failed `Floor: yes` rule is **critical**; otherwise as in `code-quality.md`.
- **Elsewhere:** images, fonts and Core Web Vitals thresholds are `craft PERF-01` to `PERF-04`; title, `lang` and locale formatting are `craft COPY-05` and `COPY-06`; the README is `code DOCS-03`; migrations are `security A08-04`; logs without personal data are `security A09-02`.

Format: see `FORMAT.md`. Cite as `shipping PRIV-02`.

---

## Performance budgets

### BUDG-01 · Budgets enforced in CI
The Core Web Vitals of the key screens (`craft PERF-04`) are measured in CI, and a regression past the thresholds fails the build.
- **Check:** run_checks — perf_audit on the key screens of `SCREENS.md` at the final review and in CI.
- **Applies to:** deployed products
- **Pass:** CI fails when the landing page LCP rises from 1.8s to 3.1s
- **Fail:** performance measured once by hand, never again

### BUDG-02 · JavaScript budget
A route ships at most 200 KB of gzipped JavaScript on first load. Heavy features load on demand. An operate screen may exceed the budget only with a reason in `DECISIONS.md`.
- **Check:** run_checks — bundle report per route. *Per screen.*
- **Pass:** landing page at 90 KB; the chart library loaded only on the analytics screen
- **Fail:** the landing page ships the rich-text editor and the chart library

### BUDG-03 · Caching and compression
Static assets have content-hashed names and a long-lived immutable cache; HTML has a short cache; responses are compressed.
- **Check:** measure — `Cache-Control` and `Content-Encoding` on assets and HTML.
- **Applies to:** deployed products
- **Pass:** `/assets/app.3f2a9c.js` with `Cache-Control: public, max-age=31536000, immutable`, Brotli
- **Fail:** hashed assets served with `no-cache`, uncompressed

### BUDG-04 · Efficient data access
Frequent queries have indexes, every list is paginated, and no query runs inside a loop.
- **Check:** reviewer; integration tests — number of queries per request on list endpoints.
- **Pass:** the invoice list runs 2 queries for 50 rows
- **Fail:** 1 query for the list plus 1 per row (101 queries)

---

## Discoverability

Applies to public persuade and read screens.

### SEO-01 · Title and description
Each public page has a unique `<title>` and meta description, written for people.
- **Check:** measure — `<head>` of every public route; uniqueness across routes.
- **Pass:** "Pottery classes in Lyon · Atelier Terre" with a one-sentence description
- **Fail:** every page titled "Home"

### SEO-02 · Content without JavaScript
The main content of public pages is in the HTML sent by the server.
- **Check:** measure — HTML fetched with JavaScript disabled contains the h1 and the main text.
- **Pass:** the course page is server-rendered
- **Fail:** an empty `<div id="root">` until JavaScript runs

### SEO-03 · Social previews
Each shareable page has Open Graph title, description and a 1200 × 630 image.
- **Check:** measure — `og:` tags and image size.
- **Pass:** a course link shows its photo and title when shared
- **Fail:** shared links show a blank card

### SEO-04 · Crawlable site
The site has `sitemap.xml`, `robots.txt`, canonical URLs and readable paths.
- **Check:** run_checks — files present, sitemap lists public routes; measure — canonical tags.
- **Pass:** `/courses/wheel-throwing-beginners`
- **Fail:** `/c?id=8f3a` and no sitemap

### SEO-05 · Truthful structured data
Structured data is added only where it matches real content. No invented ratings, reviews or FAQs.
- **Check:** reviewer — each structured data block maps to visible, real content; a structured data validator.
- **Floor:** yes
- **Pass:** `Course` data matching the page
- **Fail:** five-star `AggregateRating` with no reviews on the page

### SEO-06 · Private screens stay private
Screens behind login and every preview deployment are `noindex`.
- **Check:** measure — `X-Robots-Tag` or robots meta on app routes and preview URLs.
- **Pass:** `X-Robots-Tag: noindex` on the preview domain
- **Fail:** a preview deployment indexed by search engines

---

## Languages and regions

### I18N-01 · Complete catalogues
User-facing strings live in message catalogues, one per locale, from the first screen, even with one language. Every key exists in every locale; no unused keys.
- **Check:** run_checks — missing and unused keys per locale. *Per screen.*
- **Pass:** `fr.json` and `en.json` with the same keys
- **Fail:** a key missing in `en.json`, showing `invoice.due_label` on screen

### I18N-02 · Messages handle grammar
Messages use a format that handles plurals and gender (ICU). Sentences are never built by concatenation.
- **Check:** lint — string concatenation around translation calls. *Per screen.*
- **Pass:** `{count, plural, one {# invoice} other {# invoices}}`
- **Fail:** `count + " invoice" + (count > 1 ? "s" : "")`

### I18N-03 · Layouts survive other languages
Screens hold with 30% longer text, and with right-to-left text when the brief lists a right-to-left language. Layout uses logical properties everywhere.
- **Check:** render — pseudo-locale (expanded, accented text) at 375 and 1440px, and `dir="rtl"` when applicable; measure — no overflow or clipping; lint — physical properties (`margin-left`) in components. *Per screen.*
- **Pass:** buttons grow with "Enregistrer les modifications"
- **Fail:** fixed-width buttons cut the German label

### I18N-04 · Language signals
Each locale sets `lang` and `dir` on the document; multilingual public pages declare their alternates with `hreflang`.
- **Check:** measure.
- **Pass:** `<html lang="fr" dir="ltr">` with `hreflang` alternates
- **Fail:** French pages declared as `lang="en"`

### I18N-05 · No text in images
Text is never baked into images.
- **Check:** reviewer; critic.
- **Pass:** a headline in HTML over a photo
- **Fail:** a promotional banner image with the offer written in it

---

## Privacy

Applies to products that process personal data. Written for the GDPR, the strictest common baseline; local rules may add more.

### PRIV-01 · Minimum data, with a reason
Only the personal data a job needs is collected, and each personal field has its purpose written next to its schema.
- **Check:** reviewer — personal fields (email, phone, address, birth date, location, identifiers) each have a purpose.
- **Floor:** yes
- **Pass:** `phone: z.string() // purpose: reminder SMS the day before the class`
- **Fail:** birth date collected "for later"

### PRIV-02 · Consent before tracking
No non-essential cookie, analytics or tracker runs before consent, and refusing is as easy as accepting.
- **Check:** measure — cookies set and third-party requests on first load, before any interaction; critic — "Refuse" and "Accept" with equal prominence, one click each.
- **Applies to:** products using non-essential cookies, analytics, ads or embeds that track
- **Floor:** yes
- **Pass:** only a session cookie on first load; "Refuse all" next to "Accept all", same style
- **Fail:** analytics cookies set on load; refusal hidden in a settings panel

### PRIV-03 · Privacy-friendly analytics
Analytics that need no consent (cookieless, aggregate, no personal data) are preferred where they answer the need.
- **Check:** reviewer.
- **Pass:** cookieless, aggregate page views
- **Fail:** a full tracking suite to count visits

### PRIV-04 · Export and deletion
Users can export their data in a machine-readable format and delete their account and data.
- **Check:** integration tests — export returns the user's data; deletion removes it from the live stores.
- **Applies to:** products with accounts
- **Floor:** yes
- **Pass:** "Download my data (JSON)" and "Delete my account" in settings
- **Fail:** deletion only by emailing support

### PRIV-05 · Retention enforced
Each store of personal data has a retention period, and a scheduled job enforces it.
- **Check:** reviewer — retention periods in the documentation and a purge job in the code.
- **Floor:** yes
- **Pass:** inactive accounts anonymised after 3 years by a nightly job
- **Fail:** personal data kept forever by default

### PRIV-06 · A plain privacy page
A privacy page says in plain language what is collected, why, for how long, who processes it, and how to exercise one's rights. Dessein drafts it; as legal text it is a claim marked `TODO(content): to validate` until the user validates it.
- **Check:** reviewer at the final review; critic — readability.
- **Floor:** yes
- **Pass:** a one-page table: data, purpose, retention, processor
- **Fail:** no privacy page, or a copied generic policy

### PRIV-07 · Personal data out of URLs and events
Personal data never appears in URLs, analytics events or error reports (logs: `security A09-02`).
- **Check:** static analysis — personal fields in query strings, analytics calls and error context; reviewer.
- **Floor:** yes
- **Pass:** `/clients/8f3a`
- **Fail:** `/search?email=marie@example.com`, sent to analytics

---

## Operations

Applies to products deployed to production.

### OPS-01 · Three environments
Local, a preview per change, and production, each configured from its environment (`code STRC-07`).
- **Check:** reviewer — CI configuration and environment documentation.
- **Pass:** every pull request gets a preview URL
- **Fail:** changes tested directly in production

### OPS-02 · Health check
A health endpoint reports liveness and the state of critical dependencies.
- **Check:** integration tests — `GET /health` returns 200 and the database status.
- **Pass:** `{ "status": "ok", "database": "ok" }`
- **Fail:** no way to know the service is down until users complain

### OPS-03 · Observability
Errors reach an error tracker; logs are structured with a request id; error spikes raise an alert (`security A09-03`).
- **Check:** reviewer.
- **Pass:** each log line carries `requestId`; an alert on 5% errors over 5 minutes
- **Fail:** unstructured console output only

### OPS-04 · Repeatable deploys and rollback
Deployments run from CI, the same way every time, and can be rolled back in one step.
- **Check:** reviewer — deploy workflow and documented rollback.
- **Pass:** "Promote previous deployment" rolls back in one click
- **Fail:** deploys from a developer's laptop

### OPS-05 · Backups that restore
Persistent data is backed up automatically, and a restore has been tested at least once and documented.
- **Check:** reviewer — backup configuration and the date of the last restore test in the README.
- **Applies to:** products with persistent data
- **Pass:** daily backups, restore tested on 2026-11-20
- **Fail:** backups enabled, never restored

---

## Licences and assets

### LIC-01 · Compatible licences, recorded
Every dependency, font, icon set, image and illustration has a licence compatible with the project's use; fonts allow web embedding; third-party notices are recorded.
- **Check:** run_checks — licence scan of dependencies against an allowlist; reviewer — fonts and assets.
- **Floor:** yes
- **Pass:** OFL fonts self-hosted, `THIRD_PARTY_NOTICES` generated
- **Fail:** a desktop-only commercial font served on the web

### LIC-02 · No fake people or work
Stock or AI-generated images are never presented as real customers, team members, testimonials or past work.
- **Check:** reviewer; critic. See `craft COPY-03`.
- **Floor:** yes
- **Pass:** real photos supplied by the user, or illustration that does not pretend to be real
- **Fail:** a generated face above "Marie, customer since 2021"

---

## Condensed

**Floor:** SEO-05 truthful structured data · PRIV-01 minimum data with a reason · PRIV-02 consent before tracking, refusal as easy as acceptance · PRIV-04 export and deletion · PRIV-05 retention enforced · PRIV-06 plain privacy page (validated by the user) · PRIV-07 personal data out of URLs and events · LIC-01 compatible licences, recorded · LIC-02 no fake people or work.

**Rest:** BUDG-01 Web Vitals budgets in CI · BUDG-02 ≤ 200 KB gzipped JS per route · BUDG-03 caching and compression · BUDG-04 indexes, pagination, no query in a loop · SEO-01 unique title and description · SEO-02 content without JavaScript · SEO-03 social previews · SEO-04 sitemap, robots, canonical, readable URLs · SEO-06 private screens noindex · I18N-01 complete catalogues · I18N-02 ICU messages, no concatenation · I18N-03 +30% text and right-to-left · I18N-04 `lang`, `dir`, `hreflang` · I18N-05 no text in images · PRIV-03 privacy-friendly analytics · OPS-01 three environments · OPS-02 health check · OPS-03 observability · OPS-04 repeatable deploys and rollback · OPS-05 backups that restore.

---

Based on web.dev guidance on Core Web Vitals, the GDPR and European data protection guidance on consent, and common operations practice, in our own words.
