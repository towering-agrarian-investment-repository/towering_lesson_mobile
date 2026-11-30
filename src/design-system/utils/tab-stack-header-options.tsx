import { AppText } from "../components/AppText";
import { getStackHeaderOptions, type ThemeColors } from "./theme";

export function getTabStackHeaderOptions(colors: ThemeColors, resolvedScheme: "light" | "dark", title: string) {
    const base = getStackHeaderOptions(colors);

    if (process.env.EXPO_OS !== "ios") {
        return base;
    }

    return {
        ...base,
        headerLargeTitleEnabled: false,
        // iOS always centers its standard title. A plain left item keeps the
        // title and right-side actions on the same native header row.
        headerTitle: "",
        unstable_headerLeftItems: () => [
            {
                type: "custom" as const,
                hidesSharedBackground: true,
                element: (
                    <AppText
                        variant="h1"
                        accessibilityRole="header"
                        numberOfLines={1}
                        textStyle={{ color: colors.foreground, fontWeight: "700" }}
                    >
                        {title}
                    </AppText>
                ),
            },
        ],
        headerTransparent: false,
        headerBlurEffect: "none" as const,
        headerUserInterfaceStyle: resolvedScheme,
        headerStyle: { backgroundColor: colors.background },
    } as const;
}
