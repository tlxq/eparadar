# A demo link gives each visitor their own ready test account

**Paused until the January class talk.** After the 12-17 talk the demo and the tester page
`/testa` were taken out together, and the `demo-account` function was deleted from the live project:
the class gets both in one go, the demo in the talk and `/testa` to join the closed test after it.
To bring them back, revert the PR "chore: pause the class demo and /testa until January" (it holds
every file, test and setting), set a new `DEMO_CODE` and `DEMO_UNTIL` on the function, deploy it, and
run `mise run demo:end` the same day.

**Chosen:** for a talk, one QR code opens app.eparadar.se with `?demo=<code>`. The page looks like
the normal "Logga in", but the e-mail and password of a new test account are already filled in and
can't be changed. Pressing Logga in signs in to that account. The next visitor gets a different one.
The Edge Function `demo-account` makes each account with a username, a car, polare, a fixed birth
year and onboarding done, so nobody meets the age question or the first-run steps.

**Why:** a room of people should get into the app in one tap, without typing anything or sharing
one login. A shared login would mean everyone sees and changes the same account, and each person's
posts and chats would show up for everyone. The big apps hand out demo accounts the same way, and a
2–5 person team would too.

**Why skipping the age check is safe here:** the accounts are made up and hold no real person's
data. They are gated by:

- the code and the time window (`DEMO_CODE`, `DEMO_UNTIL`), set on the function only for the talk;
- a cap of 60 accounts, and at most 60 tries per IP;
- addresses on `demo.eparadar.se`, which `tools/demo-cleanup` deletes the same day.

The login is kept only in the tab's session storage. Once the window has closed, the link says the
test is closed and points to a normal account.

**The app in the slides:** for the talk, app.eparadar.se may be shown in a frame by the slide deck on
`http://localhost:3030` only (`frame-ancestors` in `apps/mobile/vercel.json`). No website can frame
the app. The same PR that removes the demo puts `frame-ancestors 'none'` back.

**The presenter's own account:** `tools/demo-presenter` makes the speaker's account and four
made-up polare on the same `demo.eparadar.se` addresses before the talk, with a group chat, two
posts, a meetup and fresh pins. Every visitor then lands as polare with them and as a member of
that group chat, so the room fills each other's maps and the chat at once, and `tools/demo-cleanup` removes it all with the rest.
