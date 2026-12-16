# Sharing stays on; Gömd is the timer

**Chosen:** "Dela min plats" is one switch under Inställningar > Plats, and the me pin on the map opens the
same choice. Turning sharing on asks nothing more: it stays on until it is turned off. Friends see the last
spot with its age ("för 12 min sedan"), and the server hides and deletes a spot 8 h after its last update.
Hiding is the timed part: Göm dig offers 3 timmar, 24 timmar or Tills jag visar mig. A timed hide sets
`locations.hidden_until`, the server clears the position at once and friends see nothing until it ends; when it
ends the app says "Du syns igen". Tills jag visar mig turns sharing off. While hidden, Inställningar shows
"Gömd till 18:30" and a tap shows you again.

The app sends the spot only while it is open and on screen, on any tab, on the phone and on the web. It never
asks for background location ("Tillåt alltid") and runs no background task (#581).

This replaces #265 (Gömd only in the me sheet) and the timed sharing from December 2026, where turning sharing
on asked 1 h / 8 h / until off and the web app held a two-minute lease (#577).

**Why:**

- The big friends-on-a-map apps keep sharing on and put the timer on hiding (ghost mode for 3 h, 24 h or until
  turned off). The last spot stays with its age, so friends can tell an old spot from a live one.
- A timer on sharing made people pick again every time, and a lease on the web made a friend vanish the moment a
  tab closed. Both read as bugs to the people looking at the map.
- Most users are minors. Sharing stays opt-in, off by default and friends only. Hiding works in one tap from the
  map or settings, and both a timed hide and the 8 h limit are enforced on the server, not only in the app.
- With sharing that stays on, background location would follow a teen around the clock: home at night, school
  by day, until they turn it off. The big friends-on-a-map apps update the spot only while the app is open and
  make following a drive live a separate, timed choice. Dropping background location also drops the Play
  background-location declaration and the Android notice.
- "Gömd" and "Dela min plats" are one state seen from two sides, so settings shows one switch and names the
  hidden state in its row; the map and settings read and write the same row through `useSharingToggle`.

**Revisit:** if friends rely on a spot older than a few hours and get it wrong, shorten the 8 h; if people
forget they are hidden, show the end time on the map pin too; if friends want to follow a drive, add a timed
"Dela live" (15 min, 1 h, 8 h) that may use background location for that time only.
