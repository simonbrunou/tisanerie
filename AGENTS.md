# AGENTS.md

This file provides guidance to coding agents (Claude Code, Codex) when working with code in this repository. It is the single source of truth: `CLAUDE.md` only imports it, so edit this file.

## Commands

One Node major is pinned in three files: `.nvmrc` (the Node CI runs), every `FROM node:` line of the `Dockerfile` (the Node production builds on) and `@types/node` in `package.json`. `scripts/check-node-pins.sh` fails CI when their majors differ, and the `Node.js` group in `renovate.json` moves the three in one PR. The dev shell needs no edit: `flake.nix` reads the major from `.nvmrc` and runs `nodejs_<major>` from the locked nixpkgs, and `.envrc` watches `.nvmrc`, so direnv rebuilds the shell on the next entry. A check warning that the shell runs another major means the shell has not reloaded: run `direnv reload` or start a new `nix develop`. When the shell fails to build naming a missing `nodejs_<major>`, the locked nixpkgs lacks that major: run `nix flake update`. Astro 7 requires Node ≥ 22.23.4 (since 7.4.2); `node_modules/astro/bin/astro.mjs` refuses to start on an older one.

- `npm install` — install dependencies
- `scripts/check-node-pins.sh` — check that the Node pins name one major (runs in CI)
- `scripts/check-renovate-config.sh` — validate `renovate.json` with Renovate's validator, then run Renovate locally on it, which resolves its presets (the validator accepts a misspelled one), and fail on any warning that run logs, both in the image renovate/renovate-config runs, through Docker; its `RENOVATE_IMAGE` must match that image (runs in CI through `.forgejo/workflows/renovate-config.yml`). Its tests that need Docker run only with `RENOVATE_CONFIG_TESTS=1 npx vitest run scripts/check-renovate-config.test.ts`
- `npm run dev` — Astro dev server at `http://localhost:4321/fr/`
- `npm run build` — static build to `dist/`
- `npm run preview` — serve the built site
- `npm run typecheck` — `astro sync`, which generates the gitignored `.astro/types.d.ts`, then `tsc --noEmit --runExternalCode` (runs in CI). TypeScript 7.1+ reads `.astro` files through `@astrojs/ts-content-mapper`, registered in `tsconfig.json` under `contentMappers`; `--runExternalCode` lets `tsc` run that package. When every `.astro` file fails with `astro1001 … convertToTsx is not a function`, `package-lock.json` pairs `@emnapi/core` 2 with `@emnapi/runtime` 1 under `@astrojs/astro2tsx` (#168): run `npm update` to resolve the pair again, which can also update unrelated packages within their ranges
- `npm run test` — Vitest single run (runs in CI)
- `npm run test:watch` — Vitest watch mode
- Run a single test file: `npx vitest run src/lib/matcher.test.ts`
- Run tests by name: `npx vitest run -t "scoreHerb"`

CI (`.forgejo/workflows/ci.yml`) runs the Node pin check → `npm ci` → typecheck → test → build on a push to `main` and on a PR into `main`, on the self-hosted Forgejo (`git.sbrn.eu`), the source of truth; the GitHub repository is a push mirror. `.forgejo/workflows/renovate-config.yml` runs `scripts/check-renovate-config.sh` and its tests when a push to `main`, or a PR into `main`, changes `renovate.json`, the script, its test or the workflow. Both workflows give `push` and `pull_request` the same filters, so a push to any other branch starts no `push` run: its commits get CI only from the `pull_request` runs of its PR into `main`, which start when the PR opens and on each later push to it. Production deploys happen on Coolify (self-hosted): a Forgejo webhook on push to `main` makes Coolify rebuild the multi-stage `Dockerfile` (Node → Caddy 2) and serve the static output through Caddy using `Caddyfile`. Public traffic reaches the container through a Cloudflare Tunnel (`cloudflared`) pointed at the service on the Docker network — TLS terminates at Cloudflare's edge, the origin speaks plain HTTP on port 80, and no public port is exposed on the host. There is no local deploy command — `docker build -t tisanerie .` reproduces the production image locally.

## Architecture

### Astro 7 static site + React islands
Pages are `.astro`; interactive components (`NeedPicker.tsx`, `SearchBox.tsx` / `SearchResults.tsx`, `BrewingTimer.tsx`, `ThemeToggle.tsx`) are React, hydrated with `client:load`. Output is fully static — no SSR.

### Bilingual routing (FR default, EN second)
`astro.config.mjs` sets `prefixDefaultLocale: true`, so even French URLs carry `/fr/`. `src/i18n/routes.ts` owns the localized URL segments (`besoins`↔`needs`, `plantes`↔`herbs`, `decouvrir`↔`discover`, `recherche`↔`search`, `a-propos`↔`about`, `proprietes`↔`properties`, `afflictions`↔`afflictions`).

- Build internal links with `localizedPath(lang, key, slug?)`. **Never hardcode `/fr/...` or `/en/...`.**
- The locale switcher uses `swapLocaleInPath()`.
- `routeSegments` only builds links — it does not generate routes. If you rename a segment, you must also move the corresponding folder under `src/pages/{fr,en}/` to match.
- `trailingSlash: 'always'` and `build.format: 'directory'` are set; keep internal links ending in `/`.

### Page-pair pattern
Each user-facing page exists as two thin route files (`src/pages/fr/<segment>/[slug].astro` and `src/pages/en/<segment>/[slug].astro`) that both delegate to a shared body component in `src/components/pages/*Page.astro` (`HerbPage`, `NeedPage`, `TaxonPage`, `DiscoverPage`, `SearchPage`, `AboutPage`). The route files typically contain nothing more than `getStaticPaths` and `<SharedPage lang="fr|en" … />`. `src/pages/index.astro` is a meta-refresh + `navigator.language` redirect that picks FR/EN; it carries its own OG/Twitter tags so crawlers that don't follow the redirect still get a rich preview.

### Content collections are the data model
`src/content.config.ts` defines two Zod-validated collections:

- **`herbs`** — one JSON per plant in `src/content/herbs/*.json`. Bilingual fields `{ fr, en }`, brewing params, plus three taxonomy arrays:
  - `benefits` — needs it helps (required, non-empty)
  - `primaryBenefits` — subset of `benefits` that this herb is particularly strong for
  - `properties` — herbalist traits (`adaptogen`, `carminative`, …)
  - `afflictions` — symptoms (`insomnia`, `bloating`, …)
- **`needs`** — one JSON per need in `src/content/needs/*.json`. Each has exactly one `benefit` key plus optional `blends`.

The allowed keys for `benefits`, `properties`, and `afflictions` are enumerated as Zod enums in `src/content.config.ts`. **Adding a new key requires:** update the enum in `src/content.config.ts` **and** its duplicated copy in `src/content/content.test.ts` (the test recreates the enum to avoid importing `astro:content`, and nothing guards the drift — the config copy gates `npm run build`, the test copy gates `npm run test`), plus matching translations in `src/i18n/fr.json` and `src/i18n/en.json` under the `property.<key>` or `affliction.<key>` namespace — `searchItems.ts` and `HerbPage.astro` look them up via `` t(lang, `property.${key}`) ``. (The `scaffold-herb` skill, `.claude/skills/scaffold-herb/SKILL.md`, automates this.)

Adding a herb or need is just dropping a JSON file; the build regenerates all pages. The build fails if the schema doesn't match.

### Matching & ranking
`src/lib/matcher.ts` is the single ranking algorithm. `scoreHerb` awards **2 points** for a `primaryBenefits` hit and **1 point** for a `benefits` hit; ties break by `popularity` (0–100). `herbsForNeed(herbs, need, limit)` is the entry point used on need pages.

### Derived taxonomy pages
`src/lib/taxons.ts` computes the set of `properties` / `afflictions` actually in use across all herbs, so `src/pages/{fr,en}/{proprietes,properties,afflictions}/[slug].astro` only emits pages for keys that at least one herb uses.

### Search index built at compile time
`src/lib/searchItems.ts` assembles a flat `SearchItem[]` (herbs + needs + properties + afflictions) with bilingual haystacks. It's serialized into the page payload; Fuse.js runs in the browser inside `SearchBox.tsx` / `SearchResults.tsx`.

### Layout, SEO, SW, theme
- `src/layouts/Base.astro` handles canonical URLs, `hreflang` alternates (via `swapLocaleInPath`), OG/Twitter tags, and the optional Cloudflare Web Analytics beacon (gated on `PUBLIC_CF_ANALYTICS_TOKEN` + `PROD`).
- `src/lib/jsonld.ts` builds breadcrumb + entity schema.org objects; pass them to `Base.astro` via the `jsonLd` prop.
- Dark mode: Tailwind `darkMode: 'class'`. `public/theme-init.js` sets the class pre-paint and is re-run across Astro view transitions via the `data-astro-rerun` attribute in `Base.astro` — don't remove that attribute.
- Service worker: `public/sw.js` + `public/sw-register.js` provide offline fallback to `public/offline.html`. `Caddyfile` serves the SW with `Cache-Control: max-age=0, must-revalidate`, hashed `/_astro/*` assets as immutable for a year, and emits the security headers (CSP, HSTS, COOP/CORP, etc.) at the edge.

### Path alias & tests
- `~/` resolves to `src/` in both Astro (`tsconfig.json` `paths`) and Vitest (`vitest.config.ts`). Prefer `~/lib/…` over relative imports.
- Tests live alongside source. `vitest.config.ts` has two projects. The `node` project runs `src/**/*.test.ts` and the repo scripts' `scripts/**/*.test.ts` in a Node environment (no DOM). The `islands` project runs React island tests, `src/**/*.test.tsx`, in jsdom; Vite's oxc transform compiles their JSX with React's automatic runtime, set under `oxc` in that project (not `esbuild`, which Vitest 5 ignores). Run one project with `npx vitest run --project islands`. When a change alters what an island renders or does, add a render test in `<Island>.test.tsx` beside it, following `src/components/BrewingTimer.test.tsx`, on top of extracting its pure logic into a function tested in a `*.test.ts`.

### i18n copy
All UI strings live in `src/i18n/fr.json` and `src/i18n/en.json`. Access them with `t(lang, key, params?)` from `src/i18n/utils.ts`; missing keys fall back to English, then to the key itself.

## Content conventions

The site is informational, not medical advice (see `README.md`). `src/components/SafetyNote.astro` renders herb warnings — don't strip them from pages.

## Agent skills

### Issue tracker

Forgejo issues on `git.sbrn.eu` via the `fj` CLI (`-R origin` for issues, `-H git.sbrn.eu` for PRs and labels), with the REST API for JSON reads and blocking links. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one root `GLOSSARY.md` plus `docs/adr/`. See `docs/agents/domain.md`.

## Merge authority

Agents may merge their own PR without asking once all three hold:

- a code review ran on the diff (the `code-review` skill or the `pr-review-toolkit:code-reviewer` agent) and you fixed its real findings, nits aside (the global agent rules define a nit);
- CI is green on the pushed SHA;
- the pushed SHA has no conflict with `origin/main`. Run `git fetch origin` right before merging, then check that `git merge-tree --write-tree origin/main <pushed SHA>` exits 0.

When the branch is behind `main` but has no conflict, merge it as it is. The accepted risk is that two PRs that pass on their own can break `main` together. The CI run on the newest `main` commit shows such a break.

After every merge, check whether the CI run on `main` tests anything new. `fj pr -R origin merge` prints no merge sha; `python3 -I ~/.agents/skills/forgejo-issues/scripts/forgejo.py get tisanerie#<n>` prints it as `merge_commit_sha`. Run `git fetch origin`, then `git rev-parse <merge sha>^{tree} <pushed SHA>^{tree}`. Two different hashes mean the merge commit holds files CI has not tested together: wait for the run on `main` (`python3 -I ~/.agents/skills/forgejo-issues/scripts/forgejo.py ci tisanerie --follow main`) and fix a red one in a new PR. The same hash twice means the merge commit holds the files CI passed on the pushed SHA, so skip the wait. The skip relies on the PR run checking out the pushed SHA itself, and on the `push` run on `main` repeating the PR run's jobs and steps. Before skipping, read `.forgejo/workflows/` at the pushed SHA (`git show <pushed SHA>:.forgejo/workflows/<file>`). When a job, step or trigger filter there differs between `push` and `pull_request`, an `if:` that reads `github.event_name` or `github.ref` included, wait for the run on `main` even though the hashes match.

On a conflict, merge `origin/main` into the branch, resolve it, run `npm ci && npm run typecheck && npm run test && npm run build`, push, wait for CI on the new head, and check all three conditions again.

The user accepts the production deploy that the merge triggers. The site is static and stores no data on the server: the theme preference lives in the visitor's browser (`localStorage`), which replacing the server's files does not clear.

After the merge, check the deploy: `~/Projects/homelab-stacks/scripts/coolify-deploy-status.sh vdvbuytzied4n6g7hzqej65y <merge sha>` exits 0 (exit 3 means still deploying: run it again a few minutes later), then `curl -s -o /dev/null -w '%{http_code} %{content_type}\n' https://tisanerie.app/` prints `200 text/html`.
