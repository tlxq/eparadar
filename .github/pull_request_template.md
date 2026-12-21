## What and why

Fixes #

## Senior bar

What the reference apps do here, and where this PR still falls short (a real answer; "nothing" only with the reason):

## Checks

- [ ] Tests of what the change touches, run on the desk (the full `mise run check` runs on GitHub)
- [ ] A screen's text or buttons: its Maestro flow is updated and run on the desk
- [ ] A shared UI part: `gh workflow run e2e.yml --ref <branch>`; a release: `--ref master -f light=true -f against=<last release tag>`; and Tom has looked at the page
- [ ] A migration: pgTAP cases for logged out, a stranger, a friend and the owner
- [ ] A new data type or third-party service: privacy policy updated in `packages/legal/src/privacy.ts`
