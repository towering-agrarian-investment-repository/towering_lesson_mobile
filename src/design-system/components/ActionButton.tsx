import { Button, Host, RNHostView, Row, Spacer, Text } from "@expo/ui";
import { defaultMinSize, fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { contentShape, frame, shapes } from "@expo/ui/swift-ui/modifiers";
import { ActivityIndicator, View } from "react-native";
import { triggerImpactHaptic, triggerSelectionHaptic, triggerSuccessHaptic } from "../utils/haptics";
import { getNativeButtonStyle, getNativeButtonTextStyle } from "../utils/native-button-styles";
import { radius } from "../utils/radius";
import { useTheme } from "../utils/theme";

const isIOS = process.env.EXPO_OS === "ios";
const BUTTON_OUTER_MODIFIERS = isIOS
    ? [frame({ maxWidth: Infinity, minHeight: 48 })]
    : [fillMaxWidth(), defaultMinSize({ minHeight: 48 })];
const BUTTON_INNER_MODIFIERS = isIOS
    ? [frame({ maxWidth: Infinity, minHeight: 48 }), contentShape(shapes.rectangle())]
    : [fillMaxWidth()];
const DISABLED_LABEL_STYLE = { opacity: 0.7 };

type ActionButtonAppearance = "filled" | "outlined" | "text";
type ActionButtonTone = "primary" | "danger";

type ActionButtonProps = {
    label: string;
    onPress: () => void;
    appearance?: ActionButtonAppearance;
    tone?: ActionButtonTone;
    disabled?: boolean;
    disabledAppearance?: "dimmed" | "muted";
    shape?: "rounded" | "pill";
    keepBackgroundWhenDisabled?: boolean;
    loading?: boolean;
    haptic?: "selection" | "impact" | "success" | false;
    accessibilityLabel?: string;
    accessibilityHint?: string;
};

export function ActionButton({
    label,
    onPress,
    appearance = "filled",
    tone = "primary",
    disabled = false,
    disabledAppearance = "dimmed",
    shape = "rounded",
    keepBackgroundWhenDisabled = false,
    loading = false,
    haptic = false,
    accessibilityLabel,
    accessibilityHint,
}: ActionButtonProps) {
    const { colors, resolvedScheme, fontScale } = useTheme();
    const accent = tone === "danger" ? colors.danger : colors.primary;
    const isDisabled = disabled || loading;
    const isMutedDisabled = isDisabled && disabledAppearance === "muted";

    const handlePress = () => {
        if (isDisabled) return;
        if (haptic === "selection") {
            triggerSelectionHaptic();
        } else if (haptic === "impact") {
            triggerImpactHaptic();
        } else if (haptic === "success") {
            triggerSuccessHaptic();
        }
        onPress();
    };

    const textStyle = {
        ...getNativeButtonTextStyle(colors, appearance, fontScale, accent),
        ...(isMutedDisabled ? { color: colors.mutedForeground } : {}),
    };
    const surfaceStyle = {
        width: "100%" as const,
        backgroundColor: isMutedDisabled
            ? colors.muted
            : appearance === "filled"
              ? accent
              : appearance === "outlined"
                ? colors.surface
                : "transparent",
        borderRadius: shape === "pill" ? radius.full : radius.md,
        overflow: "hidden" as const,
        ...(appearance === "outlined" ? { borderWidth: 1, borderColor: colors.border } : {}),
        opacity: isDisabled && !isMutedDisabled && !keepBackgroundWhenDisabled ? 0.5 : 1,
    };

    return (
        <View style={surfaceStyle}>
            <Host
                matchContents={{ vertical: true }}
                ignoreSafeArea="all"
                colorScheme={resolvedScheme}
                seedColor={accent}
                style={{ width: "100%" }}
                accessibilityLabel={accessibilityLabel ?? label}
                accessibilityHint={accessibilityHint}
                accessibilityState={{ disabled: isDisabled, busy: loading }}
            >
                <Button
                    variant="text"
                    disabled={isDisabled}
                    modifiers={BUTTON_OUTER_MODIFIERS}
                    style={getNativeButtonStyle(colors, "text")}
                    onPress={handlePress}
                >
                    {loading ? (
                        <Row alignment="center" spacing={8} modifiers={BUTTON_INNER_MODIFIERS}>
                            <Spacer flexible />
                            <RNHostView matchContents>
                                <ActivityIndicator
                                    size="small"
                                    color={
                                        appearance === "filled"
                                            ? tone === "danger"
                                                ? colors.dangerForeground
                                                : colors.primaryForeground
                                            : accent
                                    }
                                />
                            </RNHostView>
                            <Text textStyle={textStyle}>{label}</Text>
                            <Spacer flexible />
                        </Row>
                    ) : (
                        <Text
                            textStyle={textStyle}
                            style={isDisabled && keepBackgroundWhenDisabled ? DISABLED_LABEL_STYLE : undefined}
                            modifiers={BUTTON_INNER_MODIFIERS}
                        >
                            {label}
                        </Text>
                    )}
                </Button>
            </Host>
        </View>
    );
}
