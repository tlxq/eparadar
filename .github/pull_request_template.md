## What and why

Fixes #

## Checks

- [ ] Tests of what the change touches, run on the desk (the full `mise run check` runs on GitHub)
- [ ] A shared UI part or a release PR: `gh workflow run e2e.yml --ref <branch>` (release: `-f against=<last release tag>`), and Tom has looked at the page
- [ ] A migration: pgTAP cases for logged out, a stranger, a friend and the owner
- [ ] A new data type or third-party service: privacy policy updated on the web and in the app
