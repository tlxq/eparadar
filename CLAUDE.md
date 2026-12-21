# epaRadar

Social map app for EPA-traktor drivers. Most users are minors (15+), so the privacy
rules below are hard requirements, not preferences. Setup and commands: `README.md`.
Builds, phone and gotchas: `docs/development.md`. Writing database tests: `supabase/tests/README.md`.
Open work: GitHub issues and milestones (`gh issue list`); the goal: `ROADMAP.md`.
How screens behave and read: `docs/ux.md`. How-to rules per area (security, design, …): `.claude/rules/`. Why things are the way they are:
`docs/decisions/`. The parts and how they talk: `docs/architecture.md`.

## Reference apps

- The reference apps are named in `CLAUDE.local.md`, not in the repo. Files, issues and PRs say "the reference
  apps" or "big apps", never their names.
- Before a choice, say what these apps and a 2–5 person team do. A choice that goes against them gets a note in
  `docs/decisions/`.

## Privacy and safety rules

- Location sharing is opt-in, off by default, friends-only, never public.
- Every table has RLS enabled. Policies are scoped `to authenticated`.
  Never use `using (true)` on a table that holds user data.
- Nothing is readable by the `anon` role. The anon key ships in the app,
  so treat it as public.
- `security definer` functions must set `search_path`, check `auth.uid()`,
  and `revoke execute ... from public, anon`.
- Data that reveals where someone is or was (positions, check-ins, spots,
  statuses) must have an expiry enforced on the server.
- Storage buckets are private unless there is a written reason, and have a
  file size limit and allowed MIME types.
- Any screen with user-generated content needs both block and report.
- A new data type or third-party service means updating the privacy policy
  in the same PR: `packages/legal/src/privacy.ts` (the website and the app both show it).
- Secrets never go in the repo or the app. The service-role key is server-side only.
- Safe to make public at any time: test and seed data are made up (names, emails, a neutral public
  place). Real accounts, family, home and device names never go in files, commit messages, issues or
  PR text. Screenshots come from demo data and live in `docs/assets/`. `tools/public-guard` checks
  this at commit.

## Database changes

- Every migration comes with a pgTAP test for four callers: logged out, a stranger, a friend and
  the owner (how: `.claude/rules/security.md`).
- The Supabase project `epaRadar` is live with real users. Never apply
  migrations or change data there without asking first. Test locally.

## Workflow

- Run commands through `mise exec --`.
- Checks: GitHub runs `mise run check` and `tools/public-guard range` on every PR and on master; the merge waits for
  `check`. Claude opens each PR with auto-merge on (`gh pr merge --auto --squash`). On the desk: only the tests of what
  the change touches, plus `npx knip` before each push. What runs where: `docs/development.md` (Before a pull request).
- E2e runs by itself after each merge to master; nobody waits for it in a PR, and a red run is the next session's first
  fix. A PR that changes a screen's text or buttons updates that screen's flow and runs it
  (`mise run e2e -- .maestro/flows/<flow>.yaml`; which one: `docs/screens.md`).
- Pictures: machines check every PR, a person looks at releases and design changes (`workflow:picture-check`; the
  release steps: `docs/development.md`).
- Package guards, pins and `mise run deps` (no Dependabot): `docs/development.md`. Git hooks are lefthook: `lefthook install` once per clone. Inside Claude Code, long tasks log to `.cache/logs/<task>.log` (`tools/quiet`).
- The reviewer fails a PR whose "Senior bar" section is empty, generic or says "n/a" without a reason, or whose gap is visible in the diff but not named.
- Work on a branch (`feat/`, `fix/`, `chore/`) and open a PR. Conventional Commits.
- One reviewed commit per change.
- No comments in code. App and website text in Swedish; developer tool output (`tools/`, `apps/mobile/scripts/`, `mise.toml`) in English.
