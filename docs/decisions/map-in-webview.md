# The map is MapLibre in a WebView

**Chosen (2026-09):** the map is a web page inside a WebView (`apps/mobile/src/app/(tabs)/karta.tsx`).
It started as Leaflet with OpenStreetMap tiles and moved to MapLibre GL with an OpenFreeMap dark
style. MapLibre's JS and CSS are inlined from the `maplibre-gl` package at install time
(`apps/mobile/scripts/inline-maplibre.mjs`), not loaded from a CDN.

**Why:** no Google Maps API key or billing account, and one map that works the same on Android and
iOS. Inlining means the map works without a third-party script host and the version is pinned and
scanned (`tools/osv-gate --ships maplibre-gl`). The same page runs on the web in a sandboxed frame (`web-app.md`).

**What would change it:** a native MapLibre module once the WebView is the slow part of the map
screen, measured on a phone.
