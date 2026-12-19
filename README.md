# Akshaj’s Loadout

An interactive developer portfolio. Inspect the fictional Cinder-01 collectible, rotate project cores in the loadout, and explore Akshaj’s developer dossier.

![Desktop preview showing the Cinder-01 collectible and the portfolio introduction](docs/preview.webp)

## Run locally

Use Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

Open [the local development preview](http://127.0.0.1:5173/). The development server binds to localhost.

## Build and preview

```sh
npm run build
npm run preview
```

Open [the local production preview](http://127.0.0.1:4173/). The build type-checks the TypeScript and writes a static site to `dist/`. Serve that directory over HTTP. The build uses relative asset paths so the same output can be served at the domain root or under a repository subpath. This repository tracks `dist/`, so rebuild it after changing source files.

## Project structure

- `src/scene/` contains the Three.js scenes, gun choreography, and shared project-core renderer.
- `src/projects.ts` and `src/profile.ts` hold the project and profile content.
- `public/assets/` holds the local textures, thumbnails, and font.
- `docs/preview.webp` is a screenshot from the running site.

React and Framer Motion handle the interface. React Three Fiber and Three.js render the models, and GSAP drives the entrance and scroll sequences. The site requires no API keys or backend. External destinations open when selected. WebGL previews have static artwork fallbacks.

The bundled Inter font is distributed under its [SIL Open Font License](public/assets/Inter-LICENSE.txt).

## Brand assets

The supplied SVG wordmarks and AK monograms, browser and touch icons, and amber social card are in `public/assets/brand/`. Equipping Qravikon switches the site marks to violet to match its project core. Set `SITE_URL` to the full deployed homepage URL when building for a public host. Vite uses it to create absolute social-preview URLs, including any repository subpath. For local previews, those URLs resolve relative to the page.

## Pre-production checks

```sh
npm ci
npx playwright install chromium firefox webkit
npm run lint
npm run typecheck
npm run build
npm run preview
# In another terminal, with the production preview running:
npm test -- --project=chromium --project=webkit
# Run Firefox as well on a host that can launch its engine:
npm test -- --project=firefox
```

The regression suite exercises all six requested widths, project and parts inspection,
keyboard focus, accessibility scans, failure recovery, motion preferences, and touch
input. Results and screenshots go to the ignored `verification/prelaunch/` directory.
See `PRELAUNCH_AUDIT.md` for measured results and host limitations.

## Vercel configuration (deployment requires approval)

Use Node.js 22.12 or newer, the Vite framework preset, `npm run build`, and `dist`
as the output directory. Navigation uses `#loadout`, `#projects`, and `#about`, so
no catch-all rewrite is needed. `vercel.json` configures security headers.

Once the public domain is decided, set `SITE_URL` to its absolute homepage URL in
Vercel's production environment. The build generates the canonical link, absolute
social image URLs, ProfilePage/Person structured data, sitemap, and robots directive
from that value. Local builds work without it and warn that URL-based metadata is
omitted. A Vercel production build fails without `SITE_URL` to prevent accidentally
publishing incomplete metadata. The local build does not contain a fabricated domain.

Verify headers, canonical URLs, redirects, and social-card fetching on the approved
hosting environment after deployment. There is no contact-form backend, API secret,
or user-submitted server input in this portfolio; contact links use email and social
services. Never put secrets in `VITE_*` variables, which are public client values.
