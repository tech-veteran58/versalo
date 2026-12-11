# Versalo production review

The review covered the Astro pages, layout and components, global CSS, public assets, environment and deployment settings, package manifest and resolved dependencies, and Playwright configuration and tests. Findings below were reproduced against the original static build or its generated HTML before the fixes.

## 1. Malformed email addresses generated leads

- **Location** — [SignupForm.astro](src/components/SignupForm.astro#L65)
- **Original defect and discovery** — The form relied on native email validity. In Chrome, submitting `a..b@example.com`, `.sam@example.com`, or an address with a 65-character ASCII local part produced a `generate_lead` entry. Chrome also accepted `sam@example`.
- **Impact** — Malformed addresses inflated conversion counts. A single-label domain also passed despite the public signup context.
- **Correction** — Kept native email syntax checks and added checks for consecutive or boundary dots in the local part, the 64-octet limit for ASCII local parts, and a dotted domain for public email.
- **Verification** — Playwright checks rejection and an empty data layer for each case, and verifies that an address with a dotted local part, plus tag and multi-label domain still succeeds. [SMTP address syntax and limits](https://datatracker.ietf.org/doc/html/rfc5321)

## 2. Inline errors cleared while fields were still invalid

- **Location** — [SignupForm.astro](src/components/SignupForm.astro#L74)
- **Original defect and discovery** — After an empty submission, entering spaces in the name and malformed text in the email immediately cleared both error messages and set both `aria-invalid` values to `false`.
- **Impact** — The visible errors and accessible descriptions disappeared before the user corrected either field.
- **Correction** — Revalidate fields that already have errors on input. Clear each error once its value passes validation.
- **Verification** — Playwright checks both invalid states and descriptions after invalid edits, then checks that correcting both values clears the errors and permits signup.

## 3. An unavailable analytics queue interrupted signup

- **Location** — [SignupForm.astro](src/components/SignupForm.astro#L37)
- **Original defect and discovery** — Freezing the existing `window.dataLayer` in Chrome made `push()` throw. The submit guard was already set, so confirmation never appeared and the submitted name stayed in the form.
- **Impact** — An integration could disable the only conversion path and leave entered details visible after submission.
- **Correction** — Complete the local signup independently of the queue and guard the prescribed push. Attempt the push once. A queue can accept an event before throwing, so retrying could duplicate it.
- **Verification** — Playwright freezes the queue and confirms that success still appears, inputs clear and no uncaught page error occurs. With a working queue, tests assert exactly one prescribed payload, no reload, no signup network request and no additional event after repeated submission.

## 4. Enlarged mobile text caused horizontal overflow

- **Location** — [global.css](src/styles/global.css#L12), header, hero grid and pricing styles
- **Original defect and discovery** — At a 320px viewport with the root text size set to 200%, Chrome reported a 416px document width. The header stayed on one line and the hero grid grew with its contents.
- **Impact** — Users combining a narrow viewport and larger text had to scroll horizontally to read and use the page.
- **Correction** — Allow header and price rows to wrap, allow long text to break when necessary, and give the hero grid a column that can shrink to the viewport.
- **Verification** — Playwright measures a 320px document at 200% text size and checks all six requested widths at the default text size.

## 5. Invalid settings generated broken metadata URLs

- **Location** — [astro.config.mjs](astro.config.mjs#L7)
- **Original defect and discovery** — Production builds accepted `SITE_URL=ftp://example.org` and emitted FTP metadata URLs. A site URL containing a path or query silently lost those components. A base of `//assets.example.org` moved both the canonical and Open Graph URLs to another origin.
- **Impact** — A configuration typo could publish unusable URLs or identify a different origin as canonical.
- **Correction** — Require an HTTP(S) origin for `SITE_URL` and a same-origin absolute path for `BASE_PATH`. Fail the build with a setting-specific error.
- **Verification** — Independent builds rejected the three reproduced cases and a base containing a query. Valid root and GitHub Pages subpath builds emitted the expected canonical, Open Graph page and image URLs, and favicon path.

## 6. The placeholder build allowed indexing

- **Location** — [BaseLayout.astro](src/layouts/BaseLayout.astro#L9)
- **Original defect and discovery** — Building without a production URL produced `index, follow` alongside a canonical on the reserved `versalo.example` origin.
- **Impact** — A copy published before URL configuration could be indexed with a placeholder canonical and social image URL.
- **Correction** — Emit `noindex, follow` for the placeholder origin and retain `index, follow` when a deployment origin is configured.
- **Verification** — Checked generated metadata for the placeholder, production root and GitHub Pages subpath builds.

## 7. Structured data described a one-month billing term

- **Location** — [BaseLayout.astro](src/layouts/BaseLayout.astro#L22)
- **Original defect and discovery** — The generated JSON-LD used `billingDuration: "P1M"`. Schema.org defines this property as how long the price will be billed, such as a contractual term. The page advertises a monthly rate and states no one-month term.
- **Impact** — Machine-readable pricing could imply a term absent from the offer.
- **Correction** — Express the price per month using `unitCode: "MON"` and `unitText: "month"`.
- **Verification** — Playwright parses the emitted JSON-LD and checks the price, currency, monthly unit and absence of a billing duration. [Schema.org UnitPriceSpecification](https://schema.org/UnitPriceSpecification)

## Final verification

- Production build and Astro type check passed. The npm advisory audit reported zero vulnerabilities. The review added no dependencies.
- Playwright passed 24 of 24 tests in Chrome and 24 of 24 in Edge. An initial run of the new signup network check counted Chrome's delayed favicon request. The final test filters that static resource, and both final runs passed.
- Full-page Chrome screenshots at 390px and 1440px matched the original build byte-for-byte at the default text size.
- Local mobile Lighthouse 13.8.0 scored 100 for performance, 100 for accessibility and 100 for SEO on the build with a configured deployment origin. It measured approximately 0.81 seconds LCP, zero CLS and 3.5 ms total blocking time.
- Live-host metadata responses, public PageSpeed Insights, field INP, Safari, Firefox and manual screen-reader behavior remain unverified.
