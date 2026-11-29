import type { ReactNode } from "react";
import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { cn } from "../utils/cn";
import { getFontFamily, typography } from "../utils/typography";

const textColorClasses = {
    background: "text-background",
    foreground: "text-foreground",
    surface: "text-surface",
    card: "text-card",
    border: "text-border",
    muted: "text-muted",
    mutedForeground: "text-muted-foreground",
    primary: "text-primary",
    primaryForeground: "text-primary-foreground",
    danger: "text-danger",
    dangerForeground: "text-danger-foreground",
    success: "text-success",
    warning: "text-warning",
    warningText: "text-warning-text",
    ticketBay: "text-ticket-bay",
    ticketPrivate: "text-ticket-private",
    ticketGroup: "text-ticket-group",
    ticketProgram: "text-ticket-program",
    ticketDefault: "text-ticket-default",
    btnMainStart: "text-bg-btn-main-start",
    btnMainEnd: "text-bg-btn-main-end",
    btnMainPressedStart: "text-bg-btn-main-pressed-start",
    btnMainPressedEnd: "text-bg-btn-main-pressed-end",
    mediaForeground: "text-media-foreground",
} as const;

export type AppTextColor = keyof typeof textColorClasses;

export type AppTextProps = TextProps & {
    variant?: keyof typeof typography;
    color?: AppTextColor;
    align?: "left" | "center" | "right";
    wrap?: boolean;
    /** Align numerals in timers, scores, and ticket counts. */
    tabular?: boolean;
    textStyle?: TextStyle;
};

// Hangul syllables, Jamo, compatibility Jamo, and the extended blocks.
const HANGUL_PATTERN = /[\u1100-\u11FF\u3130-\u318F\uA960-\uA97F\uAC00-\uD7A3\uD7B0-\uD7FF]/;

function containsHangul(children: ReactNode): boolean {
    if (typeof children === "string") {
        return HANGUL_PATTERN.test(children);
    }

    if (Array.isArray(children)) {
        return children.some(containsHangul);
    }

    return false;
}

export function AppText({
    variant = "body",
    color = "foreground",
    align = "left",
    wrap = true,
    tabular = false,
    className,
    style,
    textStyle,
    maxFontSizeMultiplier,
    lineBreakStrategyIOS,
    children,
    ...props
}: AppTextProps) {
    // The Inter files are loaded as one family per weight. A numeric fontWeight
    // alongside that family makes iOS/Android pick or synthesize another face,
    // so the weight lives in the resolved family unless the consumer sets both.
    const { fontWeight: variantFontWeight, ...variantStyle } = typography[variant];
    const overrides = StyleSheet.flatten([textStyle, style]);
    const fontFamily = overrides?.fontFamily ?? getFontFamily(overrides?.fontWeight ?? variantFontWeight);
    const fontWeight = overrides?.fontFamily ? overrides.fontWeight : undefined;

    return (
        <Text
            {...props}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            lineBreakStrategyIOS={lineBreakStrategyIOS ?? (containsHangul(children) ? "hangul-word" : undefined)}
            className={cn(textColorClasses[color], className)}
            style={[
                variantStyle,
                { textAlign: align, flexShrink: wrap ? 1 : 0 },
                tabular ? { fontVariant: ["tabular-nums"] } : null,
                textStyle,
                style,
                { fontFamily, fontWeight },
            ]}
        >
            {children}
        </Text>
    );
}
