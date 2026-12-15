# The website's look is night photos and the orange LGF triangle

**Chosen:** the home page is a scroll through one night out: a lay-by, a petrol station, a forest
road. The pictures are made on our own GPU (SDXL, RealVisXL V5.0), graded day-for-night, and carry a
composited orange slow-vehicle triangle (the LGF sign) with a glow. Headings are Barlow Semi Condensed
700, self-hosted. The sky colour behind the page shifts between the sections as you scroll. A fixed
top bar holds the wordmark, a folding list of the four sections and "Skapa konto" once the hero's
button has scrolled away.

**Why:**

- The LGF triangle is already in the logo, and every EPA drives with one. It is ours; a radar sweep
  and stock glow backgrounds are what every map app uses.
- The triangle is a moment, not a pattern: at most one in view on a screen, never a background,
  bullet or map pin. The logo mark is the only exception, as the brand mark. That is why the open
  section list marks the current section with an orange underline, not a triangle.
- Making the pictures ourselves costs nothing and has no licence to track. They show no faces, no
  number plates and no car badges; the triangle covers the plate.
- Barlow is a condensed sans like road signs, so short Swedish headings can be large on a phone.
  It loads from our own server like the other fonts.
- The sky colours (`data-sky` on each section) are part of the photo grade, not theme colours, so
  they live in the page and not in `packages/theme`.
- Scroll effects use CSS scroll timelines where the browser has them and are off under reduced
  motion. Without them the page reads the same, only still.

**Revisit:** when we have real photos of real EPAs (no faces, no plates), they replace the made-up
ones. The app gets the same look in its own step.

## 2026-12-13: the LGF mark is the status sign on friends' pins

Tom picked the LGF mark (three orange stripes on a small dark round plate, with a white bubble of
three dots over its corner) as the one sign for "this friend has a status". It sits at the top
right of the avatar, shows only while the status is active and is the same for every status. A tap
on the pin opens a small card with the status and how long ago it was set.

Why: one sign says "has a status" at a glance, it is recognisably ours, and it is small enough not
to cover the avatar. The car colour stays in the avatar ring only.

It replaces the text bubble over friends' pins (your own pin keeps its bubble) and the triangle
warning icons: a warning is now a round "!", so the triangle only ever means status.

## 2026-12-15: the true LGF sign where the app shows the world

The orange three-stripe triangle is not the sign an EPA carries. Where the app shows the world, it
now uses the real LGF sign: a red hexagon with an orange triangle inside, in the sign's own colours
(red `#E3202A`, orange `#F47A20`). The shape and colours live once in `packages/theme/src/sign.ts`.

- The waiting sign (`Loader` in the app and on the web) is the sign with a white glint sweeping over
  the triangle; under reduced motion it stands still. In a button it is one colour, so it stays
  visible on the orange button.
- The status sign on friends' pins is the sign itself, without the dark plate.
- The photos carry a smaller, softer sign (`tools/photo-sign`), and the share picture says "Mer än
  bara en triangel".

The brand mark stays the orange stripes: the app icon, the Android themed and notification icons,
the favicon, the wordmark and the landing header mark. A brand mark is drawn, not a road sign, and
the stripes read at 16 px where the hexagon does not.
