# Design system

Authoritative reference for HappyGolf GO's visual language. The implementation lives in `src/design-system/`, `src/global.css`, and `src/app/_layout.tsx`. If this document and the code disagree, trust the code and update this file.

## Tokens

Tokens exist twice and must stay aligned:

- `src/design-system/utils/theme.ts` — JS palette for native props, navigation, Expo UI controls, and `expo-system-ui`.
- `src/global.css` — NativeWind/CSS variables for React Native layout, text, and surfaces.

The palette uses the original brand values. Helper roles (`primaryText`, `textTertiary`, `dangerForeground`, `successText`, `warningText`, media/scrim tokens) reuse the brand values so the visual identity stays unchanged.

| Role                          | Light                    | Dark                  | Use                                       |
| ----------------------------- | ------------------------ | --------------------- | ----------------------------------------- |
| `background`                  | `#FFFFFF`                | `#0A0E16`             | Page canvas                               |
| `surface`                     | `#F9FAFB`                | `#11161F`             | Inputs, recessed chips                    |
| `card`                        | `#FFFFFF`                | `#161B26`             | Cards, sheets                             |
| `border`                      | `#E5E7EB`                | `#262D3A`             | Hairlines and outlines                    |
| `muted`                       | `#F3F4F6`                | `#1C2330`             | Quiet fills, skeletons                    |
| `foreground`                  | `#111827`                | `#E5E7EB`             | Primary text                              |
| `mutedForeground`             | `#6B7280`                | `#8B95A7`             | Secondary text                            |
| `textTertiary`                | `#6B7280`                | `#8B95A7`             | Disabled labels, placeholders             |
| `primary`                     | `#00AEEF`                | `#33C6FF`             | Filled CTAs, accents                      |
| `primaryForeground`           | `#FFFFFF`                | `#FFFFFF`             | Text/icons on `primary`                   |
| `primaryText`                 | `#00AEEF`                | `#33C6FF`             | Accent text/icons on card/background      |
| `danger`                      | `#DC2626`                | `#F87171`             | Destructive                               |
| `dangerForeground`            | `#FFFFFF`                | `#FFFFFF`             | Text/icons on `danger`                    |
| `success`                     | `#16A34A`                | `#4ADE80`             | Success                                   |
| `successText`                 | `#16A34A`                | `#4ADE80`             | Success text on tint                      |
| `warning`                     | `#F59E0B`                | `#FBBF24`             | Warning                                   |
| `warningText`                 | `#92400E`                | `#FBBF24`             | Warning text on plain and tinted surfaces |
| `ticketBay`                   | `#26A9E0`                | `#4CC3F0`             | Bay ticket                                |
| `ticketPrivate`               | `#4071C0`                | `#5B8DEF`             | Private lesson ticket                     |
| `ticketGroup`                 | `#FAAD3D`                | `#FFC24B`             | Group lesson ticket                       |
| `ticketProgram`               | `#845EF7`                | `#9775FA`             | Lesson program ticket                     |
| `ticketDefault`               | `#7A8186`                | `#8B95A7`             | Other ticket                              |
| `btnMainStart` / `btnMainEnd` | `#40C057` / `#49BBC4`    | `#48D469` / `#54CBD4` | Login/welcome gradient                    |
| `scrim`                       | `rgba(0,0,0,0.45)`       | same                  | Modal/media overlays                      |
| `mediaBackground`             | `#000000`                | `#000000`             | Video containers                          |
| `mediaForeground`             | `#FFFFFF`                | `#FFFFFF`             | Text/icons over media/scrim               |
| `scrimControl`                | `rgba(255,255,255,0.20)` | same                  | Play/close controls over media            |
| `reservationReserved`         | `#3B4EC5`                | `#3B4EC5`             | Status                                    |
| `reservationCheckedIn`        | `#52D8AC`                | `#52D8AC`             | Status                                    |
| `reservationCompleted`        | `#00A071`                | `#00A071`             | Status                                    |
| `reservationCancelled`        | `#D73246`                | `#D73246`             | Status                                    |
| `reservationNoShow`           | `#FF4964`                | `#FF4964`             | Status                                    |

Rules:

- The palette keeps the original brand appearance; do not silently darken or shift the brand to chase contrast.
- Use palette `primaryText` for accent-colored native text and icons on card/background surfaces. `AppText` exposes the semantic `color="primary"` prop for accent text. Use `primary` for fills.
- Use `mediaForeground` on black video/image overlays; never use `primaryForeground` there.
- The green primary preference swaps `primary`, `primaryForeground`, and `primaryText` in both `theme.ts` and the runtime CSS override in `src/app/_layout.tsx`.

## Typography

`src/design-system/utils/typography.ts` defines integer native point sizes with a 12pt floor. Inter is the primary Latin face; Khmer, Korean, Chinese, and Japanese glyphs fall back to the platform font. Weights stay within 400/500/600/700. Text roles use at least 1.4x line-heights for multilingual ascenders and descenders; the numeric `balance` token stays tighter.

| Role       | Size / line | Weight | Use                     |
| ---------- | ----------- | ------ | ----------------------- |
| `balance`  | 40 / 48     | 700    | Large numeric balances  |
| `h1`       | 22 / 32     | 600    | Screen title            |
| `h2`       | 20 / 28     | 600    | Section title           |
| `h3`       | 17 / 25     | 600    | Card title              |
| `subtitle` | 15 / 22     | 600    | Supporting heading      |
| `body`     | 14 / 21     | 400    | Body copy               |
| `label`    | 13 / 20     | 500    | Labels                  |
| `subtext`  | 13 / 20     | 400    | Secondary copy          |
| `caption`  | 12 / 18     | 400    | Metadata                |
| `badge`    | 12 / 18     | 500    | Pills and badges        |

The tokens include their matching Inter `fontFamily` and `letterSpacing`: `balance` uses -1, `h1` uses -0.4, `h2` uses -0.2, and the remaining roles use 0. `fontFamilies` and `getFontFamily` are exported from `typography.ts`. The resolver maps weights below 500 to Regular, 500–599 to Medium, 600–699 to SemiBold, and 700+ to Bold; `normal` and `bold` resolve to Regular and Bold.

`AppText` is the text primitive for React Native surfaces. Use Expo UI `Text` for children inside an existing Expo UI `Host`.

- `variant` selects a role from the table (default `body`); prefer a role over ad hoc sizes.
- Use `subtitle` for supporting form headings, `label` for compact actions and control labels, `subtext` for secondary copy, `caption` for metadata, and `badge` for pills and counts. Use the complete variant rather than mixing one variant's font size with another's line height. Do not repeat a variant's size or line height in `textStyle`.
- `color` selects a semantic text color (default `foreground`), such as `mutedForeground`, `primary`, `danger`, or `mediaForeground`. Its keys are defined by `AppTextColor` in `AppText.tsx`; they are not the full `ThemeColors` palette.
- `align` defaults to `left` and also accepts `center` or `right`. `wrap` defaults to `true` and sets `flexShrink` to 1 (0 when false); use React Native `numberOfLines` and `ellipsizeMode` for line limits and truncation.
- `tabular` enables tabular numerals for timers, scores, and counts (default `false`).
- `textStyle`, then React Native `style`, override the variant and prop-derived styles. Put weight overrides here, such as `textStyle={{ fontWeight: "700" }}`; keep `className` for layout and semantic color, rather than font size, family, or weight.

Ordinary `AppText` keeps its variant's size and line height. Weight-only overrides remain appropriate for selected controls, emphasized values, and the bold ticket periods. Activity heatmap labels use measured dimensions to match the SVG axes and apply system font scaling once. Exported recap artwork uses its measured poster typography and the shared font-family resolver.

`AppText` resolves the Inter face from the variant or overridden weight and omits the rendered numeric `fontWeight` when choosing that face. A weight-only override selects the matching Inter family on both platforms. If an explicit `fontFamily` is supplied through `textStyle`/`style`, it preserves that family and the accompanying override weight instead; supply a compatible pair when needed.

```tsx
<AppText variant="subtext" color="mutedForeground" numberOfLines={2}>
    {t("common.loading")}
</AppText>
<AppText variant="h2" align="center" tabular textStyle={{ fontWeight: "700" }}>
    {count}
</AppText>
```

On iOS, string children containing Hangul (including strings in arrays) default to `hangul-word` line breaking. An explicit `lineBreakStrategyIOS` takes precedence. `AppText` forwards React Native text and accessibility props and respects system font scaling without a default `maxFontSizeMultiplier` cap; intentional per-element overrides remain supported. Do not multiply its sizes by theme `fontScale`.

## Spacing, radius, motion

- Spacing: 4px grid (4/8/12/16/20/24/32). Screens use the `Screen` component's 16pt horizontal gutter.
- Radius: `src/design-system/utils/radius.ts` provides native point values matching the explicit pixel corner tokens in `src/global.css`: `sm` 6 (`rounded-md`, badges and small icons), `md` 12 (`rounded-xl`, controls, inset notices, and thumbnails), `lg` 16 (`rounded-2xl`, cards and grouped surfaces), `xl` 24 (`rounded-3xl`, custom sheet corners), and `full` 9999 (`rounded-full`, circles and pills). Use NativeWind classes on RN surfaces and `radius` values for native styles. The explicit pixel tokens keep corners consistent with native controls independently of NativeWind's `rem` scale; they do not change spacing or typography. Native sheets retain their platform shape unless a custom radius is supplied. Dense charts, segmented progress bars, and scaled recap artwork retain their measured geometry.
- Nested corners: when an inner surface follows the outer outline, use `max(0, outer radius - inset)`; include any border in the inset. The shared tab track uses a 16-point outer corner, 4-point inset, and 12-point inner corner. Full-width rows inside a clipped group use square corners so the group supplies the outside rounding and interior highlights stay straight. Images with no inset share their clipping wrapper's radius. Independent buttons, badges, thumbnails, and recap artwork retain their own shapes.
- Motion: `src/design-system/utils/motion.ts` is the only source for durations and curves (`fast` 120, `normal` 160, `standard` 200, `slow` 280; `motionEase`, `motionEaseInOut`, `motionCssEase`, `motionCssEaseInOut`, `motionPressScale`). Animate transforms/opacity, never layout properties, inside virtualized lists.

## Components

Shared primitives live in `src/design-system/` and are exported from `index.ts`.

- `Screen` — safe areas, padding, scrolling, keyboard handling, footers.
- `AppText` — standalone React Native text; Expo UI `Text` stays inside existing native control hosts.
- `ActionButton` — standard filled/outlined/text native buttons. `tone="primary" | "danger"`, `loading`, `disabled`, `haptic`.
- `AnimatedPressable` — clipped theme-tinted RN press feedback on Android; a single `ReanimatedPressable` animating only `transform: scale` on iOS.
- `Badge` — `variant` (`default`/`primary`/`success`/`warning`/`danger`), `size` (`sm`/`md`).
- `AppToast`, `CompactEmptyState`, `DateSectionHeader`, `Divider`, `EmptyState`, `ErrorState`, `ListRetryFooter`, `ListRow`, `SegmentedControl`, `Skeleton`, `StateList`, `SwipeableTabBar`, `PendingBottomSheet`, charts.
- `EmptyState` and `ErrorState` reuse the borderless `CompactEmptyState` layout (small icon, title, optional message, text action) instead of a bordered card.
- Form controls: `FormTextInput`, `FormPasswordInput`, `FormFieldShell` in `src/components/ui/form/`.

Removed and not to recreate: `Input`, `Textarea`, `Card`, `Container`, `ActionSheet`, `ConfirmSheet`, `CircleLoader`, `NativeText`.

## Contrast and accessibility

- Do not hardcode colors or append hex alpha suffixes (`foreground + "bf"`). Use `mutedForeground`, `textTertiary`, `scrim`, `mediaForeground`, or `scrimControl`.
- Keep touch targets at least 48pt (`min-h-12`) with `hitSlop` where the visual is smaller.
- Provide `accessibilityLabel`, role, and disabled/busy state on interactive controls.
- Check light and dark modes plus the green primary preference when adding a token.

## Theme runtime and preferences

One `ThemeProvider` in `src/app/_layout.tsx` owns the appearance and primary-color
preferences. `useTheme()` exposes the resolved scheme, palette, native font scale,
and setters; `useThemeColors()` reads the palette. Profile appearance rows use
`src/components/golf/profile/ProfilePreferenceRow.tsx` for their wrapping label/value rows.
`ProfilePreferenceSheet.tsx` presents their selection sheets as siblings outside `Screen`,
blocking duplicate selection and dismissal while saving and retaining errors for retry.

| Preference    | AsyncStorage key               | Values                    | Default  |
| ------------- | ------------------------------ | ------------------------- | -------- |
| Appearance    | `app-theme-preference`         | `system`, `light`, `dark` | `system` |
| Primary color | `app-primary-color-preference` | `blue`, `green`           | `blue`   |

Startup preferences share one `AsyncStorage.multiGet` through
`src/lib/startup-preferences.ts`. Theme readiness participates in the splash gate
alongside language, welcome, and auth readiness. Invalid or unreadable preferences
fall back to System and Blue. The version check runs independently.

Changing appearance applies `Appearance.setColorScheme` synchronously (`auto` for
System), updates React state, resolves the palette, and persists the choice.
`useColorScheme()` supplies the device appearance for System. `resolvedScheme` is
always light or dark. Picker sheets block duplicate saves and report persistence
errors; a failed save can leave the current in-memory choice different from the
next cold launch.

Colors reach the UI through these paths:

- **RN surfaces and text:** semantic classes resolve the light `:root` and dark
  `prefers-color-scheme` values in `src/global.css` through `react-native-css`.
- **Green primary:** the root variable context overrides `--primary`,
  `--primary-foreground`, and `--primary-text` to match `getThemeColors`.
  Blue uses a stable empty override map; light/dark changes follow Appearance.
- **Expo UI controls and icons:** use palette props, `textStyle`, and native
  modifiers. NativeWind on an RN wrapper does not style native text.
- **Navigation and system surfaces:** `ThemedRoot` supplies navigation colors,
  `expo-system-ui` updates the system background, and the root status bar uses
  automatic styling. The image viewer manages its own light status bar.
- **Expo UI font scaling:** the provider tracks iOS font scale up to 1.5x for
  explicit native control sizes; Android Compose scales its own text. React Native
  `AppText` scales independently with no default cap and preserves explicit
  `maxFontSizeMultiplier` overrides.

When adding a shared color, update `ThemeColors`, both JS palettes, the CSS token
mapping, and both CSS scheme declarations. Retain `userInterfaceStyle: "automatic"`
and the existing root provider tree. Do not add another theme provider.

## Investigating theme latency

There is no in-app timing probe. Measure development and preview/release builds
on the same device: choice tap to row value, first background change, and complete
repaint. Repeat System → Light → Dark → System with the device set to both schemes.
Separate JS rendering from native Appearance, navigation, Host, and CSS updates
before attributing a delay to any one layer.

Check mounted subscriber work, duplicate appearance events, native-control colors,
and persistence after restart. Preserve draft and screen state across mode changes.
Use [device QA](docs/qa-checklist.md); compilation does not measure theme latency.
