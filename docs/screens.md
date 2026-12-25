# Screens

Every route in `apps/mobile/src/app` with the states a picture can show. A picture is a `takeScreenshot` in a flow in `.maestro/flows`; `mise run pictures` compares them by name. The flows have not all been run on the emulator yet, so a new name can be missing from the first `mise run pictures` output.

The web pages in `apps/web/src/pages` are covered by the web pictures of #72 (the pictures-web task).

| Route                    | Pictures (state)                                                                              | Flow                                                     | No picture yet                            |
| ------------------------ | --------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------- |
| `admin`                  | none                                                                                          | none                                                     | all (no admin in the demo data)           |
| `age-refused`            | aldersgrans: under 15 at sign-up                                                              | age-refused.yaml                                         | signed-in refusal                         |
| `age`                    | none                                                                                          | none                                                     | all (a user with a birth date is sent on) |
| `change-email`           | byt-epost                                                                                     | settings.yaml                                            | code step                                 |
| `change-password`        | byt-losenord                                                                                  | settings.yaml                                            | wrong password                            |
| `community`              | communityregler                                                                               | legal.yaml                                               | none                                      |
| `delete-account`         | radera-konto                                                                                  | settings.yaml                                            | error                                     |
| `notifications`          | aviseringar                                                                                   | notifications.yaml                                       | none                                      |
| `onboarding`             | onboarding-plats, onboarding-kompisar; karta-inga-polare (Karta after)                        | sign-up.yaml                                             | none                                      |
| `privacy`                | integritetspolicy                                                                             | legal.yaml                                               | none                                      |
| `settings`               | installningar, installningar-nederst                                                          | settings.yaml                                            | admin rows                                |
| `terms`                  | anvandarvillkor                                                                               | legal.yaml                                               | none                                      |
| `(auth)/check-email`     | kolla-mejlen: code field                                                                      | sign-up.yaml                                             | wrong code, resend wait                   |
| `(auth)/forgot-password` | glomt-losenord, glomt-losenord-kod: code and new password                                     | forgot-password.yaml                                     | wrong code, error                         |
| `(auth)/login`           | inloggning: error                                                                             | login.yaml                                               | filled, loading                           |
| `(auth)/sign-up`         | registrering: birth date wheels                                                               | sign-up.yaml                                             | later steps, error                        |
| `(auth)/start`           | start                                                                                         | login.yaml                                               | none                                      |
| `(tabs)/chat`            | chattlista: filled; chattlista-ingen-traff: search with no match                              | chat-list.yaml                                           | loading, error                            |
| `(tabs)/friends`         | kompisar; kompis-meny; folk-du-kanske-kanner                                                  | block-and-report.yaml, suggested-polare.yaml             | empty, loading                            |
| `(tabs)/feed`            | flode; flode-nere: compact bar                                                                | write-post.yaml                                          | empty, loading, error                     |
| `(tabs)/karta`           | karta, karta-me-meny, karta-spoklage; karta-kompisar-dolda: hidden; karta-polare-rad: row tap | ghost-mode.yaml, friends-hidden.yaml, friend-status.yaml | no location, loading                      |
| `(tabs)/profile`         | profil                                                                                        | profile.yaml                                             | empty (no EPA)                            |
| `cars/new`               | ny-epa                                                                                        | car.yaml                                                 | error                                     |
| `cars/[id]/index`        | epa                                                                                           | car.yaml                                                 | not found                                 |
| `cars/[id]/edit`         | redigera-epa                                                                                  | car.yaml                                                 | error                                     |
| `chat/[id]`              | chatt, chatt-svar; gruppchatt                                                                 | chat.yaml, group-chat.yaml                               | empty, blocked                            |
| `chat/new`               | ny-gruppchatt                                                                                 | group-chat.yaml                                          | none                                      |
| `friends/add`            | lagg-till-kompis                                                                              | add-friend.yaml                                          | not found, too many searches              |
| `friends/scan`           | none                                                                                          | none                                                     | all (camera permission)                   |
| `u/[username]`           | polarlank-ingen                                                                               | polare-link.yaml                                         | not found                                 |
| `group/[id]`             | gruppinfo                                                                                     | group-info.yaml                                          | none                                      |
| `group/add-members`      | lagg-till-medlemmar                                                                           | group-info.yaml                                          | everyone already in                       |
| `meetups/create`         | skapa-traff, ny-traff                                                                         | meetup-edit.yaml, create-meetup.yaml                     | error                                     |
| `meetups/edit`           | redigera-traff                                                                                | meetup-edit.yaml                                         | none                                      |
| `meetups/[id]`           | traff                                                                                         | meet-detail.yaml                                         | not found                                 |
| `person/[id]`            | person, kompis-profil; person-saknas: not found                                               | person-open.yaml, person-page.yaml                       | blocked                                   |
| `post/new`               | ny-post                                                                                       | post.yaml                                                | none                                      |
| `post/[id]`              | post; post-saknas: not found                                                                  | post.yaml                                                | blocked                                   |

A name without a state label shows the filled state.

Visa vägen (the person sheet, the pin sheet and `meetups/[id]`) opens the phone's maps app and leaves ours, so a flow only
checks that the button is visible (`meet-detail.yaml`) and never taps it.
