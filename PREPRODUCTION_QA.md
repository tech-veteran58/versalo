# Versalo pre-production QA

Verified locally on December 10, 2026. The site and repository have no public deployment from this QA run.

## Build and browser results

| Check | Result |
| --- | --- |
| Clean install with `npm ci` | Passed using the project lockfile |
| `npm run check` | Passed with zero errors, warnings or hints |
| `npm run build` | Passed for the default build, a Netlify-style root URL and a GitHub Pages subpath |
| Playwright in Chrome | 25 passed, 0 failed |
| Playwright in Edge | 25 passed, 0 failed |
| `npm audit` | Zero reported vulnerabilities |
| Netlify configuration | Parsed successfully. Node 24, `npm run build`, output `dist` |

- **Layout** — Inspected full-page captures at 1440px and at a touch-emulated 390px. At 390px, both the viewport and document measured 390px wide. Automated checks also found no horizontal overflow at 320, 375, 768, 1024 and 1440px. Reflow passed at 320px with text enlarged to 200%.
- **Signup and analytics** — Verified empty, whitespace-only and malformed inputs, inline errors and focus on the first invalid field. Invalid submissions, page load and CTA activation produced no events. A valid submission cleared both fields, announced success and produced exactly `{event: "generate_lead", plan: "starter"}`. Desktop double-clicks, repeated mobile taps and repeated programmatic submissions produced no additional events. The URL stayed in place and no signup network request occurred.
- **Keyboard and accessibility** — Verified the skip link, CTA, input tab order, Enter submission, error descriptions and focus on the success message.
- **SEO and assets** — Verified the title, description, robots directives, language, heading structure, favicon, JSON-LD, and Open Graph type, title, description, page URL, image URL, dimensions and alternative text. The configured root and subpath emitted the expected canonical and social URLs. Chrome fetched and decoded the 1200 × 630 image from the corresponding local asset paths, and Playwright checked the PNG response type. Public crawler access remains a post-deployment check.
- **Network and console** — The configured root and subpath browser checks reported zero page or console errors and zero failed responses. The page requested only first-party resources. The social image was fetched separately during verification.

## Performance

Lighthouse 13.8.0 ran locally against the static build with a configured HTTPS origin.

| Preset | Performance | Accessibility | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 100 | 100 | 100 | 809 ms | 0 | 0 ms |
| Desktop | 100 | 100 | 100 | 218 ms | 0 | 0 ms |

The audited navigation transferred 16,425 bytes. The page uses system fonts, inline CSS and SVG, no hydration and no third-party requests. No measured bottleneck justified changing the runtime during this pass. TBT is a lab metric. Field INP and the deployed site's PageSpeed Insights score remain unmeasured.

## Confirmed changes

- The [production review](PRODUCTION_REVIEW.md) records the seven earlier fixes. This run reverified form validation and error recovery, analytics isolation, responsive reflow, metadata URL handling, placeholder indexing protection and monthly pricing markup.
- Added regression coverage for a real desktop double-click, repeated touch input at 390px and the social image response type and alternative text. The first test run rejected a worker-scoped option from the mobile preset. Explicit touch and viewport settings resolved it. Both final runs passed.
- Initialized the local repository on `main`. Reviewed a dry run of Git's publication file list, checked ignore rules for local environment files and generated artifacts, and verified that the lockfile resolves from the public npm registry. GitHub Pages deployment now runs on manual dispatch or after repository opt-in. No remote was added and nothing was published.

## Publish and deploy

1. Create an empty public GitHub repository. Review and commit the source on `main`, add the repository as the Git remote, and push. The [README](README.md#publish-the-source-on-github) includes the commands.
2. Import that repository into Netlify and select `main` for production. The supplied configuration builds with Node 24 and publishes `dist`.
3. Set Netlify's build environment to the final HTTPS origin in `SITE_URL` and `/` in `BASE_PATH`. Deploy or redeploy after setting the final hostname. The placeholder build uses `noindex`.

## Post-deployment checks

1. Load the final HTTPS URL and inspect the canonical, robots and Open Graph values. Open the absolute social image URL without credentials and confirm its response and social preview.
2. Repeat the invalid and valid signup flow on the deployed page with the console and network panel visible. Confirm an empty lead queue before success and exactly one lead after repeated submission.
3. Verify the flow on physical iOS and Android devices. Check Safari, Firefox and screen-reader announcements for the inline errors and success message.
4. Run Google PageSpeed Insights on the deployed URL and record the mobile and desktop results. Review field Core Web Vitals when sufficient data is available.
