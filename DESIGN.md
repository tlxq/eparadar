---
name: epaRadar
description: Night drive, signal orange, and the sign every EPA carries.
---

# Design System: epaRadar

The values live in `packages/theme` and nowhere else, so this file names tokens and never copies numbers. How
screens behave and read: `docs/ux.md`. How the code does it: `.claude/rules/design.md`.

## Overview

**Creative North Star: "One night out"**

A dark road, warm headlights and a bright orange sign. Playful and bold, never childish: rounded headings, pill
buttons, big soft cards, and orange where it matters. Designed in dark first; light mode works just as well.

The app and the website share the look but not the job. The app is a tool used in the dark: calm, quick to read,
familiar. The website's home page tells a story as you scroll through the night, and may be bolder.

The app's structure follows Material 3 with our own fonts and colours. Each phone keeps its own back gesture, safe
areas, text size and reduced motion.

## Colors

All colours: `packages/theme/src/colors.ts`, each with a light and a dark value.

- **Signal orange** (`brand`): the main action and the brand. Dark text on it (`brandText`). As text or an icon on a
  light surface it is `brandOnSurface`.
- **Night** (`background`, `backgroundElement`, `backgroundSelected`): layers of blue-black, not pure black.
- `success`, `warning`, `danger` and `info` carry meaning only, always with a word or an icon.

**The One Orange Rule.** One orange button per screen: the main action.

## Typography

Sizes and weights: `packages/theme/src/typography.ts`. Headings are Fredoka, all other text in the app is Inter.
The website's headings are Barlow Semi Condensed, like a road sign, so short Swedish headings can be large on a phone.

What matters most is biggest: the value over its label, with size and weight doing the work, not bold everywhere.

## Layout

- Spacing only from `packages/theme/src/spacing.ts`. Related things sit close; the gap to the next group is about
  twice as big.
- The main action sits in the bottom third of the phone screen, where the thumb is.
- What the screen is for is visible at once: no banner or extra step in front of it.
- Nothing is wider than the smallest phone, and text is readable there.

## Elevation & Depth

Layers of `background` colours first. A shadow (`packages/theme/src/elevation.ts`) only for what floats over the map or
a photo.

## Shapes

Corners from `packages/theme/src/radius.ts`: buttons are pills, cards use `xxl`. Two signs, never mixed (`docs/decisions/brand-look.md`):

- **The mark**: three orange stripes, only as the brand (app icon, favicon, wordmark).
- **The LGF sign**: a red hexagon with an orange triangle, in `packages/theme/src/sign.ts`. It is the waiting sign, the
  status sign on a friend's pin and the sign on the cars in photos. At most one in view in the website's photos, never
  a background, a bullet or a decoration.

## Components

Use the shared parts in `apps/mobile/src/components` before making a new one; which part for what is in
`.claude/rules/design.md`. Icons are Phosphor only (`docs/decisions/icons.md`).

## Do's and Don'ts

### Do:

- **Do** draw every state: empty, loading, error, done, and every value at its longest.
- **Do** let people pick instead of type, with the likely choice first.
- **Do** show a status as a clear "now" first, then the steps.
- **Do** put a search's recent or likely picks on screen before anything is typed.
- **Do** give the website one big motion moment per page, tied to the scroll, and check it with a thumb on a real phone.

### Don't:

- **Don't** use what every map app uses: radar sweeps as decoration, stock glow backgrounds, blobs.
- **Don't** put everything in boxed cards, centre everything, or give every block the same corner and shadow.
- **Don't** put a screenshot in a frame, or let two sections meet in a hard colour edge.
- **Don't** let motion be only fade-and-rise, or leave an empty screen while scrolling.
- **Don't** show faces, number plates or car badges in made-up pictures.
- **Don't** change, hide or add text when the task is spacing or look.
