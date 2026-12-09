# Google Play Console: form answers

Answers for the Play Console forms under "App content", taken from the app and the privacy
policy (`packages/legal/src/privacy.ts`). The store text itself is in `store-listing-sv.md`, the
background-location declaration in `play-background-location-declaration-sv.md`. If the app
starts collecting something new, update this file in the same PR as the privacy policy.

## Privacy policy

- URL: `https://www.eparadar.se/integritetspolicy`

## App access

- "All or some functionality is restricted": everything is behind a login.
- Instructions: a reviewer account with a confirmed e-mail and one friend with demo content, so
  the map, feed and chat are not empty. The sign-in data is entered straight into the form and
  never goes in the repo.

## Ads

- No ads.

## Content rating (IARC questionnaire)

- Category: Social or communication.
- Violence, sexual content, language, controlled substances, gambling: none in the app's own
  content.
- Users can interact or exchange content: **yes** (chat, posts, pictures). Moderation: block and
  report on every screen with user content, the admin reads reports in the app.
- Shares the user's location with other users: **yes** (friends only, off by default).
- Digital purchases: **no**.

## Target audience and content

- Age groups: **13–15**, **16–17**, **18 and over**. Not under 13, so the Families policy does not
  apply. The app itself requires 15+ and checks the birth date at sign-up.
- Could the app unintentionally appeal to children: no.

## Child safety standards

Play asks every social app for these before it can publish.

- Published standards against CSAE: `https://www.eparadar.se/sakerhet` (text in
  `packages/legal/src/safety.ts`).
- In-app feedback: Rapportera and Blockera on every screen with user content.
- Addressing CSAM: the content is removed, the account banned and the case reported to Polisen.
- Compliance with child safety laws: yes, self-certified in the form.
- Child safety point of contact: entered straight into the form by Tom (a named person who can
  speak for the app), never in the repo.

## Data safety

General answers:

- Collects or shares any of the required data types: **yes**.
- All data encrypted in transit: **yes** (HTTPS to Supabase, Expo and Resend).
- Users can request that data is deleted: **yes**, in the app (Inställningar → Radera konto) and at
  `https://www.eparadar.se/radera-konto`.
- Data shared with third parties: **no**. Supabase, Expo, Google/Apple push, Firebase Crashlytics and Resend act as
  processors for us, which Play does not count as sharing.

Collected data types (all "collected", none "shared"; none processed ephemerally unless noted):

| Play data type                             | What it is in epaRadar                                                                                                | Required or optional | Purposes                                                     |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------ |
| Location: precise location                 | Live position, heading and moving when location sharing is on; spots, meetups and posts dropped on the map; the radar | Optional             | App functionality                                            |
| Location: approximate location             | The "ungefärlig position" choice                                                                                      | Optional             | App functionality                                            |
| Personal info: name                        | Display name and username                                                                                             | Required             | App functionality, account management                        |
| Personal info: email address               | Sign-in and confirmation mail                                                                                         | Required             | App functionality, account management                        |
| Personal info: user IDs                    | Account id                                                                                                            | Required             | App functionality, account management                        |
| Personal info: other info                  | Birth year (age check)                                                                                                | Required             | App functionality, fraud prevention, security and compliance |
| Messages: other in-app messages            | Chat messages, group chats, reactions                                                                                 | Optional             | App functionality                                            |
| Photos and videos: photos                  | Profile picture, EPA pictures, post, chat and spot pictures, the picture in a problem report                          | Optional             | App functionality                                            |
| App activity: app interactions             | When the app is opened (`analytics_events`)                                                                           | Required             | Analytics                                                    |
| App activity: other user-generated content | Posts, profile text, statuses, reports                                                                                | Optional             | App functionality, security and compliance                   |
| App info and performance: crash logs       | Crashlytics crash reports (stack trace)                                                                               | Required             | Analytics                                                    |
| App info and performance: diagnostics      | Device model, OS and app version in a crash report; problem reports: what went wrong, app version, phone model, screen | Required             | Analytics, app functionality                                 |
| Device or other IDs                        | Push token; Crashlytics' random installation id                                                                       | Required             | App functionality, analytics                                 |

Not collected: financial info, health and fitness, contacts, calendar, audio, files and docs, web
browsing, phone number, address, race, religion, political or sexual
data.

## Store settings

- App category: Social.
- Contact e-mail: `contact@eparadar.se`. Website: `https://www.eparadar.se`.
