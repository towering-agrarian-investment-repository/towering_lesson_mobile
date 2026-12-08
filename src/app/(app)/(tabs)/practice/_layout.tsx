import { getTabStackHeaderOptions, useTheme } from "@/design-system";
import { Stack } from "expo-router";

export default function TabStackLayout() {
    const { colors, resolvedScheme } = useTheme();
    return (
        <Stack
            screenOptions={{
                headerShadowVisible: false,
                ...getTabStackHeaderOptions(colors, resolvedScheme, "Practice"),
            }}
        >
            <Stack.Screen name="index" options={{ title: "Practice", headerShown: false }} />
        </Stack>
    );
}
