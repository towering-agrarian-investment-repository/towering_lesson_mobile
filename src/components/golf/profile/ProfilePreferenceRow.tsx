import { AnimatedPressable } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useTheme } from "@/design-system/utils/theme";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import type { ReactNode } from "react";

export function ProfilePreferenceRow({
    title,
    value,
    leading,
    accessibilityLabel,
    disabled = false,
    onPress,
}: {
    title: string;
    value: string;
    leading: ReactNode;
    accessibilityLabel: string;
    disabled?: boolean;
    onPress: () => void;
}) {
    const { colors } = useTheme();

    return (
        <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={`${accessibilityLabel}, ${value}`}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onPress}
            className="min-h-[48px] flex-row items-center gap-3 rounded-none px-4 py-3 disabled:opacity-60"
        >
            {leading}
            <AppText variant="body" className="min-w-0 flex-1" textStyle={{ fontWeight: "500" }}>
                {title}
            </AppText>
            <AppText variant="subtext" align="right" className="max-w-[45%]" textStyle={{ fontWeight: "600" }}>
                {value}
            </AppText>
            <ChevronRight size={16} color={colors.mutedForeground} />
        </AnimatedPressable>
    );
}
