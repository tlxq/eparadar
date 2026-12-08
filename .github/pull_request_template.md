## What and why

## Checks

- [ ] Tests of what the change touches, run on the desk (the full `mise run check` runs on GitHub)
- [ ] Touches `apps/mobile/src`: `mise run e2e`
- [ ] Changes how a screen looks: `mise run pictures`, and Tom has looked at the page
- [ ] A migration: pgTAP cases for logged out, a stranger, a friend and the owner
- [ ] A new data type or third-party service: privacy policy updated on the web and in the app
