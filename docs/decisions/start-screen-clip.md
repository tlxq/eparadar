# The start screen plays a stock night clip

**Chosen:** the start screen shows an 8-second night clip of a car driving towards the camera
(Pexels video 15821917, about 300 KB, 540 wide, no sound). The clip loops behind a dark gradient.
The file holds the first 3.5 seconds of the stock clip played forward and then backward, slowing to a
stop at each turn, so the loop has no visible jump. The cut comes before the orange cone shows again
behind the door post, because a cone that comes back gives the loop away.
Login, sign-up and forgot password show the clip's first frame blurred at the top. Wide web gets the
clip as a panel beside the form. Pressing "Skapa konto" or "Logga in" flashes the headlights (80 ms in,
220 ms out) together with the light haptic.

**Why:**

- The big apps open on something alive, not on centred text on a plain background.
- The Pexels licence allows use in an app with no credit and no cost.
- The orange tint is baked into the clip and the still, so the app does no colour work on the device.
- The flash is our own glow drawn over the two headlights, which follow the car from a table in
  `features/auth/night-drive.ts`. `clipTime` there is the same forward-and-back timing the file was
  built with (frames between two stock frames are blended). The flicker already in the clip is too small to notice
  (whole-frame brightness 95–104).
- Reduced motion shows the still with no flash. The screen pictures use reduced motion, so they stay
  the same from run to run.

**Cost:** `expo-video` is native, so this change needs a store build and can't go out over the air.

**Revisit:** when we have our own filmed EPA clip (no faces, no number plates), it replaces the stock
clip. The table of headlight positions has to be measured again for it.

The clip loops without a pause button. Under reduced motion (on the web too, where it follows
`prefers-reduced-motion`) only the still shows, which covers the people the motion bothers. A pause
button is the next step if a tester asks for one.
