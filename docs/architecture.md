# Architecture

![How the app, the website and Supabase fit together](assets/architecture.svg)

## Parts

- **The app** (`apps/mobile`): React Native with Expo and Expo Router. It talks to Supabase
  directly with the publishable key and the user's session. The map is MapLibre in a WebView
  ([why](decisions/map-in-webview.md)). The app sends its location only while it
  is open and on screen (`features/map/use-location-sync.ts`), never in the background
  ([why](decisions/one-visibility-control.md)).
- The app saves a copy of a few queries on the phone so a cold start shows the last content at once (`lib/query-persist.ts`, `lib/saved-queries.ts`). Only the roots listed in `saved-queries.ts` are saved (first page of the feed, chat list, Polare, own profile), each cleaned down to named fields: no position, status, spot, place, message text or photo link. A new query key is not saved until it is added there. The copy is per account (the user id is in the `buster`, so another account's copy is thrown away on restore), tied to the app version, and emptied at sign-out, account switch and account deletion. A query older than 24 hours (by its own `dataUpdatedAt`) is never shown or kept, and is deleted when the app is next opened; a phone left alone does not delete it. It is written at most every 2 s, at once after a block and when the app goes to the background, and the splash waits at most 1.5 s for the restore. The web app saves nothing: a school computer is shared.
- **The website** (`apps/web`): Astro on Vercel. Static pages (start, privacy policy, terms,
  community rules, delete account). "Skapa konto" links to sign-up on app.eparadar.se.
  `app/version.json` names the lowest app build that still works ([why](decisions/version-gate.md)).
- **The web app** (`apps/mobile` built with Expo web): the app's screens on app.eparadar.se: the feed, the meetups, Polare, Karta, location sharing while the tab is open, profiles, the account and admin,
  its own Vercel project. The rest of the app says "Finns i appen" there ([why](decisions/web-app.md)).
- **Supabase**: Postgres with row-level security on every table, Realtime for the map, chats,
  friend requests and meetups, database triggers that call `send-push`, private storage buckets ([avatars too](decisions/private-avatars.md)), and
  Edge Functions. Migrations reach the live project only through an Approve on GitHub ([why](decisions/migrations-by-approve.md)).
- Comments on posts live in `post_comments`: readable by whoever can see the post, not blocked either way, and not in the realtime publication; the post page refetches them.
- The notification list lives in `notifications`: filled only by database triggers (friend request and accept, comment, reaction, häng interest and invite), read only by the person it is for, gone after 30 days. `notification_seen` holds when they last opened the list; the dot on the bell is "something newer than that".
- **Shared packages**: `packages/theme` (colours, type, spacing, logo) and `packages/legal` (age
  limit, contact details, the legal texts) are used by both the app and the website.

## Where the rules live

The database decides who sees what. Every read goes through a policy that checks the friendship
(`is_friend`), so a changed app or the public anon key gets nothing more. The rules are in
`supabase/migrations` and tested in `supabase/tests/database`.

## Database

Every table in `public`, with its links. `||--o{` is one-to-many (one profile has many posts),
`||--o|` is one-to-one. Every table has row-level security; a column marked `expires` is
cleared by a server job on a timer (see "What runs on a timer"). Left out: the bookkeeping tables (`admins`,
`analytics_events`, `rate_limit_attempts`, `delete_account_attempts`,
`age_refusals`, `report_mails`, `storage_cleanup`).

```mermaid
erDiagram
    profiles ||--o| user_ages : "born"
    profiles ||--o| profile_bios : "has"
    profiles ||--o| notification_settings : "has"
    profiles ||--o| privacy_settings : "has"
    profiles ||--o{ hidden_suggestions : "hides"
    profiles ||--o{ push_tokens : "has"
    profiles ||--o{ friendships : "asks"
    profiles ||--o{ friendships : "is asked"
    profiles ||--o| locations : "shares"
    profiles ||--o{ heat_points : "leaves"
    profiles ||--o{ cars : "owns"
    profiles ||--o{ posts : "writes"
    cars |o--o{ posts : "shown in"
    posts ||--o| post_places : "placed at"
    posts ||--o{ post_reactions : "gets"
    posts ||--o{ post_comments : "gets"
    profiles ||--o{ post_comments : "writes"
    profiles ||--o{ notifications : "gets"
    profiles ||--o| notification_seen : "has"
    conversations ||--o{ conversation_members : "has"
    profiles ||--o{ conversation_members : "is in"
    conversation_members ||--o| conversation_mutes : "mutes"
    conversations ||--o{ messages : "holds"
    profiles ||--o{ messages : "sends"
    messages ||--o{ message_reactions : "gets"
    posts |o--o{ messages : "shared in"
    meetups |o--o{ messages : "shared in"
    profiles ||--o{ meetups : "creates"
    meetups ||--o{ meetup_invites : "sends"
    meetups ||--o{ meetup_interests : "gets"
    meetups ||--o{ meetup_checkins : "gets"
    profiles ||--o{ spots : "marks"
    spots ||--o{ spot_photos : "has"
    spots ||--o{ spot_votes : "gets"
    profiles ||--o{ reports : "reports"
    profiles ||--o{ problem_reports : "sends"

    profiles {
        uuid id PK "auth.users"
        text username
        text display_name
        text avatar_url
    }
    user_ages {
        uuid user_id PK, FK
        int2 birth_year
    }
    profile_bios {
        uuid user_id PK, FK
        text bio
    }
    notification_settings {
        uuid user_id PK, FK
        bool messages
        bool friend_requests
    }
    privacy_settings {
        uuid user_id PK, FK
        bool suggest_me
    }
    hidden_suggestions {
        uuid user_id PK, FK
        uuid hidden_id PK, FK
    }
    push_tokens {
        uuid id PK
        uuid user_id FK
        text token
    }
    friendships {
        uuid id PK
        uuid requester_id FK
        uuid addressee_id FK
        text status "pending, accepted, blocked"
        uuid blocked_by FK
    }
    locations {
        uuid user_id PK, FK
        float8 lat
        float8 lng
        bool sharing_enabled "off by default"
        timestamptz hidden_until "hide ends"
        text status_text
        timestamptz status_expires_at "expires"
    }
    heat_points {
        uuid user_id PK, FK
        float8 cell_lat PK
        float8 cell_lng PK
        timestamptz seen_at "expires"
    }
    cars {
        uuid id PK
        uuid owner_id FK
        text make
        text model
    }
    posts {
        uuid id PK
        uuid author_id FK
        uuid car_id FK
        text body
        text image_url
    }
    post_places {
        uuid post_id PK, FK
        uuid author_id FK
        float8 lat
        float8 lng
        timestamptz expires_at "expires"
    }
    post_reactions {
        uuid post_id PK, FK
        uuid user_id PK, FK
        text emoji PK
    }
    post_comments {
        uuid id PK
        uuid post_id FK
        uuid author_id FK
        text body
    }
    notifications {
        uuid id PK
        uuid recipient_id FK
        uuid actor_id FK
        text kind
        uuid friendship_id FK
        uuid post_id FK
        uuid comment_id FK
        uuid meetup_id FK
        timestamptz expires_at "expires"
    }
    notification_seen {
        uuid user_id PK, FK
        timestamptz seen_until
    }
    conversations {
        uuid id PK
        bool is_group
        text name
    }
    conversation_members {
        uuid conversation_id PK, FK
        uuid user_id PK, FK
        text role
        timestamptz last_read_at
    }
    conversation_mutes {
        uuid conversation_id PK, FK
        uuid user_id PK, FK
        timestamptz muted_until
    }
    messages {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text body
        uuid post_id FK
        uuid meetup_id FK
    }
    message_reactions {
        uuid message_id PK, FK
        uuid user_id PK, FK
        text emoji
    }
    meetups {
        uuid id PK
        uuid creator_id FK
        text title
        float8 lat
        float8 lng
        timestamptz starts_at "expires"
    }
    meetup_invites {
        uuid meetup_id PK, FK
        uuid invitee_id PK, FK
        uuid inviter_id FK
        text status
    }
    meetup_interests {
        uuid meetup_id PK, FK
        uuid user_id PK, FK
    }
    meetup_checkins {
        uuid meetup_id PK, FK
        uuid user_id PK, FK
        timestamptz checked_in_at "expires"
    }
    spots {
        uuid id PK
        uuid creator_id FK
        text kind
        float8 lat
        float8 lng
        timestamptz expires_at "expires"
    }
    spot_photos {
        uuid id PK
        uuid spot_id FK
        uuid author_id FK
        text path
        timestamptz expires_at "expires"
    }
    spot_votes {
        uuid spot_id PK, FK
        uuid user_id PK, FK
        bool gone
    }
    reports {
        uuid id PK
        uuid reporter_id FK
        uuid reported_user_id FK
        text target_type
        text reason
    }
    problem_reports {
        uuid id PK
        uuid reporter_id FK
        text message
        timestamptz expires_at "expires"
    }
```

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
