# Development

Everything needed to build and change epaRadar. The overview is in the [README](../README.md).

| Folder                | What                                      |
| --------------------- | ----------------------------------------- |
| `apps/mobile`         | The app (React Native, Expo, Expo Router) |
| `apps/web`            | Website (Astro on Vercel)                 |
| `packages/theme`      | Shared colors, fonts, spacing and logo    |
| `packages/legal`      | Age limit and contact details, shared     |
| `supabase/migrations` | Database schema and access rules          |
| `supabase/tests`      | Database tests (pgTAP)                    |

## Install once

You need [mise](https://mise.jdx.dev), Docker, and an Android phone with **Developer options →
Wireless debugging** turned on.

```sh
git clone git@github.com:tlxq/eparadar.git && cd eparadar
mise run setup
```

This installs the tools, packages and git hooks, makes `apps/mobile/.env` from the example, starts
the local database and fills it with the demo data. Run it again after a pull that changes packages
or migrations.

`mise run phone` starts the local database and passes its URL and publishable key to Metro itself. `.env`
holds only the dev login, plus the Supabase values for a plain `npx expo start`. Store builds and updates use
the hosted project's values, all in the EAS environment `production`. Never put a service-role key in `.env`.

The Android build needs a Firebase project for push: download its `google-services.json` and put
it in `apps/mobile/`. It stays out of git; EAS builds read it from the file variable
`GOOGLE_SERVICES_JSON`.

Pair the phone the first time (the phone shows the address and code under **Pair device with
pairing code**):

```sh
mise exec -- adb pair <ip>:<port>
```

A phone already trusted over USB needs no pairing for wireless debugging.

### Android toolchain

`mise install` gives Java 17 and the Android command-line tools, not the SDK parts. Install those
once per machine:

```sh
eval "$(mise env)"
yes | sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0" "ndk;27.1.12297006"
```

These versions belong to Expo SDK 58 (React Native 0.88). After an Expo upgrade,
`cd apps/mobile/android && ./gradlew :app:assembleDebug --dry-run` stops at once and names the
versions it wants. The first build takes about 15 minutes, later ones a minute or two.
`apps/mobile/android` is generated (`npx expo prebuild --platform android --no-install`) and stays
out of git.

## Every day

```sh
mise run ep
```

A menu for the daily tasks below; each also runs without it (`mise run ep help`):

| Command                | Runs                                                                              |
| ---------------------- | --------------------------------------------------------------------------------- |
| `mise run ep start`    | `mise run dev`                                                                    |
| `mise run ep phone`    | `mise run phone` (its arguments too, like `--env production`)                     |
| `mise run ep status`   | `tools/stack status`                                                              |
| `mise run ep qr [url]` | a QR code in the terminal, by default for `https://app.eparadar.se`               |
| `mise run ep test`     | a menu: mobile, web, db, tools or all (`mise run ep test all` = `mise run check`) |
| `mise run ep stop`     | `tools/stack stop`                                                                |

`mise run dev` (Start everything):

One screen with a pane each for the local database, the Edge Functions, Metro and the website
(`localhost:4321`). Pick a pane with the arrow keys; `i` lets you type into it (`r` in Metro reloads
the app) and `Ctrl-Z` gives the keys back. `Ctrl-C` stops everything dev started; a database that was
already running keeps running. The Edge Functions run inside the local database and reload when a
file in `supabase/functions` changes. With no phone connected Metro starts anyway: run
`mise run phone` once the phone is on.

`mise run status` shows what runs (local Supabase, Metro and its database, the website, the
`eparadar_play` emulator, and any `e2e`, `pictures`, `phone` or `dev` still going). `mise run stop`
stops all of it, also what an earlier terminal or Claude session left behind. `e2e` and `pictures`
stop what they started themselves when they end or are cancelled: Metro, the emulator and local
Supabase. `mise run phone` stops Metro and a local Supabase it started, and leaves the emulator on
for the next run. A Supabase that was already running keeps running.

`mise run phone` runs only the Metro part. It finds the phone over Wi-Fi or USB, takes a real phone before the emulator, starts the emulator when no phone is on (a menu when
two phones are on), starts Metro against the local database in the background first (log
`.cache/logs/phone-metro.log`), rebuilds the app only when native code changed and opens the app. A failed
build stops Metro and exits with an error. Code changes then show up on the phone right
away.

The app it builds is the dev app: `com.tlxq.eparadar.dev`, named "epaRadar Dev", with a green icon.
It sits beside the store app on the same phone. A pill at the top of every screen says which
database it talks to ("Local"); production builds have no pill. In a dev build, hold the pill to
sign in as another seed user (password `testtest`); the list in `apps/mobile/src/lib/test-users.ts` is
checked against `supabase/seed.sql`.

| `--env`           | Database                          | Supabase values from         |
| ----------------- | --------------------------------- | ---------------------------- |
| `local` (default) | `supabase start` on this computer | `supabase status`            |
| `production`      | the live project, real users      | EAS environment `production` |

`APP_ENV` follows the build the same way: the EAS profile `development` is local, `preview` and
`production` are production and read the EAS environment `production` (`apps/mobile/eas.json`).
There is no staging project, a deliberate choice: every PR applies all migrations to a fresh
database in `check` instead. `mise run e2e` and `mise run pictures` always run local.
`mise run e2e:web` builds the web app against the local stack and runs the Playwright smoke test on it
(sign in, Profil, Flöde, Häng and Jag vill med, a profile, Inställningar, export, an app-only route, delete a throwaway account); the e2e
workflow runs it too. Any console error or uncaught page error fails it, except the browser's "play() request was
interrupted by a call to pause()": expo-video's web player drops the `play()` promise, so leaving the start screen
before its clip starts throws that, which is harmless.

Picture runs hold the clock so two runs of one commit give the same pictures: `e2e.sh --pictures` sets the
emulator to 12:00 (a fixed-offset zone) at the start of the current UTC hour before each flow, seeds the
database relative to that hour (the reset's seed file sets `app.seed_anchor` first, read by `pg_temp.seed_now()`
in `supabase/seed.sql`), and uses a fixed sign-up address (`PICTURE_STAMP`). The app build gets the same hour as `EXPO_PUBLIC_PICTURE_NOW`: ages ("25 min") and the map's age labels count from it, the resend countdown stands still, the text caret and the scroll bar are hidden, images show without their fade-in and the map keeps its dusk look. Plain `e2e` keeps the real clock. Every e2e run turns the emulator's animations off, which the app and the
map read as reduced motion (the map pulses stand still), hides the wifi icon, and
`settle-map.yaml` waits until the map reports it is idle (testID `map-idle`) instead of a fixed pause.

After hours of emulator uptime the Maestro driver stops starting. When a flow fails with a driver start or
connection error (`maestro_driver_failed` in `tools/lib/stack.sh`), `e2e.sh` restarts the emulator it started
(on CI too), sets it up again and runs that flow once more, once per flow, whatever the retry count. On an
emulator it did not start (the desk) it restarts adb, force-stops the driver and the app instead.

The e2e workflow runs after each merge to master that touches the app; while one run is going only the newest merge
waits, and it covers the ones between. It runs the flows as picture runs in dark mode, and in light mode too with
`-f light=true` (before a release), in seven shards per mode side by side (`.maestro/shards` says which flow runs where, balanced by the flow times, and
`tools/e2e-shards.test.js` fails when a flow is missing from it; `e2e.sh --shard N` runs one shard). Each job
keeps its pictures for a week. When all shards are green the `pictures` job merges the shards of a mode and keeps the
result as the artifact `pictures-dark` (and `pictures-light`) for 90 days; after a red run `gh run rerun <id> --failed`
runs only the failed shards and then these jobs. Its `compare` job finds the baseline with
`tools/pictures-baseline`: the newest green e2e with pictures whose commit is in the history of where the
branch meets `against` (default `master`; each green master run is the next one), and writes the
before/after page as the artifact `picture-page`; the run's summary gives the count and the download
command. `gh workflow run e2e.yml --ref <branch>` runs it for a design PR; `-f against=<tag>` compares with
a release, `-f against=<branch>` with an earlier run of the same branch. `pictures.sh --compare BEFORE AFTER`
builds the same page from two folders on the desk. `mise run pictures:open [run-id]` downloads the page of a run (default the newest one of this
branch that has it) into `~/.local/share/eparadar/pictures/ci-<run id>/` and opens it.

`mise run pictures:web` builds the website and shoots every page it built (found in the build output,
so new pages and `en/` are included) full-page at 390 and 1440 px wide with Playwright. It serves the
build itself, uses no Docker and no local database, and writes the pictures and an `index.html` to
`~/.local/share/eparadar/pictures/web/<branch>/`. The `playwright-core` package is pinned in the root
`package.json`; the task downloads Chromium for that exact version into `~/.cache/ms-playwright` the
first time (`npx playwright-core install chromium`).

| Need              | Command                                                |
| ----------------- | ------------------------------------------------------ |
| Force a rebuild   | `mise run phone -- --build`                            |
| Live database     | `mise run phone -- --env production`                   |
| Pick a phone      | `mise run phone -- --device <model>`                   |
| Same phone always | `ANDROID_SERIAL=<adb serial> mise run phone`           |
| Not on home Wi-Fi | `PHONE_HOST=<tailscale name> mise run phone -- <port>` |

Run every command through `mise exec --` so the pinned Node, Java and Android versions are used.

`mise run phone` and `mise run e2e` rebuild the dev app only when the `@expo/fingerprint` hash or the app's
install time differs from the stamp saved on the device (`/data/local/tmp/eparadar-dev-stamp`,
`apps/mobile/scripts/dev-build.sh`). The stamp lives on the device, so an app installed from another worktree,
PC or EAS is rebuilt. With `DEV_BUILD_APK_DIR` set, a build is kept there as `<fingerprint>.apk` and a later run with the same fingerprint installs it instead of building; the e2e workflow keeps that folder in the Actions cache (`e2e-apk-<fingerprint>-x86_64`), so a night without native changes skips Gradle. The e2e build log is `build.log` next to the other e2e logs. `mise run phone` reaches Metro through `adb reverse`, so the phone needs no route to
the computer's address.

### A phone that is somewhere else

With no adb connection, build a release APK and hand it over on a private network (a VPN both
devices are on):

```sh
cd apps/mobile/android
eval "$(mise env)"
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

About 3 minutes and 64 MB (all ABIs: 150 MB). Copy the APK alone into an empty folder, run
`python -I -m http.server 8099 --bind <vpn address>` there, open
`http://<vpn address>:8099/<file>.apk` on the phone, and stop the server afterwards. If the dev
client on the phone is current, Metro is enough: `npx expo start --dev-client`, then **Enter URL
manually** with `http://<vpn address>:8081`.

## Website photos

The home page pictures in `apps/web/src/assets/film` are stills of its 3D scene, shown while the 3D is off or
loading, and `cars.glb.gz` holds the car models the scene draws (gzip, unpacked in the browser). Their sources are
Sketchfab models, credited on `/credits`. Their licences: the Volvo 240 by realwallon is Sketchfab Free Standard
(commercial use allowed, no credit needed) and ships only inside the page's `cars.glb.gz`; the two Volvo 740s are
CC BY 4.0, credited with a link to the licence and marked as changed. `look/hero.webp` is only the base of the share picture
(`npm run generate-og-image`). It started as a day picture from an image model (SDXL RealVisXL V5.0, run on
the desk): `tools/photo-night <in> <out>` grades one to night and `tools/photo-sign <in> <out> <centre x> <bottom y>
<width>` paints a soft, lit LGF sign over the car's plate. Both need ImageMagick (`magick`).

`/.well-known/security.txt` expires a year after the website's last deploy, and the website deploys only when
`apps/web` changes: a year with no website change needs one redeploy.

## Gotchas

**Build and phone**

- Metro reads `apps/mobile/.env` only when it starts: restart it after a change. Without the two
  Supabase values the app throws at start. Values set in the shell win over `.env`.
- `mise run phone` refuses a running Metro started for another `--env`: the Supabase values are
  baked into the bundle when Metro starts. Stop it and run again. It also refuses a running Metro
  that serves another checkout (a worktree against the main checkout): stop it, or set `METRO_PORT`.
- With both apps installed, an `eparadar://` link asks which app opens it: they share the scheme.
  `mise run e2e` removes `com.tlxq.eparadar` from the emulator for that reason.
- A fresh worktree has no packages: `mise run e2e` runs `npm ci` there first (a few minutes once)
  and makes the inlined map file. Never link `node_modules` from another checkout.
- `google-services.json` holds one Firebase Android app per package (`com.tlxq.eparadar` and
  `com.tlxq.eparadar.dev`). `app.config.ts` leaves the file out of a build whose package it lacks, and
  that build has no push and no Crashlytics (its plugins need the file). iOS gets Crashlytics with the
  Apple step: a Firebase iOS app, its `GoogleService-Info.plist` and `useFrameworks: 'static'`. After a change in Firebase, put the new file in `apps/mobile/` and in the
  EAS file variable `GOOGLE_SERVICES_JSON` of all three environments.
- A build that looks stuck: piping `expo run:android` through `tail` shows nothing until the end.
  Look at the time on `android/app/build/outputs/apk/debug/app-debug.apk`,
  `adb shell pidof com.tlxq.eparadar.dev` and `adb logcat -d | grep FATAL`. A dev client that died on
  start (the screen locked during install) comes back with
  `adb shell am start -n com.tlxq.eparadar.dev/.MainActivity`.
- `expo run:android --device` takes the model name (`adb devices -l`), not the adb serial. With one
  phone connected, leave it out.
- A phone with a VPN app can send a LAN address into the tunnel, and the dev client then times out
  on "Host unreachable". Point it at the computer's VPN address instead:
  `adb shell am start -a android.intent.action.VIEW -d "exp+eparadar://expo-development-client/?url=http%3A%2F%2F<vpn address>%3A8081"`.
- "This app isn't optimized for the latest version of Android" with dead touches comes from the dev
  menu's performance monitor. Open the dev menu (`adb shell input keyevent 82`) and turn it off.
- When logcat can't be trusted for JS output, write lines with `expo-file-system` to
  `documentDirectory/debug.log` and read them with `adb shell run-as com.tlxq.eparadar.dev cat <path>`.
- `astro dev --background` keeps running after the terminal closes: `astro dev status|stop|logs` in
  `apps/web`. Astro 7 also goes to the background by itself when it detects an AI agent, such as
  Claude Code, and the website pane in `mise run dev` then ends at once. Any value in
  `ASTRO_DEV_BACKGROUND` turns that off: test dev from an agent with
  `ASTRO_DEV_BACKGROUND=0 mise run dev`. Add `--host` to reach the site from another device.

**Database**

- Realtime and deletes: by default a DELETE event carries only the primary key, so a
  `postgres_changes` filter on another column never matches it. A realtime table filtered on other
  columns needs `replica identity full` (as `friendships`, `locations` and `meetup_checkins` have).
- `delete from storage.objects` is stopped by Supabase's `protect_delete()` trigger. Remove test
  uploads through the Storage API.
- Supabase's ports (54320–54329) sit inside Linux's range for outgoing ports, so on a GitHub runner
  a random connection can take one first ("failed to bind host port ... address already in use").
  `reserve_supabase_ports` (`tools/lib/stack.sh`) keeps new connections off them: first in the shared
  `setup` action, before any download, and again when the stack starts. It can't free a port already taken; a failed
  start prints who holds it.
- Writing database tests: [supabase/tests/README.md](../supabase/tests/README.md).

**Driving the app with mobile-mcp** (`.mcp.json`; it drives whatever `adb devices` lists and never
builds or installs)

- Tap coordinates are real screen pixels. A screenshot is scaled down and its reply gives the
  factors: multiply before every tap. A tap at the wrong scale fails without an error.
- Element positions go stale after any layout change: list the elements again right before a tap.
- A swipe from mid-screen did not trigger pull-to-refresh on the feed. Start nearer the top of the
  list or swipe further before blaming the app.
- To clear a text field use `mobile_type_keys` or `adb shell input keyevent 67`. On some phones
  keyevent 123 opens a system settings screen.
- `expo start --web` runs from `apps/mobile`, not the repo root.
- `expo export` reads the live `apps/mobile/.env` and reuses Metro's cache, so a local web build can
  talk to the live project. Local web builds set `EXPO_NO_DOTENV=1` and `--clear` and pass the local
  values in the shell, as `mise run e2e:web` does.

## Before a pull request

GitHub runs `mise run check` (lint, types, tests, pgTAP, tools tests, shellcheck, knip, the package guards; Turborepo
skips unchanged parts) and `tools/public-guard range` on every PR and on master. A ruleset holds the merge until `check`
is green. The PR checklist (`.github/pull_request_template.md`) says what ran. On the desk run only the tests of what
the change touches, plus `npx knip` before each push; `mise run e2e` only to chase a failure. Commit with
`npm run commit` for a guided Conventional Commit message.

The Maestro e2e (`.github/workflows/e2e.yml`) runs after each merge to master, skipped when nothing in the app changed
since the last green run (why: `docs/decisions/e2e-after-merge.md`). `mise run release:build` and `release:update` only
run from a commit a green e2e covers (`tools/e2e-green`; `gh workflow run e2e.yml --ref master` runs it now). A branch
run (`--ref <branch>`) is only for a PR that changes a shared part used on many screens (`apps/mobile/src/components`,
`packages/theme`). Before a release it runs on master in light mode too (the release steps below); Tom looks at that
page and at the merged screens on the phone, all at once.

On GitHub the check runs with `MISE_ENV=ci`, so `mise.ci.toml` leaves out the tools only the phone
builds and flows need (Java, Android SDK, Maestro, eas-cli). A tool the check starts to need comes
out of that list. The e2e workflow runs with `MISE_ENV=e2e`: `mise.e2e.toml` leaves out what the
flows don't need (Android SDK, eas-cli, release-please).

### Lint guards in the app

- A tap control (`Pressable`, `Touchable*`) with no `Text` or `ThemedText` inside needs an
  `accessibilityLabel`, or `accessible={false}` when its parent is the control. It is a local
  `no-restricted-syntax` rule in `apps/mobile/eslint.config.js`. `eslint-plugin-react-native-a11y` was
  left out: it has had no release since 2024 and only runs on eslint 8.
- The words docs/ux.md says not to use are one list, `tools/word-rules.cjs`, run as `no-restricted-syntax`
  selectors on text only: `apps/mobile/src/i18n/sv.json` (`@eslint/json`, `eslint.words.config.js`), the website's
  `.astro` text and `src/content` (`eslint-plugin-astro`), and `packages/legal`. A new banned word is one line in the
  list, with a case in `tools/word-rules.test.js`. English text (`en` in `home.ts`, `pages/en`) and `<script>` code are
  skipped. Rules left out for false hits: `ställe` (it is also the name of the 24-hour pin), `OK`/`Ja`/`Nej` inside longer
  text, and `Godkänn` as a verb in other senses ("godkänner du" for the terms).
- dependency-cruiser (`apps/mobile/.dependency-cruiser.cjs`, part of the app's `lint`) stops shared code
  (`components`, `constants`, `hooks`, `i18n`, `lib`, `store`) from importing a feature or a screen, a
  feature from importing a screen, import cycles, and app code from importing test helpers. There are no
  exceptions: a new crossing fails.

### Package guards

- `.npmrc` sets `strict-allow-scripts=true`: an install script not listed in the root `package.json`
  `allowScripts` stops `npm ci` (a workspace's own `allowScripts` is ignored). A new dependency with an
  install script needs an allow (`true`) or deny (`false`) entry there.
- `min-release-age=3`: new resolutions only take versions 3+ days old.
- `tools/osv-gate` in `mise run check` stops on a high or critical hole in a shipped package
  (`--ships maplibre-gl`: a dev package inlined into the app). Accept one for a while in
  `osv-scanner.toml` with `ignoreUntil` and a reason.
- `tools/pin-check` stops on a tool or Edge Function import that floats: every `mise.toml` tool is
  exact, `eas.json` `cli.version` equals mise's eas-cli, the web's `engines.node` is mise's Node major
  (`22.x`, what Vercel builds with), and the functions' `deno.json` pin the app's supabase-js version, and every app dependency has one copy in
  the lockfile (a second copy of a native module, like reanimated pulled in by expo-router, gets a root
  `overrides` entry with the app's version), and at the root, where the Expo CLI loads it.
- No Dependabot: `mise run deps` lists outdated packages. Bump them in `apps/mobile/package.json` and run
  `npm install` from the root, not `npx expo install --fix` (it installs inside `apps/mobile` and leaves copies
  there that the Expo CLI cannot load).

## Store builds and live deploys

```sh
mise run release:pr        # tag a merged release PR, then open or update the next one
mise run release:tag       # tag a merged release PR and make its GitHub release (no new PR)
mise run release:scan      # speed and MobSF scan of a release APK on the phone (release PR)
mise run release:build     # production bundle for the Play Store (EAS cloud build)
mise run release:submit    # latest production build to the Play closed test track (alpha)
mise run release:pictures [tag]  # the release's e2e pictures framed for the Play listing (docs/assets/store/)
mise run release:update preview  # this commit's JS over the air (preview or production)
mise run db:diff           # migrations the live project is missing (read-only, needs `supabase link`)
mise run db:approve        # approve the waiting migrations run (Claude Code asks Tom first)
mise run fn:deploy [name]  # deploy Edge Functions by hand (fallback): asks for the project ref
```

Releases run on GitHub (`.github/workflows/release.yml`, `.github/workflows/ota.yml`); the commands above are the
fallback when Actions is down or a step must be redone by hand.

- Merging the release PR into master starts the release workflow. It runs only when the merged PR came from
  release-please's branch. It checks that a green e2e covers the release commit or its parent (the release commit only
  bumps versions, so a green e2e before it counts; when none does, `gh workflow run e2e.yml --ref master` and then
  rerun the failed job), tags `vX.Y.Z` with the GitHub release
  (`release:tag`), runs the EAS production build (`release:build-eas`) and submits it to the Play alpha track
  (`release:submit`). A person looks at the screens page and merges; nothing else is typed.
- After merging the release PR, wait until the `release` run has made its tag (a minute or two) before merging a change
  to `.github/workflows/`. GitHub refuses a release (403, or 404 from the desk) on a commit whose workflow files differ
  from master. If it happened (0.7.1): push the tag with git over SSH (`git push origin <release commit>:refs/tags/vX.Y.Z`),
  run `gh release create vX.Y.Z --verify-tag --notes-file <its changelog part>`, change the release PR's label from
  `autorelease: pending` to `autorelease: tagged`, and rerun the failed job.
- The over-the-air update is the `ota` workflow, started by hand from the Actions tab (**Run workflow**, pick the
  channel). It runs `release:update`, so it refuses when no green e2e covers the commit or no finished build on the
  channel has the same runtime, like the desk command.
- The GitHub secrets, pasted by Tom: `EXPO_TOKEN` (an Expo access token for the account that owns the EAS project;
  both workflows) and `GOOGLE_SERVICES_JSON` (the contents of `apps/mobile/google-services.json`; the `ota`
  workflow, since the update's runtime fingerprint hashes that file). The Play service account key stays in EAS
  (see `release:submit` below), so Play needs no secret on GitHub. The tag and the e2e lookup use the workflow's own token.
- `release:pr` still runs on the desk: it opens the next release PR and signs its commit, which an Actions token
  can't do (a PR opened by it never starts `check`).

A release, in order:

0. Is a store build worth it? `git log <last tag>..master --oneline -- apps/mobile packages` lists what reaches the
   phone (the website goes live on merge). A JS-only fix goes over the air instead (the `ota` workflow); a store build
   is for native changes or a set of changes worth a Play review. Nothing in the list: no release.
1. `mise run release:pr`. release-please reads the Conventional Commits since the last release (`apps/web` left out)
   and keeps one release PR open. It bumps the version in `package.json`, `apps/mobile/package.json`,
   `apps/mobile/app.json` and the lockfile, and writes `CHANGELOG.md`. release-please makes its commit through the
   GitHub API, unsigned, and the ruleset takes only signed commits, so `tools/release-pr` signs it again on the desk
   with `gh auth token` and force-pushes the release branch.
2. The e2e workflow on master in both modes against the last release
   (`gh workflow run e2e.yml --ref master -f light=true -f against=<last tag>`). The page shows every screen against
   the last release's pictures. Not on the release branch: its commit is not in master's history, so its run never
   opens the release gate.
3. `mise run release:scan` on the desk with the phone on: it builds a release APK against the local stack, measures
   the `.maestro/perf/release-scan.yaml` flow with Flashlight five times and scans the APK with MobSF in Docker. It
   fails when the median share of late frames (Android's `dumpsys gfxinfo` "Janky frames", read after each run) is
   over 5 %, RAM peaks over 600 MB or MobSF reports a high or warning finding not in `tools/release-scan.known` (an
   accepted one goes there with the PR that accepts it). Flashlight's FPS is shown but does not decide: it counts a
   still screen as slow. A clean scan adds the release's numbers to `tools/release-scan.history`, shown next to the
   next scan; commit it with the release PR. The phone's dev app is replaced, so `mise run phone` reinstalls the dev
   build after.
4. Tom looks at the e2e page and at the merged screens on the phone, then merges when `check` is green. The release
   workflow does the rest (above).

`release:build`, by hand: EAS counts the build numbers and builds only what is committed (`requireCommit` in
`eas.json`), so commit first. A local Android build rewrites library manifests in `node_modules`, so
`apps/mobile/.fingerprintignore` leaves them out of the fingerprint, or EAS stops the build on a fingerprint mismatch.

`release:submit` sets `APP_VARIANT=store`, or `app.config.ts` gives the dev package and EAS looks up
the wrong app. It uploads with a Google service account key that EAS keeps for `com.tlxq.eparadar`
(added once with `eas credentials`, never in the repo). Google takes no API upload until a first
bundle has gone into the Play Console by hand.

`release:update <channel>` sends the JS of the current commit to the builds on that channel
(`eas.json` gives the preview and production profiles their channel) and takes the Supabase values and the site key
from the EAS environment `production`, never from `.env`. It builds the store variant
(`APP_VARIANT=store`) with `APP_ENV=production`, so its fingerprint matches the store builds. An update reaches only builds with the
same runtime fingerprint (`runtimeVersion` policy `fingerprint`): the same native modules, config
plugins and `app.json`, version included. A native change or a merged release PR needs a new build;
the update then waits for it. Updates are not code-signed: EAS signs only on a paid plan (why:
`docs/decisions/unsigned-updates.md`). Builds up to 0.7.1 carry a signing certificate and take no update. `tools/ota-target` stops `release:update` when no finished build on the channel
has this commit's fingerprint, since such an update would reach no phone. It also stops when packages
are not installed or `apps/mobile/google-services.json` is missing (a fresh worktree), since the
runtime would then be wrong. The EAS build server has no git, so it reads only
`apps/mobile/.gitignore`: `/android` and `/ios` stay there, or the server hashes the generated
native folders and no update from the desk matches its builds. A fix for a frozen build then goes
out from a branch `release/<build>` off that build's commit: cherry-pick the fixes and the e2e workflow, run
`gh workflow run e2e.yml --ref release/<build>`, and send `release:update` from that branch once it is green
(`tools/e2e-green` takes a green run from any branch whose commit is in the history).

To stop old store builds (a database change their code can't handle), raise `minBuild` in
`apps/web/public/app/version.json` to the first build that works and merge it: the website deploy
puts it live, and older builds show only "Uppdatera appen" ([why](decisions/version-gate.md)).

A shareable test APK: `cd apps/mobile && mise exec -- eas build --profile preview --platform android`.

Migrations, Edge Functions and the website reach production through GitHub. Every push to master starts the
`deploy` workflow (`.github/workflows/deploy.yml`). Its first job (`tools/deploy-changes`) lists the migration files and the
Edge Functions changed since the last successful deploy run. A function counts as changed when a file in its
folder or a file it imports (`supabase/functions/_shared`, `packages/legal`, `packages/theme`) changed; folders
starting with `_` are shared code, not functions. When
there are any, the second job uses the GitHub environment
`production`, where Tom is the required reviewer, so it waits for his Approve (run page, Review
deployments). After the Approve it links the project, prints `supabase db push --dry-run` (the exact
migrations, also in the run summary), runs `supabase db push --include-all` (`tools/migration-order` keeps a new migration newer than master's, but
two open PRs can still merge out of timestamp order) and then `supabase functions deploy` for the changed functions. The environment holds the secret
`SUPABASE_ACCESS_TOKEN` and the variable `SUPABASE_PROJECT_REF`, and only master may use it. No database
password: the CLI logs in with a short-lived login role made from the access token, as on the desk. The last job starts the Vercel production deploy through the deploy hook in the
secret `VERCEL_DEPLOY_HOOK` of the environment `website` (master only, no reviewer), and runs only
when that job went through or had nothing to do, and only when Turborepo says `apps/web` or a package it uses changed since the last
good deploy (`website=yes` from `tools/deploy-changes`). The web app on app.eparadar.se (`apps/mobile`, its own Vercel project) deploys the same way
through the secret `VERCEL_APP_DEPLOY_HOOK` when `apps/mobile` or a package it uses changed (`app=yes`). Vercel's free plan allows 100 deployments a day for the whole account, a
skipped build in Vercel's own Ignored Build Step still counts, and a deploy for every app-only push ran into that limit. Both `vercel.json` files turn off Vercel's own
deploys from git (`git.deploymentEnabled: false`), for master and for PRs alike: the website never runs ahead of the database, and no PR
push spends the daily limit. Nobody looked at the previews (the picture check runs on the emulator), and an Ignored Build Step skip still counts, so the deploy hooks are the only builds. The CLI version is the one in `mise.toml`, and `tools/pin-check` fails on a workflow
action that is not pinned to a commit SHA. Only the apply job and the website job queue (each its own
concurrency group), not the whole run: a run waiting for the Approve holds only the apply slot, so a push
without migrations or functions deploys the website at once. A newer run already holds everything since the
last good deploy, so when one waits behind the Approve, GitHub drops the older queued one. Why Approve: [decisions/migrations-by-approve.md](decisions/migrations-by-approve.md).

The Approve can also come from the chat: `mise run db:approve` (`tools/db-approve`) finds the one
deploy run waiting on master, prints its commit, the migrations live lacks and the live ones the commit lacks (renamed or removed; from `supabase migration list --linked`) and the Edge Functions it deploys, and approves it
with Tom's `gh` login, so GitHub records him as the approver. Claude's project settings make Claude
Code ask Tom before each `db:approve`, and deny a direct `gh api` call to `pending_deployments`. Claude
runs it only after Tom says yes to those migrations and functions.

`fn:deploy` is the fallback by hand. It goes through `tools/live-guard`: it refuses inside Claude Code and without a terminal, and
goes on only when the linked project's ref is typed. Claude may run `db:diff`, never `fn:deploy`.

History: daily builds moved from EAS cloud to the local toolchain above in September 2026, because
the free queue was the slow part; EAS is for store builds only. An EAS project ID is tied to one
slug for good, so the rename from Epadunk needed a new EAS project (`eas init --id <old id>` only
rewrites the local slug back). `eas submit` holds no credentials in `eas.json` and asks for them.

## When something live goes wrong

Undo first, find the cause after. Every step that touches the live project needs Tom's OK, as always.

- **An over-the-air update** breaks the app: `cd apps/mobile && mise exec -- eas update:rollback`
  picks the latest update on the channel and publishes the one before it again (or the build's own
  JS when there is none). Reaches phones at their next start.
- **A store build** can't be taken back: Google never accepts a lower version code. Fix the JS with an
  update when the fault is there; otherwise revert on master and run `release:build` again.
- **A migration** has no down step. Revert the PR, or write a new migration that undoes it, and let it
  go through the usual Approve. The pgTAP tests run on it like on any other.
- **An Edge Function**: revert the PR; the deploy after the Approve puts the old code back. Faster by
  hand: Tom runs `mise run fn:deploy <name>` from the old commit.
- **The website**: Vercel's Instant Rollback (dashboard, Deployments) puts the last good deployment
  back at once. After it, Vercel stops moving the domain to new deployments: once the fix is merged,
  promote its deployment, or the next deploys never go live.
- **Lost or broken data**: a nightly encrypted dump of the live database is kept 14 days on a private
  machine (the job and its restore steps live outside this repo). Restore into a throwaway local
  container, never straight onto live, and copy back only the rows that are needed. The same job
  copies the Storage files (avatars, post and spot photos) next to the dump, kept as long.

## Rules

The project rules (privacy, database, workflow) live in [CLAUDE.md](../CLAUDE.md).

## More docs

- [Architecture](architecture.md): the parts and how they talk.
- [Decisions](decisions/README.md): why the map is a WebView, builds are local, there is no
  Dependabot and the avatars bucket is private.
- [Maestro flows](../.maestro/README.md): how to add one.
- [Mark and app icon](../packages/theme/assets/README.md): how the mark is drawn and rendered.
- Store texts: [listing](store-listing-sv.md).
- [Security](../SECURITY.md): how to report a hole.
