# Maestro flows

Each file in `flows/` clicks through one main task on the `eparadar_play` emulator, signed in as
`test@test.se` against the local demo data. `login.yaml` and `sign-up.yaml` start signed out: they
begin with `subflows/launch-app.yaml`, the first half of `open-app.yaml` without the sign-in.
`open-app.yaml` signs in by tapping the test user Alva Sund (`test@test.se`) in the login screen's
test-user list, shown only in a local dev build.
`forgot-password.yaml` also starts signed out and resets Hugo's password to the same one with the code from the local Mailpit. `sign-up.yaml` makes a new account each run and confirms its email through the Mailpit, so
`mise run e2e` also starts the edge functions when they are down. `mise run e2e` runs them all and starts Supabase, the
emulator and Metro if they are not running; `mise run e2e -- .maestro/flows/chat.yaml` runs one.

`perf/release-scan.yaml` is not an e2e flow: `mise run release:scan` runs it on the phone with Flashlight to
measure speed (see the release section of `docs/development.md`).

## Add a flow

1. Make `flows/<task>.yaml` with `appId: com.tlxq.eparadar.dev` and a Swedish `name`.
2. Start it with `- runFlow: ../subflows/open-app.yaml`: it clears the app, opens the dev client
   with its onboarding, dev menu and tools button turned off, and signs in.
3. Tap and assert on the visible Swedish text. Regular expressions (`'Chatt.*'`) cover counts
   and names that change. Tabs whose name is also on the map (Polare) are tapped by id
   (`id: tab-friends`, `tab-<route>`), since the app opens on Karta.
4. Wait with the subflows instead of fixed sleeps:
   - `settle.yaml` after a navigation or a list loading, with `LOADED`: a text that only shows once the data is in, and
     that was not on the screen before,
   - `settle-map.yaml` before anything on the map tab,
   - an element that only shows once the data is in, for the loaded screen: never a fixed sleep, and never only the screen title (it shows before the data).
5. Add `- takeScreenshot: <screen>` once per screen. `mise run pictures` uses these names for the
   before/after page, so keep a name when the screen stays the same.
6. End where the next flow can start (`- back`), and leave the demo data as it was, or the flows
   that run after it see different data. A flow that has to add data (a new account, meetup or
   group chat) adds something no other flow looks for; the db reset at the start of each
   `mise run e2e` removes it.
7. Check what stays on the screen, never only a short message (a toast): it can be gone before a slow runner looks.
8. Give the flow a shard in `.maestro/shards` and a row in `docs/screens.md`.
