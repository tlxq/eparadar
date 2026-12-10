# Crash reports go to Crashlytics, not Sentry

**Chosen:** Firebase Crashlytics (`@react-native-firebase/crashlytics`). Native crashes are sent on
their own; a render error the app catches (`ErrorFallback`) is sent with `reportError` in
`apps/mobile/src/lib/crash-reports.ts`. No user id is set: a report holds the stack trace, device,
OS, app version and a random installation id.

**Why:** the reference app uses Sentry, but Sentry's free plan is too small to count on and the paid plan
costs money. Crashlytics is free on the Firebase Spark plan, the Firebase project already exists for
push, and its crashes also show in Play Console.

**What would change it:** a need for JavaScript source maps on every error, performance tracing or
session replays, or a budget for Sentry.
