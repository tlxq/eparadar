# One set of design tokens for the app and the site, with an orange brand

**Chosen:** every colour, font, size and radius lives in `packages/theme`. The app reads it directly;
the Astro site turns the same values into CSS variables in `BaseLayout.astro` (`--brand`,
`--radius-xxl` and so on), so the two never drift. The look is playful and bold:

- Brand is signal orange `#FF8A3D` with dark text `#0B0E14` on it. In light mode, orange text and
  icons on a surface use `brandOnSurface` (`#9E4710`), because the bright orange is below 3:1 on
  white.
- Headings are Fredoka 600 (`title`, `subtitle`, `display`); body text stays Inter.
- Buttons are pills and cards have radius 24 (`Radius.xxl`).
- The old `accent` colour is gone. Ragg spots use the brand orange; meetups keep their blue through
  the semantic `info` colour and `MapColors.meet`, so the two still look different on the map.
- The avatar palette keeps its order, so nobody's avatar changes colour.

**Why:** the big apps keep one token source that every platform builds from, and a team of two to
five can't keep two hand-made palettes in step. Orange stands out on the dark map, where the old
blue blended in with water and roads, and a rounded heading font gives the app a voice its young
users recognise. The contrast test (`apps/mobile/src/constants/__tests__/contrast.test.ts`) holds
every text and part colour to WCAG AA in both modes, so a token change that fails it can't land.

**What would change it:** a contrast failure we can't fix with an on-surface shade, or the site
needing a token the app doesn't have (then it goes into `packages/theme` too, never into the site
alone).
