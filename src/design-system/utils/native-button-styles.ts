import type { ButtonProps, TextProps } from "@expo/ui";
import type { ThemeColors } from "./theme";
import { getFontFamily, typography } from "./typography";
import { radius } from "./radius";

type ButtonAppearance = "filled" | "outlined" | "text";

/** Use with the native Button's text variant so Material's seeded fill cannot cover our theme colors. */
export function getNativeButtonStyle(
    colors: ThemeColors,
    appearance: ButtonAppearance,
    disabled = false,
    accent = colors.primary,
): NonNullable<ButtonProps["style"]> {
    return {
        backgroundColor: appearance === "filled" ? accent : appearance === "outlined" ? colors.surface : "transparent",
        borderRadius: radius.md,
        ...(appearance === "outlined" ? { borderWidth: 1, borderColor: colors.border } : {}),
        opacity: disabled ? 0.5 : 1,
    };
}

export function getNativeButtonTextStyle(
    colors: ThemeColors,
    appearance: ButtonAppearance,
    fontScale: number,
    accent = colors.primary,
): NonNullable<TextProps["textStyle"]> {
    return {
        ...typography.label,
        fontFamily: getFontFamily("600"),
        lineHeight: typography.label.lineHeight * fontScale,
        fontSize: typography.label.fontSize * fontScale,
        fontWeight: "600",
        textAlign: "center",
        color:
            appearance === "filled"
                ? accent === colors.danger
                    ? colors.dangerForeground
                    : colors.primaryForeground
                : accent === colors.danger
                  ? colors.danger
                  : colors.foreground,
    };
}
