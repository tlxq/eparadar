# Screens

Every route in `apps/mobile/src/app` with the states a picture can show. A picture is a `takeScreenshot` in a flow in `.maestro/flows`; `mise run pictures` compares them by name. The flows have not all been run on the emulator yet, so a new name can be missing from the first `mise run pictures` output.

The web pages in `apps/web/src/pages` are covered by the web pictures of #72 (the pictures-web task).

| Route                    | Pictures (state)                                                             | Flow                                 | No picture yet                                            |
| ------------------------ | ---------------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------- |
| `add/[code]`             | lagg-till-ogiltig: invalid                                                   | friend-tools.yaml                    | filled, sent, own code, already friends                   |
| `admin`                  | none                                                                         | none                                 | all (no admin in the demo data)                           |
| `age-refused`            | aldersgrans: under 15 at sign-up                                             | age-refused.yaml                     | signed-in refusal                                         |
| `age`                    | none                                                                         | none                                 | all (a user with a birth date is sent on)                 |
| `community`              | communityregler                                                              | legal.yaml                           | none                                                      |
| `delete-account`         | radera-konto                                                                 | settings.yaml                        | error                                                     |
| `onboarding`             | onboarding-kompisar, onboarding-plats, onboarding-klart; kom-igang (welcome) | sign-up.yaml                         | none                                                      |
| `privacy`                | integritetspolicy                                                            | legal.yaml                           | none                                                      |
| `reset-password`         | nytt-losenord: form                                                          | reset-password.yaml                  | no link, loading                                          |
| `settings`               | installningar, installningar-nederst                                         | settings.yaml                        | admin rows                                                |
| `terms`                  | anvandarvillkor                                                              | legal.yaml                           | none                                                      |
| `(auth)/check-email`     | kolla-mejlen: code field                                                     | sign-up.yaml                         | wrong code, resend wait                                   |
| `(auth)/forgot-password` | glomt-losenord, glomt-losenord-skickat: sent                                 | forgot-password.yaml                 | error                                                     |
| `(auth)/login`           | inloggning: error                                                            | login.yaml                           | filled, loading                                           |
| `(auth)/sign-up`         | registrering: birth date wheels                                              | sign-up.yaml                         | later steps, error                                        |
| `(auth)/start`           | start                                                                        | login.yaml                           | none                                                      |
| `(tabs)/chat`            | chattlista: filled; chattlista-ingen-traff: search with no match             | chat-list.yaml                       | loading, error                                            |
| `(tabs)/friends`         | kompisar; kompis-meny                                                        | block-and-report.yaml                | empty, loading                                            |
| `(tabs)/index`           | flode                                                                        | write-post.yaml                      | empty, loading, error                                     |
| `(tabs)/karta`           | karta, karta-spoklage: ghost; min-plats-sheet: me sheet                      | ghost-mode.yaml, me-sheet.yaml       | no location, loading                                      |
| `(tabs)/profile`         | profil                                                                       | profile.yaml                         | empty (no EPA)                                            |
| `cars/new`               | ny-epa                                                                       | car.yaml                             | error                                                     |
| `cars/[id]/index`        | epa                                                                          | car.yaml                             | not found                                                 |
| `cars/[id]/edit`         | redigera-epa                                                                 | car.yaml                             | error                                                     |
| `chat/[id]`              | chatt; gruppchatt                                                            | chat.yaml, group-chat.yaml           | empty, blocked                                            |
| `chat/new`               | ny-gruppchatt                                                                | group-chat.yaml                      | none                                                      |
| `friends/add`            | lagg-till-kompis                                                             | add-friend.yaml                      | none                                                      |
| `friends/code`           | min-kod                                                                      | friend-tools.yaml                    | expired code                                              |
| `friends/enter-code`     | skriv-kod                                                                    | friend-tools.yaml                    | error                                                     |
| `friends/nearby`         | radar                                                                        | friend-tools.yaml                    | no permission, none found (needs a device run to confirm) |
| `friends/scan`           | none                                                                         | none                                 | all (camera permission)                                   |
| `group/[id]`             | gruppinfo                                                                    | group-info.yaml                      | none                                                      |
| `group/add-members`      | lagg-till-medlemmar                                                          | group-info.yaml                      | everyone already in                                       |
| `meetups/create`         | skapa-traff, ny-traff                                                        | meetup-edit.yaml, create-meetup.yaml | error                                                     |
| `meetups/edit`           | redigera-traff                                                               | meetup-edit.yaml                     | none                                                      |
| `meetups/[id]`           | traff                                                                        | meet-detail.yaml                     | not found                                                 |
| `person/[id]`            | person, kompis-profil; person-saknas: not found                              | person-open.yaml, person-page.yaml   | blocked                                                   |
| `post/new`               | ny-post                                                                      | post.yaml                            | none                                                      |
| `post/[id]`              | post; post-saknas: not found                                                 | post.yaml                            | blocked                                                   |

A name without a state label shows the filled state.
