# No Dependabot pull requests

**Chosen:** no Dependabot version pull requests. `mise run deps` lists outdated packages and Expo SDK
mismatches, and `tools/osv-gate` in `mise run check` stops on a high or critical hole in a shipped
package. A hole can be accepted for a while in `osv-scanner.toml` with `ignoreUntil` and a reason.

**Why:** Expo pins many packages to the SDK, so single-package bumps often break the build, and the
root `overrides` make Dependabot's security PRs fail. One way to update, run when there is time to
test, is easier to trust than a stream of PRs. GitHub's security alerts stay on.

**What would change it:** updates falling behind for months. `mise run deps` would then run on a
timer instead.
