# Site handoff: preserve the design, tighten the implementation

This repository holds the NWBB fallback implementation for review and recovery. It does not authorize or perform a live deployment.

## Design contract

Keep the existing layout, section spacing, typography, backgrounds, photographs, phone graphics, reel placements, and visible copy. Tailwind remains configured. Distinct phone graphics can share a page; repeat use of the same editorial image on a page is prohibited. The intentional header/footer branding is exempt. Do not remove the homepage's four-step graphic or the digital page's two different phone graphics.

## Implementation

- Added `app/lib/metadata.ts` and applied route-specific canonical, Open Graph, and Twitter metadata to public pages. Shared social artwork remains available on generated jail/city routes, and Yellowstone retains its custom Open Graph image.
- Added correct intrinsic dimensions and missing image attributes, including all eleven gallery images and two community photos. Source files, crops, and placements are unchanged.
- Added `app/components/hero-reel.tsx` for shared reel playback. It honors reduced motion and exposes a keyboard-accessible play/pause control on interaction. Both reel containers now use valid figure/caption markup without changing their geometry.
- Changed the interactive county SVG's role to a labeled group. County buttons retain keyboard activation and pressed state. Facility radios now support arrow keys, Home/End, and a single tab entry point.
- Moved custody-dialog markup into a body portal, trapped focus, made the background inert, and restored focus on Escape, close-button, and backdrop closing. Backdrop mouse handling prevents native focus from overriding restoration.
- Removed the hand-maintained facility `pagePath` override. Internal links now derive from the jail registry.
- Made the existing “Facility details” and “inmate lookup” text in `/jails` cards link to the configured official resources, preserving the wording and layout.
- Removed unused CSS selector branches, the duplicated hero-reel base block, retired hub-map data, and unused type exports. Retained public assets, active phone artwork, Tailwind, and live dynamic selectors.
- Updated Next.js and its ESLint config to 16.3.8, ESLint to 9.39.5, and patched compatible transitive dependencies. The generated `next-env.d.ts` gains the root-params type import required by the newer framework.
- Added rendered-page regression cases, browser interaction cases, and browser checks in CI. Lint now fails on warnings.

The application requires the framework packages listed in its existing development-dependency classification during production builds.

## Validation

Run with Node.js 22 and npm 11:

```bash
npm ci
npm run typecheck
npm run lint
NEXT_PUBLIC_SITE_URL=https://example.test NEXT_TELEMETRY_DISABLED=1 npm run build:production
npm test
npx playwright install chromium
npm run test:browser
```

If Chromium is already installed, use its path instead of downloading a browser:

```bash
CHROMIUM_PATH=/usr/bin/chromium npm run test:browser
```

Run build/test commands sequentially; each integration runner builds and starts its own temporary production server. Linux CI installs Chromium with its system dependencies.

At the time this handoff was written, typecheck and lint passed; production build passed; rendered-page and browser interaction cases passed. Browser tests cover county selection, dialog focus and closing paths, facility radio navigation, reduced-motion playback controls, and desktop/mobile hero placement.

The stylesheet size and screenshot comparisons documented during the original review are historical measurements, not a current visual audit. Full-page comparisons covered `/`, `/about`, `/digital-bail-bonds`, `/service-areas`, `/jails`, and `/locations/billings-bail-bonds` at desktop and mobile widths.

## Remaining items

- Recheck package audit findings before release. No verification was disabled and no incompatible downgrade was applied during the original review.
- Regional `/service-areas` resource listings still choose an internal jail guide or a single official destination. Showing every configured official link alongside each regional item requires additional visible links. That change is deferred to preserve the current copy/layout. Official resources remain in the interactive county cards and jail guides; the `/jails` directory exposes them too.
- Unreferenced public files are retained because this fallback repository may be used to transfer work into another site implementation. Removing assets without checking those references could break pages.

For a live build, set `NEXT_PUBLIC_SITE_URL=https://nwbailbonds.com`, rebuild with `npm run build:production`, and repeat the route/contact checks before deployment. Never publish a build using the test canonical origin.
