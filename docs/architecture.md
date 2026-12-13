# Architecture

![How the app, the website and Supabase fit together](assets/architecture.svg)

## Parts

- **The app** (`apps/mobile`): React Native with Expo and Expo Router. It talks to Supabase
  directly with the publishable key and the user's session. The map is MapLibre in a WebView
  ([why](decisions/map-in-webview.md)). Background location runs as an `expo-task-manager` task with
  an Android foreground-service notice.
- **The website** (`apps/web`): Astro on Vercel. Static pages (start, privacy policy, terms,
  community rules, delete account). "Skapa konto" links to sign-up on app.eparadar.se.
  `app/version.json` names the lowest app build that still works ([why](decisions/version-gate.md)).
- **The web app** (`apps/mobile` built with Expo web): the app's account screens, the feed, the meetups and profiles on app.eparadar.se,
  its own Vercel project. The rest of the app says "Finns i appen" there ([why](decisions/web-app.md)).
- **Supabase**: Postgres with row-level security on every table, Realtime for the map, chats,
  friend requests and meetups, database triggers that call `send-push`, private storage buckets ([avatars too](decisions/private-avatars.md)), and
  Edge Functions. Migrations reach the live project only through an Approve on GitHub ([why](decisions/migrations-by-approve.md)).
- Comments on posts live in `post_comments`: readable by whoever can see the post, not blocked either way, and not in the realtime publication; the post page refetches them.
- **Shared packages**: `packages/theme` (colours, type, spacing, logo) and `packages/legal` (age
  limit, contact details, the legal texts) are used by both the app and the website.

## Where the rules live

The database decides who sees what. Every read goes through a policy that checks the friendship
(`is_friend`), so a changed app or the public anon key gets nothing more. The rules are in
`supabase/migrations` and tested in `supabase/tests/database`.

## Edge Functions

| Function            | What it does                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| `send-push`         | Push for new messages, friend requests, meetup interest and meetup invites, each on its own Android channel |
| `notify-report`     | Emails a new report to the moderator                                                                        |
| `delete-account`    | Deletes the caller's account and everything they own                                                        |
| `check-sign-up-age` | Before sign-up: checks the full birth date before sign-up (reads and writes nothing about the e-mail)       |
| `purge-storage`     | Removes files whose rows have expired                                                                       |

## What runs on a timer

`pg_cron` jobs in the database:

- `purge-expired-map-data`, every 10 minutes: positions, statuses, spots and meetups past their
  expiry, then asks `purge-storage` to remove their files.
- `purge-expired-post-places`, every 10 minutes: the place on a post once it runs out.
- `purge-expired-mutes`, every hour: mutes that have ended.
- `purge-unconfirmed-signups`, nightly: accounts whose e-mail is unconfirmed after 7 days.
- `queue-orphan-storage-files`, nightly: queues files older than 24 hours whose row is gone; `purge-storage` removes them.
