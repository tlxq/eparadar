# epaRadar

Social map app for EPA-traktor drivers. Most users are minors (15+), so the privacy
rules below are hard requirements, not preferences. Setup and commands: `README.md`.
Builds, phone and gotchas: `docs/development.md`. Writing database tests: `supabase/tests/README.md`.
Open work: `ROADMAP.md`.
How-to rules per area (security, design, …): `.claude/rules/`. Why things are the way they are:
`docs/decisions/`. The parts and how they talk: `docs/architecture.md`.

## Reference apps

- How the app works: Snapchat's Snap Map and Life360 (friends on a map, sharing on and off, ghost mode).
- How the code is built: the Bluesky app (`bluesky-social/social-app`, open-source Expo and React Native).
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
  in the same PR, in both `apps/web/src/pages/integritetspolicy.astro` and
  `apps/mobile/src/app/privacy.tsx`.
- Secrets never go in the repo or the app. The service-role key is server-side only.
- Safe to make public at any time: test and seed data are made up (names, emails, a neutral public
  place). Real accounts, family, home and device names never go in files, commit messages, issues or
  PR text. Screenshots come from demo data and live in `docs/assets/`. `tools/public-guard` checks
  this at commit.

## Database changes

- Every migration comes with a pgTAP test in `supabase/tests/database` for four callers:
  logged out, a stranger, a friend and the owner (`.claude/rules/security.md`).
- The Supabase project `epaRadar` is live with real users. Never apply
  migrations or change data there without asking first. Test locally.

## Workflow

- Run commands through `mise exec --`.
- The full `mise run check` runs once, on GitHub, for each PR and on master; on the desk run only the tests of what the change touches, plus `npx knip` before each push (a few seconds; an unused export otherwise fails `check` on GitHub). `mise run check` covers mobile lint, typecheck and tests; web typecheck and build; the pgTAP database tests (`tools/db-test`, which starts the local Supabase stack when it is down); the tools' own tests (`tools/*.test.js`); shellcheck on every bash script in `tools/` and `apps/mobile/scripts/`; all run by Turborepo (`turbo.json`), which skips a task whose inputs (a package's files, shared packages, lockfile; `supabase/` for pgTAP) haven't changed; its cache lives in `.turbo/` and, on GitHub, in the Actions cache; then unused code with knip. A PR that touches `apps/mobile/src` also runs the e2e on GitHub (`.github/workflows/e2e.yml`: the Maestro flows in `.maestro/` against the local demo data); `mise run e2e` runs the same on the desk emulator, for a flow you are writing or a failure you are chasing (it starts its own Metro against the demo data and refuses an already running Metro it can't prove is local). `mise run pictures` (all 51 screens, about 20 minutes; a before/after page per screen, see the `workflow:picture-check` skill) runs, and Tom looks at the page, at two points only (Tom 12-09, what small app teams do: machines check every PR, a person looks at releases and design changes): on a PR whose point is how screens look (a redesign step, a new screen), and before each store release (with the release PR, against the last release's pictures; save that run as the baseline). Other PRs skip it, also when a value they move shifts a pixel. GitHub runs `mise run check` and `tools/public-guard range` (each new commit, the PR title and body) on every PR and on master, and a ruleset holds the merge until that `check` is green (Tom 11-17); Claude opens each PR with auto-merge on (`gh pr merge --auto --squash`), so GitHub merges it once `check` is green; the pre-push hook skips it here because the repo is public (`.public-repo`). The PR says which of these ran (the checklist in `.github/pull_request_template.md`). No Dependabot. `mise run deps` lists outdated packages instead of Dependabot. Git hooks are lefthook: `lefthook install` once per clone. Inside Claude Code, `check`, `e2e` and `pictures` write their full log to `.cache/logs/<task>.log` and print only the result and the failures (`tools/quiet`).
- Package guards: `.npmrc` sets `strict-allow-scripts=true` (an install script not listed in the root `package.json` `allowScripts` stops `npm ci`; a workspace's own `allowScripts` is ignored) and `min-release-age=3` (new resolutions only take versions 3+ days old). A new dependency with an install script needs an allow (`true`) or deny (`false`) entry there. `tools/osv-gate` in `mise run check` stops on a high/critical hole in a shipped package (`--ships maplibre-gl`: dev package inlined into the app); accept one for a while in `osv-scanner.toml` with `ignoreUntil` + reason. `tools/pin-check` stops on a tool or Edge Function import that floats: every `mise.toml` tool is exact, `eas.json` `cli.version` equals mise's eas-cli, the web's `engines.node` is mise's Node major (`22.x`, what Vercel builds with), and the functions' `deno.json` pin the app's supabase-js version.
- Work on a branch (`feat/`, `fix/`, `chore/`) and open a PR. Conventional Commits.
- One reviewed commit per change.
- No comments in code. App and website text in Swedish; developer tool output (`tools/`, `apps/mobile/scripts/`, `mise.toml`) in English.
