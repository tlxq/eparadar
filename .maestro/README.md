# Maestro flows

Each file in `flows/` clicks through one main task on the `eparadar_play` emulator, signed in as
`test@test.se` against the local demo data. `mise run e2e` runs them all and starts Supabase, the
emulator and Metro if they are not running; `mise run e2e -- flows/chat.yaml` runs one.

## Add a flow

1. Make `flows/<task>.yaml` with `appId: com.tlxq.eparadar.dev` and a Swedish `name`.
2. Start it with `- runFlow: ../subflows/open-app.yaml`: it clears the app, opens the dev client,
   closes the dev menu and signs in. The clear keeps the background location task of the flow
   before from crashing the dev client.
3. Tap and assert on the visible Swedish text. Regular expressions (`'Kompisar.*'`) cover counts
   and names that change.
4. Wait with the subflows instead of fixed sleeps:
   - `settle.yaml` after a navigation or a list loading,
   - `settle-map.yaml` before anything on the map tab,
   - `close-dev-menu.yaml` if a dev-client dialog can show up mid-flow.
5. Add `- takeScreenshot: <screen>` once per screen. `mise run pictures` uses these names for the
   before/after page, so keep a name when the screen stays the same.
6. End where the next flow can start (`- back`), and leave the demo data as it was, or the flows
   that run after it see different data.
7. Name the new flow in the README count and in the `eparadar-verify` skill.
