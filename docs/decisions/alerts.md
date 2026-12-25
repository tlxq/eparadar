# Crashes and reports reach the developer by email, with what is already built in

**Chosen:** no new service. Two mails, one mailbox.

- Crashes: Crashlytics' own email alerts, switched on in the Firebase console (steps below).
- User reports and problem reports: the mail `notify-report` already sends through Resend to the contact
  address, one mail per report, no code change.
- A weekly look at the Play Console crash and ANR numbers and at the admin screen, for what a mail missed.

**What is there today (checked in the code, 2026-12-25):**

- Crashlytics collects by default ([docs](https://firebase.google.com/docs/crashlytics/customize-crash-reports)); the
  app never turns it off. A native crash is sent when the app starts again. A render error caught by
  `ErrorFallback` is a non-fatal event and goes out with the next crash or the next app start, so it is not instant.
- Both Android apps (`com.tlxq.eparadar` and `com.tlxq.eparadar.dev`) are in the same Firebase project, so an alert
  can come from a dev build. A build without `google-services.json` sends nothing.
- A report or a problem report is a database row. A trigger calls `notify-report`, which mails it. The mail is
  capped (a reporter gets one mail an hour, 30 report mails and 50 problem mails a day); the rest wait in the
  table and a job every 15 minutes sends them, so a burst becomes one mail that says how many more there are.
- If Resend answers with an error, the function undoes the "mailed" mark and the 15-minute job tries again.

**The gaps, and the choice about them:**

- If `RESEND_API_KEY` is missing, the function answers 200 "skipped" and the row stays marked as mailed, so
  nothing retries. Same if the function itself is down: the database only fires the call and does not read the
  answer. The admin screen still shows every report, so nothing is lost, but no mail comes. The weekly look covers
  this until #720 makes the job try again.
- Mail needs the contact mailbox to notify the phone; that is a setting in the mail app, not in the repo.

**Which Crashlytics alerts** ([docs](https://firebase.google.com/docs/crashlytics/alerts)):

| Alert               | Default | Chosen                                                   |
| ------------------- | ------- | -------------------------------------------------------- |
| New fatal issue     | off     | on: a crash never seen before                            |
| New ANR issue       | off     | on: the app froze in a way never seen before             |
| Regressed issue     | on      | keep: a closed crash came back                           |
| Trending issue      | on      | keep                                                     |
| Increasing velocity | off     | on: one crash hits a share of users within 30 minutes    |
| New non-fatal issue | off     | on: a new render error; users are few, so it stays quiet |

**What small teams and big apps do:** a team of two to five sends alerts to email or one chat channel and looks
at the dashboard weekly. Big apps add an on-call rota and a pager. With one developer and few users, a mail
is the whole need.

**Not chosen:**

- Slack, Discord or a push to the admin: a new service or new code to keep running, for a mail that already arrives.
- Sentry: already rejected in [crashlytics.md](crashlytics.md).
- An MCP server for Crashlytics or Supabase: it helps when fixing a crash, not when finding out about one.
  Can be added later without changing this.
- A web admin (#276) or a ready-made tool: the admin screen and the Supabase table editor already show the rows.

**What would change it:** crashes arriving faster than one person reads mail, or a second person on call.

## Steps in the Firebase console (by hand)

1. Open the app's Firebase project. Alerts go to the signed-in account's own email.
2. Settings (gear) > **Alerts**. Open the **Crashlytics** card and the settings for the store app,
   `com.tlxq.eparadar`. Leave `com.tlxq.eparadar.dev` as it is.
3. **Basic Alerts**: email on for all five rows (fatal, non-fatal, ANR, trending, regressions).
4. **Velocity Alerts**: email on for both rows. The console starts at 25 users and 1 %, which a small app never
   reaches: set 5 users, or the lowest it takes, and raise it if it is noisy.
5. When the first alert comes, check that it did not land in spam, and that the contact mailbox notifies the phone.
