<p align="center">
  <img src="apps/web/public/og-image-en.jpg" alt="epaRadar: more than just a triangle." width="100%">
</p>

<p align="center">
  <a href="https://github.com/tlxq/eparadar/actions/workflows/check.yml?query=branch%3Amaster"><img alt="check" src="https://img.shields.io/github/actions/workflow/status/tlxq/eparadar/check.yml?branch=master&label=check"></a>
  <a href="https://github.com/tlxq/eparadar/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/tlxq/eparadar"></a>
  <a href="LICENSE"><img alt="License: all rights reserved" src="https://img.shields.io/badge/license-all%20rights%20reserved-lightgrey"></a>
  <br>
  <img alt="Expo" src="https://img.shields.io/badge/Expo-000020?logo=expo&logoColor=white">
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-20232a?logo=react&logoColor=61dafb">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-3ecf8e?logo=supabase&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white">
</p>

<p align="center">
  <a href="https://app.eparadar.se"><b>Open the web app</b></a> · <a href="https://eparadar.se">eparadar.se</a> · on the Google Play closed test, on its way to the stores
</p>

Friends on a live map. Only friends see where you are. A Swedish app for young drivers of EPA and
A-traktor cars: add friends, share where you are with them only, and plan meetups, on the phone and
in the browser. Designed, built and run by one developer, from the database rules to the store
release.

<!-- Screenshots: from the demo data (made-up people around Södermalm), dark mode, from the e2e run's pictures. -->
<p align="center">
  <img src="docs/assets/screenshots/karta.png" alt="Kartan med polare, platser och ett häng" width="30%">
  <img src="docs/assets/screenshots/flode.png" alt="Flödet med polare ute just nu" width="30%">
  <img src="docs/assets/screenshots/traff.png" alt="En träff med vilka som vill med" width="30%">
</p>

## Why it exists

Young drivers of EPA and A-traktor cars meet up in parking lots and drive together. They plan it in
group chats and on maps made for everyone. epaRadar does one thing: shows which friends are out,
where the meetup is and who is coming. It started as my degree project.

## What was hard

Most people who use it are 15 to 17, and the app shows where they are. Rules in the app can be
taken apart, so the rules live in the database instead.

- Location is off until you turn it on, and then only accepted friends see it. A row-level security
  policy in Postgres checks the friendship on every read, so a changed app or the public anon key
  gets nothing more. Someone who is not a friend sees nothing until they find you by your exact username, and then only a name and a picture.
- Everything that shows where someone is or was runs out on the server: a position after 8 hours
  and at the latest 05:00, a status and other spots at 05:00, a warning after 2 hours, a meetup a day
  after it starts. A `pg_cron` job clears them every 10 minutes.
- pgTAP tests cover every table and function, each as four callers: logged out, a stranger, a
  friend and the owner. Jest tests cover the app's logic, and Maestro flows click
  through the main tasks on an Android emulator. The tests run before every merge, the flows on
  master after each merge that changes the app.
- Other people's posts, photos and messages can be reported, and anyone can be blocked.

## How it was built

I designed it, decided every rule and checked every change. Claude Code wrote much of the code under
rules I set ([CLAUDE.md](CLAUDE.md), [.claude/rules](.claude/rules)): no change to the live database without
my OK, a test for four kinds of user on every table, and checks that must pass before every merge.

## How it fits together

<p align="center"><img src="docs/assets/architecture.svg" alt="The app, on the phone and the web, talks to Supabase. Postgres checks every read and pg_cron clears old places. Edge Functions send push notifications and report emails and delete accounts. Supabase Auth sends sign-up codes through Resend. The website is static and links to the app." width="100%"></p>

## Stack

Beyond the badges: the app also runs on the web through Expo, Supabase brings Postgres with row-level security,
Realtime and Edge Functions, the website is Astro on Vercel, and the tests are pgTAP, Jest and Maestro.

## Run it

With made-up users on a local database. You need [mise](https://mise.jdx.dev), Docker and an
Android phone or emulator.

```sh
mise run setup
mise run ep
```

`setup` installs everything once and fills a local database with demo data. `ep` opens a menu:
start everything, the phone or emulator, status, a QR code to the web app, tests and stop.
Start everything opens one screen with a pane each for the database, the Edge Functions, Metro and
the website, and puts the dev app on the phone. Quitting it stops everything it started.
`mise run ep help` lists the commands, `mise tasks` the rest. Sign in as
`test@test.se` with the password `testtest`. The demo data has ten made-up people around Södermalm
in Stockholm, with cars, posts, meetups and chats. The checks to run before a pull request and
everything else are in [docs/development.md](docs/development.md).

## Licence

All rights reserved. You may read the code, but not copy or reuse it.
