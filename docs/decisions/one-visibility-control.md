# One Synlig/Gömd control on the map; the map fades at 05:00

**Chosen:** where you are has one state, Synlig or Gömd, set in the me menu. A tap on your pin or on the ghost
button top left opens it; Inställningar has a row that shows the state and opens the same menu. The menu says who
sees you and when it updates ("4 polare ser dig här · uppdateras när appen är öppen"). There is no switch in
Inställningar and no lasting label on the map.

Göm dig offers 3 timmar, 24 timmar or Tills jag visar mig. A timed hide sets `locations.hidden_until`; Tills jag
visar mig sets `sharing_enabled = false`. Visa dig shares again. New accounts start Gömd. If the phone's location
permission is taken away, the app turns sharing off and says so.

Everything on the map that tells where someone was ends at the next 05:00 Europe/Stockholm, enforced on the
server by `fade_at()`: status, Ställe and its photos, post places and the evening heat. The last spot keeps its
8 h limit and is also gone at 05:00. Warnings keep 2 h, since a road warning is not about a person.

The app sends the spot only while it is open and on screen, on any tab, on the phone and on the web. It never
asks for background location and runs no background task (#581).

This replaces "Sharing stays on; Gömd is the timer" (a "Dela min plats" switch in Inställningar beside Gömd on the
map, and 1 h status, 24 h Ställe and post places).

**Why:**

- The big friends-on-a-map apps have one ghost mode, reached from your own pin, and say there who sees you. Two
  controls for one state (a switch in settings and Gömd on the map) read as two different things.
- The data was already one state (`sharing_enabled` and `hidden_until`), so no live rows move and 0.5.0 apps keep
  working: they write the same columns.
- The ghost button stays so the menu opens when there is no pin (no position yet, or no permission).
- One night is how teens think about a raggkväll. A single end time ("till 05:00") is easier to understand than
  1 h for one thing and 24 h for another, and nothing from last night shows where someone hangs out today.
- Most users are minors. Being seen stays opt-in, off by default and friends only, and every timer is enforced
  on the server.

**Revisit:** if people forget they are hidden, show it on the me pin; if friends want to follow a drive, add a
timed "Dela live" that may use background location for that time only; if 05:00 cuts a night short where people
drive later, move the hour.
