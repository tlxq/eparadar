# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Young drivers of EPA and A-traktor cars in Sweden, most of them 15 to 17. They use it on the phone, in the
evening, often outdoors and in a parked car, to see which friends are out and where to go.

## Product Purpose

Shows which friends are out, where the meetup is and who is coming. It works when a driver finds friends without
asking around in group chats. What it does today: `docs/features.md`. The goal and the order of work: `ROADMAP.md`.

## Positioning

A live map for friends only, made for one group. Sharing is off until you turn it on, only accepted friends see
you, and the database checks that on every read, so a changed app gets nothing more.

## Operating Context

- One Expo and React Native app for Android and iOS (`apps/mobile`), Android first, also in the browser at
  app.eparadar.se. The website (`apps/web`) is Astro.
- All text people read is Swedish. The word list is in `docs/ux.md` (Words, Swedish).

## Capabilities and Constraints

- The privacy rules in `CLAUDE.md` are hard requirements: no design choice trades them away.
- Everything that shows where someone is or was runs out on the server. The screen says when.
- Any screen with other people's content has both block and report.

## Brand Commitments

- The name is epaRadar, written like that. The mark is the three orange stripes: app icon, favicon, wordmark
  (`docs/decisions/brand-look.md`).
- The voice is informal and short, says "du", and sounds like a friend, never like a company.

## Evidence on Hand

- Screenshots from demo data with made-up people: `docs/assets/screenshots/`.
- There are no testimonials, user numbers or press quotes. Never make any up.

## Product Principles

1. Safe before fun: a minor must never be found by someone they did not pick.
2. One job: who is out, and where. A feature that does not help with that stays out.
3. Works for someone brand new, with no friends, posts or car yet.
4. Does what the big apps do, unless a note in `docs/decisions/` says why not.

## Accessibility & Inclusion

WCAG 2.2 AA, TalkBack and VoiceOver, and the phone's largest font. The rules: `docs/ux.md`.
