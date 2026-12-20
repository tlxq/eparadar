## What and why

Fixes #

## Senior bar

What the reference apps do here, and where this PR still falls short (a real answer; "nothing" only with the reason):

## Checks

- [ ] Tests of what the change touches, run on the desk (the full `mise run check` runs on GitHub)
- [ ] A shared UI part or a release PR: `gh workflow run e2e.yml --ref <branch>` (release: `-f against=<last release tag>`), and Tom has looked at the page
- [ ] A migration: pgTAP cases for logged out, a stranger, a friend and the owner
- [ ] A new data type or third-party service: privacy policy updated on the web and in the app
