# epaRadar roadmap

What works today, what comes next. Details of finished work live in the git history.

## Goal

epaRadar 1.0 in the stores: Google Play first, then the App Store. What 1.0 holds is the "Keep"
marks on the [feature list](docs/features.md); "Later" lines move to Next below. The app stays
iOS-ready (Swedish permission texts, safe areas) until there is an Apple developer account.

## Works today

Every feature, user role and backend job: [docs/features.md](docs/features.md).

## Next

- [ ] Own SMTP sender for the auth emails (the Swedish templates are done)
- [ ] Invite friends to a meetup, meetup list on the map
- [ ] Comments and a live feed
- [ ] Expo SDK 58

## To re-check

Listed 2026-11-13, still open on 2026-12-06. Check each against master, then fix or drop it.

- [ ] First run and forms: welcome screen, autofocus, Enter moves to the next field, the Nästa
      button stays above the keyboard, a wrong friend code keeps what was typed, rows jumping in Ny
      chatt, cut-off text, colour swatches, the radar clipped, the info button overlapping
- [ ] Migration `post_reactions_six` on the hosted database (ask first; until then posts there have
      three reactions)
- [ ] Drop `profiles.bio` and the `move_profile_bio` trigger once no old build is in use
- [ ] Drop the birth-year sign-up path, the `user_ages` insert policy and the year trigger once no old
      build is in use (`docs/decisions/age-check.md`)
- [ ] A repeated profile report makes a second row
- [ ] Background location ("Tillåt alltid") is only offered right after the first foreground grant;
      there is no way to add it later from the app
- [ ] Content shows under the floating tab bar
- [ ] Weekday short names are written out twice (`features/meetups/time.ts`, `lib/relative-time.ts`),
      and the chat screen opens the report sheet for images its own way
- [ ] `npm run phone` hangs when it has to rebuild: start Metro before the build
- [ ] `mise run e2e`: the Maestro driver stops starting after hours of emulator uptime; restart the
      emulator on a driver timeout
- [ ] `mise run pictures`: the feed picture depends on the real time (the evening card), the map
      picture differs on every run, chat times follow the clock, and no flow shows a crowded map

## Store launch

- [ ] Framed store pictures (headline and phone frame)

- [ ] Google Play: data safety form, content rating, first release
- [ ] App Store: developer account, App Store Connect record, first release
- [ ] iOS test on a real iPhone
