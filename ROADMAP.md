# epaRadar roadmap

What works today, what comes next. Details of finished work live in the git history.

## Works today

- **Account**: sign-up with email confirmation, age 15+ checked on the server, account deletion in
  the app and on the web, data export
- **Friends**: friend codes, QR, nearby radar, suggestions, block and report everywhere
- **Map**: opt-in, friends-only live location with background tracking and ghost mode; spots,
  meetups, warnings and statuses that expire on the server
- **Feed**: friends' posts with photos, reactions and sharing to chat
- **Chat**: 1:1 and group chat with photos, reactions, read receipts, typing and unsend
- **Push notifications** without message text, admin view for reports
- **Website** eparadar.se with privacy policy, terms and community rules

## Next

- [ ] Custom email sender with Swedish templates
- [ ] Invite friends to a meetup, meetup list on the map
- [ ] Comments and a live feed
- [ ] Expo SDK 58

## To re-check

Open on 2026-11-13 and not looked at since. Check each against master, then fix or drop it.

- [ ] First run and forms: welcome screen, autofocus, Enter moves to the next field, the Nästa
      button stays above the keyboard, a wrong friend code keeps what was typed, rows jumping in Ny
      chatt, cut-off text, colour swatches, the radar clipped, the info button overlapping
- [ ] Migration `post_reactions_six` on the hosted database (ask first; until then posts there have
      three reactions)
- [ ] Drop `profiles.bio` and the `move_profile_bio` trigger once no old build is in use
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
