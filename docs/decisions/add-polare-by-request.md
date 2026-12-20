# A polare is added by username, link or QR; the request is the safety rule

**Chosen:** the "Lägg till polare" sheet holds an exact-username search, your QR code, "Dela min länk" and Skanna
kod. The QR code and the link are the same thing, `https://www.eparadar.se/u/<username>`, and they never change,
so a screenshot works like the link. Any of the three opens the person's profile, where "Lägg till" sends a
request. Nothing is shared until the other person accepts it.

- `find_polare` finds only an exact username, only in your own age group, never yourself, nobody blocked either
  way and nobody who has not picked a username yet. Every miss looks the same ("Ingen med användarnamnet …"), so a
  search can't tell an adult from a name that doesn't exist. 10 searches per 10 minutes per account. A hit is
  the only way to a stranger's profile card: `can_see_profile` opens it to the finder for 24 hours
  (`polare_lookups`), so the profile screen, the request and a report work. Otherwise a card is readable by
  polare, requests either way, chat mates, and, in your own age group, people who comment on or react to a
  polare's post, put a photo on a polare's spot or wrote in a chat you are in. Nobody can list the age group, so the limit is what stops guessing.
- A request is the only thing a stranger can be sent, so `send_friend_request` allows 20 new requests per 10 minutes
  per account (`hit_rate_limit`, whose window is fixed at 10 minutes). Accepting an incoming request is not counted.
  It stops one account from sweeping every username or link it gets, and is far above what a person adds by hand.
- On Android the link opens the app (App Links: `assetlinks.json` on www.eparadar.se and an intent filter in
  `app.config.ts`). Elsewhere it opens a static page that shows the name from the link and the store button; it
  looks nothing up, so it can't be used to check whether a username exists.
- The radar, the 5-minute codes and their tables stayed on the server until 0.6.0 (build 15), the first build
  with this sheet, was the oldest one allowed (`apps/web/public/app/version.json`); then they went.

**Why:** the reference apps add friends by username and link, with one control (the request). The old rule
(friends only from a live scan or the 100 m radar) was a rule only we knew, kept two people who don't meet
apart, and the radar showed strangers to each other. The request, the age group and block and report carry
the safety instead. Tom chose this on 2026-12-19 (plan step 5).

**What would change it:** a report of someone hunting usernames, or a store review that asks for less.

This replaces "Friends are added only with a live QR scan" and "The nearby radar is an exception to
friends-only".
