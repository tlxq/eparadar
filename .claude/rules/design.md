---
paths:
  - 'apps/mobile/src/**/*.tsx'
  - 'apps/web/src/**'
  - 'packages/theme/**'
---

# Design rules

The app and the website share one look, defined in `packages/theme`.

## Tokens

- Colors come from `useTheme()` in the app and from the CSS variables in
  `apps/web/src/layouts/BaseLayout.astro` on the web. No hex values in screens or
  components. A new color is added to `packages/theme/src/colors.ts` for both
  `light` and `dark`.
- Spacing uses `Spacing` and corners use `Radius` from `packages/theme`.
- Text goes through `ThemedText` with a `type`. Do not set font sizes by hand.
- `Typography` from `packages/theme/src/typography.ts` is used directly only for the sizes
  `ThemedText` has no type for: text inputs (`input`), buttons (`button`, `buttonSmall`), the tab
  bar (`tabLabel`), badges, emoji, `display` and `lead`. A new size is added there, never in a
  component. The one exception is the initials in `Avatar`, which scale with the avatar's size.
- Colours that exist in one mode only: `MapColors` (the map is always dark), `CarPaint` (real
  paint colours) and `AvatarPalette`. Everything else has a `light` and a `dark` value.
- The app follows the phone's light or dark setting. Screens are designed and checked in dark
  first, and must work in both.

## Components

Use what exists in `apps/mobile/src/components` before building something new: `Button`,
`ListRow`, `ActionSheet`, `DropdownButton` (instead of a row of several buttons), `TextField`,
`Skeleton`/`EmptyState`/`ErrorState`, `showToast` and the rest of that folder.

Icons are Ionicons.

## App-wide patterns

- Tabs: Flöde · Chatt · Karta · Kompisar · Profil. Karta stays in the middle.
- Loading: every screen that loads data shows placeholder bars (`Skeleton`, `SkeletonList`),
  never a blank screen or a lone spinner.
- Load errors: when a query fails and there is nothing to show, render
  `<ErrorState message="… gick inte att ladda. Kolla nätet och testa igen." onRetry={refetch} />`
  in place of the content. `useQueryErrorToast` is only for failed refetches when data is
  already on screen (`isError && !!data`).
- Confirm: `await confirm({ title, message, confirmLabel, cancelLabel?, destructive?, icon? })`
  from `lib/confirm` opens the app's own bottom sheet and resolves `true`/`false`.
  `confirmDestructive(...)` is the same with `destructive: true`. Never use `Alert.alert`.
  Open it after a sheet or menu has closed (`ActionSheet` and `DropdownMenu` already delay
  `onPress` for that).
- Deleting: small stuff (status, photo, reaction) goes at once with `showUndoToast` from
  `store/toast`; your own content (post, spot, meet, EPA) through a `⋯` menu, then
  `confirmDestructive`, no big red buttons; an account only on `/delete-account`.

## Text

- All app text is Swedish, informal and short. Address the user as "du".
- Shared words (`Avbryt`, `Spara`, `Ta bort`) come from `Common` in
  `apps/mobile/src/constants/strings.ts`, app words from `Words` in the same file.
- Word list: friends are "kompisar", posts are "poster" ("Posta"), the nearby feature is
  "Radarn", anything on the map is a "spot" (kinds "Häng", "Träff", "Varning"), putting it there
  is "Placera", the vehicle is "EPA" in labels and "kärra"/"traktor" in playful copy.
- Toasts are playful and always end with "." or "!".
- Text about location says who can see the position and how to turn it off.

## Accessibility and motion

- Pressables have an `accessibilityRole`, and an `accessibilityLabel` when the
  visible text does not describe the action.
- Animations respect `useReducedMotion`. Haptics go through `lib/haptics`.

## Where UI code goes

- Screens: `apps/mobile/src/app` (Expo Router). Keep them thin.
- Feature parts and hooks: `apps/mobile/src/features/<feature>`.
- Shared UI: `apps/mobile/src/components`.
