# Versalo

Versalo is a static Astro landing page for a fictional Shopify translation product. The Starter signup is a browser-only demo. Form values are cleared after a successful signup and are never sent to a server or written to browser storage.

## Local development

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Astro, usually http://localhost:4321.

## Build and test

```sh
npm run check
npm run build
npm run preview
```

The production output is in `dist/`. Stop the preview server before running Playwright, which starts its own preview server on port 4321.

```sh
npx playwright install chromium
npm run build
npm test
```

On Linux CI, use `npx playwright install --with-deps chromium` if browser system packages are missing. Run the suite with the default root base path. It exercises the production output at all six requested viewport widths. To use an installed Google Chrome instead of downloading Chromium, set PLAYWRIGHT_CHANNEL=chrome in your environment.

## Production URLs

Set `SITE_URL` to the public origin, such as `https://www.yourdomain.com`. Set `BASE_PATH` to the public path prefix, such as `/versalo` on project GitHub Pages. Leave it as `/` for a root deployment. Set these as build environment variables or copy [`.env.example`](.env.example) to `.env` for local builds. Rebuild and redeploy after any changes. The values determine the canonical URL, Open Graph page and image URLs, and internal asset paths. The fallback origin `https://versalo.example` is a placeholder.

The build rejects non-HTTP(S) origins and malformed base paths. Builds using the placeholder origin emit `noindex, follow`. After deployment, inspect the published HTML and confirm that the canonical and Open Graph URLs use your public origin and path. Open the absolute Open Graph image URL to confirm it resolves to the 1200 × 630 PNG.

## Deployment

### Publish the source on GitHub

Create an empty public repository on GitHub. From this directory, initialize a local repository with `git init -b main` if needed. Review `git status --short --untracked-files=all`, then use these commands to commit and push the source.

```sh
git add .
git diff --cached --stat
git commit -m "Add Versalo landing page"
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

The ignore rules cover local environment files, dependencies, build output, Netlify CLI state and Playwright artifacts. Commit the lockfile and `.env.example`.

### Deploy the landing page

- **Netlify** — Import the GitHub repository and select `main` as the production branch. The included `netlify.toml` uses Node.js 24, runs `npm run build` and publishes `dist`. Set the production `SITE_URL` to the final HTTPS origin and `BASE_PATH` to `/` in Netlify's build environment. If the hostname is assigned after the first deploy, set it in Netlify and redeploy.
- **Vercel** — Import the repository with the Astro framework preset. Use Node.js 24, the default Astro build, and the `dist` output. Set the production URL environment variables in the project settings.
- **GitHub Pages** — In repository settings under **Pages**, select **GitHub Actions** as the source. Run the workflow manually from the Actions tab, or set the repository variable `DEPLOY_GITHUB_PAGES` to `true` to deploy on pushes to `main`. The workflow derives the origin and base path from GitHub Pages settings. After changing a custom domain, rerun the workflow.

[Astro deployment documentation](https://docs.astro.build/en/guides/deploy/)

## Verify analytics

1. Open the browser console on a fresh page and run `window.dataLayer`. The page queues no entries on load or CTA click.
2. Submit with an empty name or invalid email. Run `window.dataLayer.filter(item => item?.event === "generate_lead")` and confirm it returns an empty array.
3. Submit a valid name and email. Run the same expression and confirm it returns exactly `[{event: "generate_lead", plan: "starter"}]`.
4. The completed form is disabled for the rest of the page visit. To try another demo signup, reload the page. The queue is in memory and contains no form values. The page does not load a tag manager or send analytics requests. If an integration makes the queue unavailable, the form still completes and the event is not retried.

## Performance

The mobile PageSpeed Insights target is 95 or higher, with a required minimum of 90. Measure against the final public URL after deployment. The page uses system fonts, an inline SVG illustration, inline CSS, and a small signup script. The social preview PNG is referenced in metadata and does not load as part of the visible page.
