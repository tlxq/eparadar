<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
  <img alt="epaRadar: Map app for the EPA community." src="docs/assets/banner-light.svg" width="100%">
</picture>

Friends on a live map. Only friends see where you are. A Swedish app for young drivers of EPA and
A-traktor cars: add friends, share where you are with them only, and plan meetups. It runs on the
phone and in the browser at [app.eparadar.se](https://app.eparadar.se).

[eparadar.se](https://eparadar.se) · in development, on its way to Google Play and the App Store

<!-- Screenshots: from the demo data (made-up people around Södermalm), made by `mise run pictures`. -->
<p align="center">
  <img src="docs/assets/screenshots/karta.png" alt="Kartan med polare, platser och ett häng" width="30%">
  <img src="docs/assets/screenshots/flode.png" alt="Flödet med kompisar ute just nu" width="30%">
  <img src="docs/assets/screenshots/chatt.png" alt="En chatt mellan två kompisar" width="30%">
</p>

## Why it exists

Young drivers of EPA and A-traktor cars meet up in parking lots and drive together. They plan it in
group chats and on maps made for everyone. epaRadar does one thing: shows which friends are out,
where the meetup is and who is coming. It is my degree project, built on my own.

## What was hard

Most people who use it are 15 to 17, and the app shows where they are. Rules in the app can be
taken apart, so the rules live in the database instead.

- Location is off until you turn it on, and then only accepted friends see it. A row-level security
  policy in Postgres checks the friendship on every read, so a changed app or the public anon key
  gets nothing more. Someone who is not a friend sees nothing until they find you by your exact username, and then only a name and a picture.
- Everything that shows where someone is or was runs out on the server: a position after 8 hours,
  a status after 1 hour, a warning after 2 hours, other spots after 24 hours, a meetup a day after it
  starts. A `pg_cron` job clears them every 10 minutes.
- pgTAP tests cover every table and function, each as four callers: logged out, a stranger, a
  friend and the owner. Jest tests cover the app's logic, and Maestro flows click
  through the main tasks on an Android emulator. The tests run before every merge, the flows on
  master after each merge that changes the app.
- Other people's posts, photos and messages can be reported, and anyone can be blocked.

## How it fits together

<p align="center"><img src="docs/assets/architecture.svg" alt="The app, on the phone and the web, talks to Supabase. Postgres checks every read and pg_cron clears old places. Edge Functions send push notifications and report emails and delete accounts. Supabase Auth sends sign-up codes through Resend. The website is static and links to the app." width="100%"></p>

## Stack

React Native with Expo (also on the web) · Supabase (Postgres, row-level security, Realtime, Edge Functions, pgTAP) ·
Astro on Vercel · TypeScript · Maestro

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
in Stockholm, with cars, posts, meetups and chats. The checks to run before a pull request are
listed under Workflow in [CLAUDE.md](CLAUDE.md). Everything else is in
[docs/development.md](docs/development.md).

## Licence

All rights reserved. You may read the code, but not copy or reuse it.
