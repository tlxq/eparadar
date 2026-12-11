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
