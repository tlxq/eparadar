# A status text expires by the purge, not by the read policy

**Chosen:** `locations.status_text` is cleared by `purge_expired_map_data()`, which runs every 10
minutes and sets `status_text = null` once `status_expires_at` has passed. The select policy on
`locations` does not hide an expired status, so a friend who can see a position can read the old text
for up to 10 minutes after it ran out. The app already hides it at once on the client
(`person-sheet.tsx`, the map markers and the feed row compare `status_expires_at`).

**Why:** a row policy filters rows, not columns. Hiding only the text takes a column-level change:
reads go straight to the `locations` table (`features/map/api.ts`) and through realtime, so it would mean
moving the status into its own table with its own policy, or putting a view in front of `locations`,
and rewriting every read and the realtime subscription. That is a big change for 10 minutes of a short
text that a friend, who already sees the position, is allowed to see while it is live. The server does
delete it, and the row is not kept past that.

**What would change it:** a status that can hold something more sensitive than a mood line, a longer purge
interval, or a second reason to split the status out of `locations`.
