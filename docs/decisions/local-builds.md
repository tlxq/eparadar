# Daily builds are local, EAS only for the stores

**Chosen (2026-09):** `mise run phone` builds the dev client on the desk and rebuilds only when the
native fingerprint changes. EAS builds only the `preview` and `production` profiles
([development.md](../development.md#store-builds)).

**Why:** the free EAS queue was the slow part of every native change. A local build takes about
3 minutes and costs nothing.

**What would change it:** iOS store builds need a Mac or EAS. They go through EAS when there is an
Apple account.
