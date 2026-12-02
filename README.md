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

The supplied PNG and its responsive WebP wordmarks, favicon, app icon, and social card are in `public/assets/brand/`. Set `SITE_URL` to the full deployed homepage URL when building for a public host. Vite uses it to create absolute social-preview URLs, including any repository subpath. For local previews, those URLs resolve relative to the page.
