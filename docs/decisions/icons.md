# One icon set: Phosphor

**Chosen:** all icons come from Phosphor (MIT), regular weight, fill weight when a thing is active or
selected. Sizes are 16, 20 and 24 only. The cut-corner LGF triangle from the site's favicon is the
app's loader.

**Why:**

- Ionicons has two looks (filled and outline) and no more. Phosphor has six weights in one drawing
  style, so active, inactive and the two-tone map markers stay one family.
- It has what the app needs that Ionicons lacks: a ghost for Gömd and a tractor for EPA.
- The reference apps draw their own set from SVGs. A generated set of paths is the same idea at a
  small team's size.
- `packages/icons` holds only the names in `names.json`. `npm run build -w @eparadar/icons` reads
  them from `@phosphor-icons/core` (a dev dependency, never shipped) and writes `src/paths.ts` with
  the paths for regular, fill and duotone. An unknown name stops the script. The app draws them with
  `react-native-svg` in `Icon`, so only used icons are in the bundle. `phosphor-react-native` was
  rejected because it ships all ~1500 icons.
- The app and the website import the same package, so they use the same drawings.

**Licence:** the Phosphor MIT notice is `packages/icons/LICENSE-phosphor`.

**Move:** step 1 (#366) covers the tab bar and the loader. The Ionicons left in the app move over in
later steps; a new icon is added to `names.json`, never as Ionicons.

**Would change if:** a needed drawing is missing from Phosphor and cannot be drawn in its style.
