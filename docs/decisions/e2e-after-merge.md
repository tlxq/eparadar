# E2e runs after the merge, in dark mode

**Chosen:** the Maestro e2e runs on master after each merge that touches the app, in dark mode, in five
shards side by side. Light mode runs only before a release. No PR waits for it. The big apps we compare with run
theirs at night; ours used to run at night in both modes, and by hand on branches.

**Why:** 60 runs up to 2026-12-21 showed that a red run is nearly always a real break: a flow that failed, failed
on its second try too, usually with the same error in dark and light. So the second mode mostly repeated the first,
and what cost time was finding the break late, after a day of merges, when several branch runs had already failed on
it. A run per merge points at one to three merges. The runners are free for a public repo.

**The price:** master can be red for a while, and a fault that only shows in light mode waits for the release run.
Neither reaches a phone: a build and an update start only from a commit that a green e2e covers (`tools/e2e-green`).

**What would change it:** more people merging, so that a red master stops others (then a small set of flows on
each PR); a fault in light mode that reached users; or a runner limit.
