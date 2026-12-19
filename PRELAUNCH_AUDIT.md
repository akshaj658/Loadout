# Prelaunch audit — 19 December 2026

## Scope and architecture

This is a single-page React 19/Vite portfolio with fragment navigation (`#loadout`, `#projects`, `#about`), GSAP/Framer Motion transitions, a procedural React Three Fiber hero, a shared WebGL project-card canvas, and project-detail dialogs. Assets are local. There is no backend, contact form, user input sent to a server, or secret required by the client. Existing uncommitted content and asset changes in `index.html`, `src/main.tsx`, `src/profile.ts`, `src/projects.ts`, `public/assets/`, and `dist/` were present before the audit and were preserved.

## Confirmed findings and fixes

| Severity | Finding and evidence | Fix |
| --- | --- | --- |
| High | Blocking `localStorage` caused a blank page (`SecurityError`, no React root). | Guarded reads and writes in `src/motionPreference.ts`; motion control remains functional for the session. |
| High | Parts index claimed to be modal, but Shift+Tab escaped it at all six baseline widths. | Rendered it in a native modal dialog through a portal, wrapped focus, retained Escape and focus return in `src/PartsInspector.tsx` and `src/parts.css`. |
| High (development environment) | `npm audit` reported a critical Vite 5 advisory plus an esbuild advisory. | Upgraded only Vite to patched 6.4.6; `npm audit` now reports zero vulnerabilities and build/browser checks pass. The public build does not run the Vite development server. |
| Medium | The mobile menu could remain open after Escape in WebKit when the pointer click left focus outside the header. | Added document-level Escape handling and focus restoration in `src/main.tsx`. |
| Medium | A failed optional project canvas or project-detail chunk could remove content without a useful recovery state. | Added `src/OptionalContentBoundary.tsx`; cards retain poster art, and details show a recoverable dialog. |
| Medium | Scene and detail model kept animation work eligible when the document was hidden; the hero also ran continuously behind the opaque entrance. | Added `src/usePageVisible.ts` and stopped continuous hero frames during the hidden intro, while resuming the reveal and visible interactive scenes. Existing model geometry, textures, and movement were retained. |
| Medium | No `robots.txt`, sitemap generation, canonical URL, structured data, or deploy-time URL guard. | Added `vite.config.ts` generation from `SITE_URL`, `.env.example`, and production guard. Verified with an isolated test URL; no public URL has been decided. |
| Medium | No versioned production security headers. | Added `vercel.json` with CSP, no-sniff, frame, referrer, and permissions headers; browser-tested the CSP with local scenes and dialogs. |
| Low | An inline script conflicted with the new CSP; project screenshot lacked explicit dimensions; search focus had no explicit indicator. | Moved script to `public/scroll-restoration.js`; added screenshot dimensions/lazy loading and an input focus outline. |
| Low | No repository lint, browser regression, or repeatable audit commands. | Added ESLint, Playwright and axe checks, scripts, and `README.md` instructions. |

No broken internal routes, horizontal overflow at the requested widths, console exceptions in the tested production journeys, failed local requests, or axe WCAG A/AA rule violations were found after fixes. Baseline screenshots were inspected for each requested width; no visual redesign was needed.

## Measured performance

Lighthouse was run on the local production preview in mobile mode with simulated slow network and 4× CPU throttling. Results are individual lab runs, not field Core Web Vitals. The main thread cost is highly variable on this host, so the apparent score improvement in one run is not repeatable.

| Metric | Baseline | Updated run 1 | Updated run 2 |
| --- | ---: | ---: | ---: |
| Performance score | 69 | 90 | 69 |
| LCP | 1.2s | 3.0s | 1.1s |
| CLS | 0 | 0 | 0 |
| Total blocking time | 4,480ms | 250ms | 6,380ms |
| Accessibility / best practices / SEO | 100 / 100 / 92 | 100 / 100 / 100 | 100 / 100 / 100 |

Lighthouse captures the loading artwork and is sensitive to when the procedural scene initializes. LCP ≤2.5s is **not consistently verified**; INP ≤200ms is **unverified**, because this local lab has no field interactions. The startup CPU trace is in `verification/prelaunch/startup.cpuprofile` (ignored audit artifact). Keeping the full authored 3D scene avoids sacrificing the creative experience solely for a benchmark. Real-device and field measurements remain necessary before claiming the performance targets.

## Browser, viewport, and functional verification

Chromium and WebKit Playwright journeys passed at **375, 390, 768, 1024, 1440, and 1920px**. Each width covered entrance/reduced motion, hero controls, modal focus, parts search and selection, core hotspots, gun keyboard and pointer controls, mobile navigation when applicable, project selection and three detail dialogs, model layer tabs and keyboard control, dossier tabs, copy contact, fragment navigation, and axe scans on multiple states. Screenshots are in `verification/prelaunch/` (ignored). No horizontal overflow was found at these widths. Additional checks cover 320px reflow, 667×375 landscape, all 324 selectable parts, context loss, optional chunk failure, and touch pinch; the final full run passed 29 tests, with one WebKit touch test skipped because CDP touch emulation is Chromium-only.

Firefox's installed Playwright build could not launch on this macOS host (`Could not find profile folder`), including with a workspace-local profile. Firefox behavior is **unverified**. WebKit is a useful Safari-engine check but does not replace testing on physical iOS hardware. External GitHub destinations and both demos returned HTTP 200. LinkedIn returned HTTP 429 to an automated request; it remains unverified. No intrusive requests were made.

## Security and production checks

Source, config, and static output were scanned for common private-key and token patterns; zero matches. `npm audit` reports zero vulnerabilities after the Vite update. The current site has no contact-form endpoint to protect or validate. The deployment CSP was exercised against the local production preview; no policy violations were observed in the tested flows. Security headers themselves must be verified on Vercel after an approved deployment. Vercel settings use the Vite build and `dist` output; fragment navigation needs no server rewrite.

## Remaining limits and deployment assessment

The public URL is undecided. Production builds intentionally fail without `SITE_URL`; once chosen, it must be set in Vercel's production environment so the canonical link, absolute social image URL, structured data, robots directive, and sitemap contain the real domain. The generated metadata was verified using `https://audit.invalid/` only in an isolated temporary build, never added to the site. Live social-card fetching and real-domain redirects cannot be checked until deployment. Physical mobile devices, Firefox on another host, field INP, and stable LCP are outstanding.

**Assessment:** The code and local production build passed the final required checks and are ready for review, subject to the public URL and the remaining host-specific checks above. The site has **not been deployed or published**. Deployment requires explicit approval.
