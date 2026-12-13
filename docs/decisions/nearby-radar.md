# The nearby radar is an exception to "friends-only"

**Chosen:** `scan_nearby` shows the username, display name and avatar of other people to someone who has
the radar screen open. It never shows a position. A person appears only when all of these hold: they have
the radar open at the same time (their last scan is under 20 seconds old), they are within 100 m, they
are in the same age group (`same_age_group`), and there is no friendship row that is accepted or
blocked between the two (a pending request still shows, so it can be answered). Positions sit in
`nearby_presence` and are deleted after 2 minutes.

**Limits on scanning:** an account gets 150 scans per 10 minutes (the app needs 120, one every 5 seconds),
and a scan more than 100 m plus 30 m a second (about 110 km/h) from the last one answers with nobody.
Leaving the radar hides you at once but keeps the last position until it is deleted after 2 minutes.

**Why:** adding friends in person is the only way to add friends (#251), and a code or a search does not
work for two people standing next to each other who do not know each other's username. The radar is the
same moment as meeting: both people must have it open, the match is a few metres, and what is shown is a
name and a picture, not where anyone is. Most users are minors, so the age group keeps the radar from
connecting a minor with an adult. Tom reviewed it on 2026-12-09 and kept it.

**What would change it:** a report of someone misusing the radar, a way to add friends in person that
needs no proximity (for example the friend code scan), or a store review that asks for it to go.
