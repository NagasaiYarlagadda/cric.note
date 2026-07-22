# Fixes for Automation — cric.note Knowledge Base

> **Purpose:** A durable reference for the automated build-and-deploy pipeline of
> **cric.note** (a Vite + React PWA deployed to GitHub Pages). It records the
> issues encountered while wiring up automation, their root causes, the fixes
> that were applied, and the best practices/pitfalls to avoid repeating.
>
> **Audience:** Future maintainers and Claude, so the same mistakes are not
> re-made when touching deployment, `vite.config.js`, or the GitHub Actions
> workflow.

---

## 1. Project & Automation Context

| Item | Value |
|------|-------|
| App | `cric.note` — AI-powered cross-platform notepad, offline **on-device** AI (no server, no API keys) |
| Stack | Vite 5 + React 18 + `vite-plugin-pwa` |
| Deploy target | **GitHub Pages** (project site → served from `/<repo-name>/`) |
| CI/CD | GitHub Actions workflow: [.github/workflows/deploy.yml](.github/workflows/deploy.yml) |
| Build output | `dist/` (static assets only) |

Because the AI runs fully offline on-device (see commit *"Replace OpenAI with a
fully offline on-device AI engine"*), the app is a **pure static site**. There is
no backend to deploy — GitHub Pages hosting is sufficient and free.

---

## 2. Automation Setup: GitHub Pages Deploy Workflow

### What was added

A GitHub Actions workflow that builds the site and publishes it to GitHub Pages
on every push to `main` (and on manual trigger).

```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:            # allows manual runs from the Actions tab

permissions:                    # least-privilege token scopes required by Pages
  contents: read
  pages: write
  id-token: write

concurrency:                    # never let two deploys race
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm            # cache ~/.npm keyed on package-lock.json
      - run: npm ci             # reproducible install from lockfile
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist            # must match Vite's build output dir

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

### Why it is shaped this way (design rationale)

- **Split `build` / `deploy` jobs** — the official Pages pattern. `build`
  produces an artifact; `deploy` consumes it via `actions/deploy-pages`. Keeps
  deploy permissions isolated to a single small job.
- **`permissions` block is mandatory.** GitHub Pages deployment via OIDC needs
  `pages: write` and `id-token: write`. Without these the deploy step fails with
  a permissions/token error. `contents: read` is enough for checkout.
- **`concurrency: { group: pages, cancel-in-progress: true }`** — prevents two
  overlapping deploys from clobbering each other; a newer push cancels an
  in-flight run.
- **`npm ci` (not `npm install`)** — installs exactly from `package-lock.json`,
  giving reproducible CI builds. Requires the lockfile to be committed (it is).
- **`cache: npm`** on `setup-node` — speeds up installs without a separate cache
  step.
- **`path: dist`** must equal Vite's output directory. If the Vite `build.outDir`
  is ever changed, this must change too.

### One-time repository configuration (NOT in code)

The workflow alone is not enough. In the GitHub repo:

> **Settings → Pages → Build and deployment → Source = "GitHub Actions".**

If this is left on the legacy "Deploy from a branch" setting, the workflow runs
but the site never updates from the artifact. This is a common "the workflow is
green but nothing deployed" trap.

---

## 3. Issues, Root Causes & Fixes

### Issue 3.1 — Blank page / 404 on all assets after GitHub Pages deploy

**Symptom:** Site builds and deploys successfully, but the deployed page is blank
and the browser console shows 404s for `/assets/*.js` and `/assets/*.css`.

**Root cause:** GitHub Pages **project sites** are served from a sub-path,
`https://<user>.github.io/<repo-name>/`, not from the domain root. Vite defaults
to `base: '/'`, so it emits absolute asset URLs like `/assets/index.js`, which
resolve to the domain root (`/assets/...`) instead of `/cric.note/assets/...`.

**Fix:** Set Vite's `base` to the repo sub-path, made overridable via an env var
for custom domains / user sites.

```js
// vite.config.js
export default defineConfig({
  // For GitHub Pages project sites, assets are served from /<repo-name>/.
  // Override with VITE_BASE (e.g. '/' for a custom domain or user.github.io root site).
  base: process.env.VITE_BASE || '/cric.note/',
  // ...
})
```

**Notes / gotchas:**
- The `base` value **must include leading and trailing slashes**: `/cric.note/`.
- If a **custom domain** or a `user.github.io` **root site** is used later, deploy
  with `VITE_BASE=/` (e.g. add `env: { VITE_BASE: '/' }` to the build step) — no
  code change required.
- If the repository is **renamed**, this default (`/cric.note/`) must be updated
  to match the new repo name.

---

### Issue 3.2 — PWA installs but launches to the wrong URL / blank screen

**Symptom:** The installed PWA opens at the origin root and shows a blank page,
or the start URL is wrong under the `/cric.note/` sub-path.

**Root cause:** The PWA manifest had `start_url: '/'`, an absolute path that
points at the domain root — again ignoring the GitHub Pages sub-path. When
installed, the app launches at `/` instead of `/cric.note/`.

**Fix:** Use a **relative** `start_url` so it resolves against the manifest's own
location (which lives under `base`).

```js
// vite.config.js → VitePWA({ manifest: { ... } })
manifest: {
  // ...
  start_url: '.',   // was '/', which broke under the /cric.note/ sub-path
  // ...
}
```

**Why `'.'` works:** A relative `start_url` is resolved relative to the manifest
URL. Since the manifest is emitted under `base` (`/cric.note/`), `'.'` correctly
starts the app at `/cric.note/`. This keeps the manifest portable across
sub-path, custom-domain, and root-site deployments.

---

### Issue 3.3 — Stale "OpenAI" references after going fully offline (cleanup / correctness)

**Symptom / risk:** The codebase migrated from OpenAI to a fully offline
on-device AI engine, but a stale comment and rule remain in the Workbox config:

```js
// vite.config.js → VitePWA({ workbox: { ... } })
workbox: {
  globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
  // Never cache API calls to OpenAI          <-- STALE: there are no OpenAI calls anymore
  navigateFallbackDenylist: [/^\/api/],       <-- dead rule: app makes no /api requests
},
```

**Root cause:** The `navigateFallbackDenylist` and its comment were written when
the app called the OpenAI HTTP API. After the offline migration there is no
network AI call, so the rule is dead code and the comment is misleading.

**Recommended solution (not yet applied):**
- Delete the misleading comment.
- Either remove `navigateFallbackDenylist: [/^\/api/]` entirely (no `/api` routes
  exist), **or**, if kept for defensiveness, note that the regex `/^\/api/` does
  **not** account for the `base` sub-path and would need to be `/^\/cric\.note\/api/`
  to match anything real. Simplest correct action is removal.

**Lesson:** When ripping out an external dependency, grep the whole repo for its
name (`grep -ri openai .`) and clean up caching/CSP/proxy/env rules that only
existed to support it.

---

## 4. Best Practices Established

1. **Never hardcode the deploy sub-path assumption in two places.** `base` in
   Vite is the single source of truth for asset paths; the PWA `start_url` is kept
   relative (`'.'`) so it inherits `base` automatically.
2. **Keep `base` env-overridable** (`process.env.VITE_BASE || '/cric.note/'`) so
   the same code deploys to a project site, a custom domain, or a root site
   without edits.
3. **Use the official two-job Pages pattern** (`upload-pages-artifact` +
   `deploy-pages`) rather than pushing to a `gh-pages` branch — it is
   first-class, uses OIDC, and requires no personal access token.
4. **Pin action major versions** (`@v4`, `@v3`) for stability; bump deliberately.
5. **`npm ci` + committed `package-lock.json`** for reproducible CI builds.
6. **Least-privilege `permissions`** — grant only `contents: read`, `pages: write`,
   `id-token: write`.
7. **`concurrency` group with `cancel-in-progress`** to avoid racing deploys.
8. **Relative URLs in the manifest** (`start_url`, icon `src`) so the PWA is
   sub-path-portable. Note the icons already use relative `icons/icon-192.png`.

---

## 5. Common Pitfalls (Checklist)

- [ ] **Forgot to set Pages source to "GitHub Actions"** → workflow is green but
      site never updates. (Repo Settings, one-time.)
- [ ] **`base` missing or wrong** → blank page, 404 on `/assets/*`. Must be
      `/<repo-name>/` with both slashes.
- [ ] **Absolute `start_url: '/'`** → installed PWA opens the wrong URL.
- [ ] **Missing `permissions` block** → deploy fails with token/permission error.
- [ ] **`upload-pages-artifact` `path` ≠ Vite `outDir`** → empty/incorrect deploy.
- [ ] **Repo renamed but `base` not updated** → all assets 404 again.
- [ ] **Custom domain added but `VITE_BASE` not set to `/`** → assets 404 under
      the wrong sub-path.
- [ ] **Stale external-service config left behind** after removing OpenAI (see 3.3).
- [ ] **Service worker serving stale assets** — `registerType: 'autoUpdate'` is set,
      but users may need a reload after a deploy for the new SW to activate.

---

## 6. Troubleshooting Guide

| Symptom | Likely cause | Where to look |
|---------|-------------|---------------|
| Blank page, `/assets/*` 404 | Wrong/missing `base` | `vite.config.js` → `base` |
| Workflow green but site unchanged | Pages source not "GitHub Actions" | Repo Settings → Pages |
| Deploy step fails on permissions | Missing `permissions` scopes | `deploy.yml` → `permissions` |
| Installed PWA opens wrong URL | Absolute `start_url` | `vite.config.js` → manifest `start_url` |
| Old version keeps loading | Service worker cache | Hard reload; verify `registerType: 'autoUpdate'` |
| Two deploys collide | No concurrency guard | `deploy.yml` → `concurrency` |
| Build works locally, fails in CI | `npm install` drift vs lockfile | Use `npm ci`; commit `package-lock.json` |

**Quick local verification of a production build under the sub-path:**

```bash
npm run build
npm run preview   # serves dist/ with the configured base; open the printed URL
```

**Deploying to a custom domain / root site (no code change):**

```bash
# In deploy.yml, add to the build step:
#   env:
#     VITE_BASE: '/'
# and add a public/CNAME file if using a custom domain.
```

---

## 7. Lessons Learned (for future automation work)

1. **GitHub Pages project sites live under a sub-path.** Any static-site tooling
   (Vite, CRA, Next export, etc.) must be told its base path, and *every*
   absolute URL in app config (manifest, sitemap, OG tags) inherits this problem.
   Default to relative URLs; centralize the base path in one config value.
2. **PWA manifests are resolved relative to their own URL** — prefer relative
   `start_url`/`scope`/icon paths so the app survives moving between sub-path and
   root deployments.
3. **The workflow is only half the deploy.** The repo's Pages *source* setting is
   the other half and is invisible in code — document it (done here) so it is not
   forgotten on a fresh clone/fork.
4. **Removing a dependency is not done until its config residue is gone.** Grep
   for the old service's name and purge caching/proxy/CSP/env rules.
5. **Make environment-specific values overridable via env vars**, not
   find-and-replace edits — it keeps `main` deployable everywhere.

---

## 8. Change Log (this automation effort)

| Change | File | Type |
|--------|------|------|
| Added GitHub Pages CI/CD workflow | `.github/workflows/deploy.yml` | New automation |
| Added `base: process.env.VITE_BASE \|\| '/cric.note/'` | `vite.config.js` | Fix (Issue 3.1) |
| Changed manifest `start_url` `'/'` → `'.'` | `vite.config.js` | Fix (Issue 3.2) |
| *(Recommended)* Remove stale OpenAI Workbox comment/rule | `vite.config.js` | Cleanup (Issue 3.3) |
