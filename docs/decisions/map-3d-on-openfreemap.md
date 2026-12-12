# The 3D map stays on OpenFreeMap

**Chosen (2026-12):** the map keeps OpenFreeMap tiles and gets its 3D look from MapLibre itself: a
gentle default tilt, extruded buildings, light and sky, a light style in light mode and a dark one in
dark mode (`apps/mobile/src/features/map/map-style.ts`, `map-html.ts`). It follows the app's color
scheme.

**Why:** free, no API key, no billing account, and no per-load cost that grows with the user count.
A paid map provider gives richer 3D, but the app is a free school-to-launch project with a tight
budget. Costs of the paid route, for later:

- WebView (JS map): 50k loads a month free, then about $5 per 1000.
- Native SDK: 25k monthly users free, then $4 per 1000.

**What would change it:** hand-made 3D landmarks for popular EPA spots, or monthly users close to
the free limit of a paid provider with a revenue to match. Then the native SDK is the cheaper way in.
