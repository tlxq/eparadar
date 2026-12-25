# epaRadar features

Everything the app and the website do today, one line per feature: what the user can do and on which
screen. Screens are under `apps/mobile/src/app/`. Limits and expiry times are enforced on the server
(`supabase/migrations/`). Print it with `mise run features:print`.

The same screens run in the browser at app.eparadar.se, all but check-ins, chat and making a new
post or häng; location sharing there only works while the tab is open ([which and why](decisions/web-app.md)).

## Part A: In the app

### 1. Getting started

| Feature         | What the user can do                                                                                                                                                                                   | Screen                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| Sign up         | Create an account in 5 steps: birth date (checked on the server, can't be changed; only the year is kept), display name, username (3–20 characters a–z 0–9 . \_, can't be changed), email and password | `(auth)/sign-up.tsx`         |
| Confirm email   | Open the link in the email; ask for a new link after a 60 s wait                                                                                                                                       | `(auth)/check-email.tsx`     |
| Log in          | Log in with email and password; "Skicka nytt bekräftelsemejl" for an account not yet confirmed                                                                                                         | `(auth)/login.tsx`           |
| Forgot password | Get a code by email, type it with a new password and you are signed in                                                                                                                                 | `(auth)/forgot-password.tsx` |
| Age check       | Give a missing birth date (confirm step); under 15 is refused for good (device, and the confirmed e-mail when signed in) and ends on `age-refused.tsx`; can log out from here                          | `age.tsx`                    |
| Onboarding      | Name and username, then location (allow it, or stay Gömd), then add friends (search, your link and QR, scan) and Klar. The car is added later from Profil                                              | `onboarding.tsx`             |

### 2. Map (Karta)

| Feature           | What the user can do                                                                                                                                                       | Screen                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Friends map       | See friends' live positions, with an accent ring while the position is under 5 min old; the last position stays up, with its age, until 8 h after its last update or 05:00 | `(tabs)/karta.tsx`                    |
| Sending the spot  | The spot updates only while the app is open and on screen, on any tab; never in the background                                                                             | `features/map/use-location-sync.ts`   |
| Synlig / Gömd     | One control in the me menu (your pin or the ghost button); says who sees you; Gömd for 3 h, 24 h or until shown                                                            | `features/map/components/me-menu.tsx` |
| Status            | Set a status text (1–30 characters) that ends at 05:00                                                                                                                     | `(tabs)/karta.tsx`                    |
| Filters           | Show or hide friends, meetups, spots, warnings and posts                                                                                                                   | `(tabs)/karta.tsx`                    |
| Ragg spot         | Mark a named spot (1–40 characters) for friends; ends at 05:00; shows how many are there now                                                                               | `(tabs)/karta.tsx`                    |
| Warning           | Mark road works, ice, a pothole or a closed road; expires after 2 h; a banner shows when one is nearby                                                                     | `(tabs)/karta.tsx`                    |
| Warning votes     | Vote "still there" or "gone"; 5 "gone" votes remove it                                                                                                                     | `(tabs)/karta.tsx`                    |
| Spot photos       | Add photos to a spot; they end at 05:00; the author or the spot's creator can delete them                                                                                  | `(tabs)/karta.tsx`                    |
| Evening heat      | See where at least 2 friends were this evening, until 05:00                                                                                                                | `(tabs)/karta.tsx`                    |
| Add by long-press | "Lägg till här": a ragg spot, a warning or a meetup                                                                                                                        | `(tabs)/karta.tsx`                    |
| Posts on the map  | See where a post was made, until 05:00                                                                                                                                     | `(tabs)/karta.tsx`                    |
| Map links         | Open the map on a friend, a place or a meetup; move a meetup's pin                                                                                                         | `(tabs)/karta.tsx`                    |

### 3. Meetups (Häng)

| Feature                    | What the user can do                                                                                                                                                            | Screen                                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Create a meetup            | Title, place, time (from 1 day ago to 60 days ahead), vibe (cruising, hang, fest, kak), description up to 300 characters                                                        | `meetups/create.tsx`                     |
| Edit, move, delete         | The creator changes or removes the meetup                                                                                                                                       | `meetups/edit.tsx`, `meetups/[id].tsx`   |
| "Vill med"                 | Show interest; see how many and who                                                                                                                                             | `meetups/[id].tsx`                       |
| Invite friends             | The creator picks friends to invite (up to 20); an invitee gets a push and a card with "Jag vill med" / "Kan inte"; the creator never sees "Kan inte"; opens after "Skapa häng" | `meetups/[id].tsx`, `meetups/create.tsx` |
| Check in ("Här nu")        | Checked in by GPS within 150 m, from 1 h before start to 12 h after; "here now" counts the last 30 min                                                                          | `meetups/[id].tsx`                       |
| Share, show on map, report | Send the meetup to a chat, open it on the map, report it                                                                                                                        | `meetups/[id].tsx`                       |
| Who sees it                | The creator and their friends; deleted 1 day after the start                                                                                                                    | –                                        |

### 4. Feed (Hem)

| Feature       | What the user can do                                                                                                                                         | Screen                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| Friends' feed | Read posts from yourself and your friends                                                                                                                    | `(tabs)/feed.tsx`                  |
| New post      | Text, a photo, a tagged car and an optional place on the map (until 05:00); asks before throwing away a draft                                                | `post/new.tsx`                     |
| Post page     | Open one post with its comments                                                                                                                              | `post/[id].tsx`                    |
| Comments      | A flat list under a post, reply with @name, report, block, delete (yours, or any on your own post); a push to the post's author, behind a Kommentarer switch | `post/[id].tsx`, `(tabs)/feed.tsx` |
| Reactions     | One per person, 6 emojis: ❤️ 😂 😮 😢 🔥 👍                                                                                                                  | `(tabs)/feed.tsx`, `post/[id].tsx` |
| Share to chat | Send a post into a chat                                                                                                                                      | `(tabs)/feed.tsx`, `post/[id].tsx` |

### 5. Chat

| Feature                  | What the user can do                                                                                     | Screen                                    |
| ------------------------ | -------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Chat list                | See all chats, live; the tab shows unread                                                                | `(tabs)/chat.tsx`                         |
| New chat                 | Start a chat with friends; a 1:1 chat is reused; 3 or more people make a group                           | `chat/new.tsx`                            |
| Messages                 | Send text, photos (up to 10 MB), posts and meetups                                                       | `chat/[id].tsx`                           |
| Typing                   | See when someone is typing                                                                               | `chat/[id].tsx`                           |
| Read markers             | See who has read                                                                                         | `chat/[id].tsx`                           |
| Unsend ("Ångra skickat") | Take back your own message until someone else has read it                                                | `chat/[id].tsx`                           |
| Copy, react, report      | Copy a message; one reaction per person (6 emojis) with a list of who reacted; report a message or photo | `chat/[id].tsx`                           |
| Mute                     | Mute a chat for 1 h, 8 h or until turned back on                                                         | `chat/[id].tsx`                           |
| Group settings           | Rename (1–40 characters), set a group picture, add friends, leave, report the group                      | `group/[id].tsx`, `group/add-members.tsx` |
| Group history            | New members see only messages from after they joined                                                     | –                                         |

### 6. Friends (Kompisar)

| Feature         | What the user can do                                                                                                                                  | Screen                                              |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Friends list    | See friends and requests; a tap opens the profile; the tab counts waiting requests                                                                    | `(tabs)/friends.tsx`                                |
| Add a friend    | Search an exact username (own age group), your QR and "Dela min länk" (`www.eparadar.se/u/<name>`), then Skanna kod (app only)                        | `friends/add.tsx`                                   |
| Scan a code     | Scan a friend's QR (their link) and open their profile                                                                                                | `friends/scan.tsx`                                  |
| Confirm link    | The button in the sign-up mail opens the app (App Links), verifies the token hash and goes on signed in                                               | `bekrafta.tsx`, `apps/web/src/pages/bekrafta.astro` |
| Polare link     | The link opens the app on Android (App Links), else a page with the store button                                                                      | `u/[username].tsx`, `apps/web/src/pages/u.astro`    |
| Requests        | Accept or decline right on the row; a tap opens the profile; a request both ways is accepted at once                                                  | `(tabs)/friends.tsx`                                |
| Remove a friend | "Ta bort kompis", with "Ångra"                                                                                                                        | `(tabs)/friends.tsx`                                |
| Suggestions     | "Folk du kanske känner": polares polare in your age group; ✕ hides one for good, with "Ångra"; "Föreslå mig för andra" under Integritet turns you off | `(tabs)/friends.tsx`, `settings.tsx`                |

### 7. Profile and cars

| Feature           | What the user can do                                                 | Screen                                                      |
| ----------------- | -------------------------------------------------------------------- | ----------------------------------------------------------- |
| My profile        | Avatar, bio (1–160 characters, friends only), counts and own posts   | `(tabs)/profile.tsx`                                        |
| Someone's profile | Chat, add, show on map, mutual friends, block, report                | `person/[id].tsx`                                           |
| Cars ("EPA")      | Add, view, edit and delete a car: make, model, year, nickname, photo | `cars/new.tsx`, `cars/[id]/index.tsx`, `cars/[id]/edit.tsx` |
| Car photos        | Seen by the owner and friends only                                   | `cars/[id]/index.tsx`                                       |

### 8. Community

| Feature         | What the user can do                             | Screen          |
| --------------- | ------------------------------------------------ | --------------- |
| Community rules | Read the rules (the same text as on the website) | `community.tsx` |

### 9. Settings and account

| Feature          | What the user can do                                                                                                                                                  | Screen                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Location         | Shows Synlig or Gömd and opens the me menu on the map                                                                                                                 | `settings.tsx`                             |
| Notifications    | Choose pushes for messages, friend requests and meetups                                                                                                               | `settings.tsx`                             |
| Blocked people   | See and unblock                                                                                                                                                       | `settings.tsx`                             |
| My data          | Download all your data as a file (JSON)                                                                                                                               | `settings.tsx`                             |
| Info             | Terms, privacy policy, community rules, version, log out                                                                                                              | `settings.tsx`, `terms.tsx`, `privacy.tsx` |
| Report a problem | Write what went wrong, optionally with a picture; from Settings, or by shaking the phone on any screen (a screenshot then); sent to us by mail, deleted after 30 days | `settings.tsx`, `features/problem-report/` |
| Change password  | Type the current password, then a new one; a notice mail goes to the e-mail                                                                                           | `change-password.tsx`                      |
| Change e-mail    | Type the new e-mail and the password; a code goes to the new e-mail, a notice to the old one                                                                          | `change-email.tsx`                         |
| Delete account   | Type the password again; deletes data, files and login                                                                                                                | `delete-account.tsx`                       |

## Part B: In the background

### 10. Privacy and safety

| Feature                 | What the user can do                                                                                                                                                                          | Screen                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Friends only            | Location, posts, spots, meetups, cars and bio are seen by friends only                                                                                                                        | –                                              |
| Location off by default | Nothing is shared until the user turns it on                                                                                                                                                  | `onboarding.tsx`, `settings.tsx`               |
| Expiry                  | Positions, statuses, spots, check-ins and post places are deleted on the server (see Backend)                                                                                                 | –                                              |
| Block                   | Hides both people from each other, ends 1:1 chats, stops requests and pushes                                                                                                                  | `person/[id].tsx`, `settings.tsx`              |
| Report                  | 8 kinds of content; reasons: hate, sexual, threats, bullying, spam, dangerous, under 15, other (needs text, up to 500 characters); 20 per hour; repeats merged; a copy of the content is kept | report sheet on every screen with user content |
| Minimum age             | 15, checked in the database                                                                                                                                                                   | `(auth)/sign-up.tsx`, `age.tsx`                |

### 11. Notifications

| Feature | What the user can do                                                                                                                                         | Screen |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Push    | New message (title is the group or the sender, never the text; skipped when muted), "Ny kompisförfrågan", "Ny kompis", interest in your meetup ("Ditt häng") | –      |
| Rules   | Follows the user's settings, skips blocked pairs, drops tokens of phones that are gone                                                                       | –      |

### 12. Admin and moderation

| Feature        | What the user can do                                                                                                 | Screen      |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ----------- |
| Report queue   | An admin sees open reports, "Ta bort innehållet", "Hanterad"                                                         | `admin.tsx` |
| Remove content | Deletes a post or message (and its photo), spot, photo or meetup; clears a status; clears a group's name and picture | `admin.tsx` |
| Report email   | Every report is emailed to the moderation inbox (contact@eparadar.se)                                                | –           |

## Part C: Outside the app

### 13. Website eparadar.se

| Feature         | What the user can do                                                                                         | Page                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Landing page    | Read about the app in Swedish or English; create an account on app.eparadar.se; "soon" badges for the stores | `apps/web/src/pages/index.astro`, `en/index.astro`                          |
| Legal pages     | Terms, privacy policy, community rules                                                                       | `anvandarvillkor.astro`, `integritetspolicy.astro`, `communityregler.astro` |
| Delete account  | How to delete an account without the app                                                                     | `radera-konto.astro`                                                        |
| Found by search | robots.txt and sitemap                                                                                       | `robots.txt.ts`, `sitemap.xml.ts`                                           |

## User roles

What each role can see and do, as the database policies (RLS) allow it.

| Role                     | Can                                                                                                                                                                                                                                                | Can't                                                                                                                                      |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Logged out               | Log in, sign up, reset password; read privacy policy, terms and community rules; the website                                                                                                                                                       | Read anything in the database                                                                                                              |
| Signed up, not confirmed | Ask for a new confirmation email                                                                                                                                                                                                                   | Log in                                                                                                                                     |
| No birth date            | Give a birth date                                                                                                                                                                                                                                  | Use the app until it is given                                                                                                              |
| Under 15                 | –                                                                                                                                                                                                                                                  | Sign up                                                                                                                                    |
| User                     | See the name, username and avatar of polare, chat mates, people with a request either way and people they found by username; own their posts, cars, spots and meetups; report; download their data; delete their account                           | Browse or list people (search finds only an exact username in your age group; other profiles stay closed)                                  |
| Friend                   | See your location (when you share it and are not Gömd, up to 8 h after its last update and never past 05:00), posts, cars, bio, spots, meetups and interest; chat with you; see mutual friends                                                     | –                                                                                                                                          |
| Not a friend             | Find you by exact username (same age group); then see your name, username and avatar for 24 h and send a request; your card also shows beside your comment, reaction or spot photo on a polare's things, to that polare's polare in your age group | Chat with you, see your location or anything else                                                                                          |
| Blocked                  | –                                                                                                                                                                                                                                                  | Send requests (old codes come back "invalid"), message you 1:1, push you, be in a new group with you; only the one who blocked can unblock |
| Group member             | Read and send from the time they joined; rename, set the picture, add friends, leave, report                                                                                                                                                       | Read older messages                                                                                                                        |
| Group owner              | Everything a member can, and remove members; the creator is the owner; if the owner leaves, the earliest member takes over; an empty group is deleted                                                                                              | –                                                                                                                                          |
| Meetup creator           | Edit, move and delete the meetup; get a push when someone shows interest                                                                                                                                                                           | –                                                                                                                                          |
| Meetup guest (a friend)  | Show interest, check in, share, report                                                                                                                                                                                                             | –                                                                                                                                          |
| Admin                    | See all reports and bios; use the report queue                                                                                                                                                                                                     | Make new admins (only the server can, in the `admins` table; no screen)                                                                    |

## Backend

**Edge functions** (`supabase/functions/`)

- `send-push`: sends pushes for messages, friendships, meetup interest and meetup invites.
- `notify-report`: emails each report through Resend.
- `delete-account`: deletes the user's files in batches of 500, then the login.
- `purge-storage`: deletes up to 500 queued files per run; failed ones are queued again.

**Cron jobs**

- `purge-expired-map-data`, every 10 min: positions not updated for 8 h or past 05:00, expired statuses, heat points after 12 h or past 05:00, expired spots and photos, check-ins after 12 h, meetups 1 day after start; then asks for storage cleanup.
- `purge-expired-post-places`, every 10 min: post places past 05:00.
- `purge-expired-mutes`, hourly at :17.
- `purge-unconfirmed-signups`, nightly at 03:23: accounts whose e-mail is still unconfirmed after 7 days.
- `queue-orphan-storage-files`, nightly at 03:41: queues files older than 24 h in the six image buckets that no row points at (profile avatar, group avatar, car photo, spot photo, post image, chat image); the next `purge-storage` run deletes them through the Storage API (a direct SQL delete on `storage.objects` is blocked).

**Other expiry**

- Username search hits (`polare_lookups`): 24 h, purged every 10 min.

**Storage buckets** (all 10 MB at most, JPEG, PNG or WebP only)

- `avatars`: private; logged-in users read the file a profile shows, the owner reads their whole folder.
- `car-photos`: private; owner and friends.
- `chat-images`: private; chat members.
- `group-avatars`: private; group members.
- `post-images`: private; whoever can see the post.
- `spot-photos`: private.
