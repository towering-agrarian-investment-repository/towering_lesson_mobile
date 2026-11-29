import type { TextStyle } from "react-native";

// Inter covers Latin. Khmer, Hangul, Han, and Kana glyphs fall back to the
// platform fonts through CoreText and Android's font fallback chain.
export const fontFamilies = {
    regular: "Inter-Regular",
    medium: "Inter-Medium",
    semibold: "Inter-SemiBold",
    bold: "Inter-Bold",
} as const;

export function getFontFamily(fontWeight: TextStyle["fontWeight"] = "400") {
    const weight = fontWeight === "bold" ? 700 : fontWeight === "normal" ? 400 : Number(fontWeight);

    if (weight >= 700) return fontFamilies.bold;
    if (weight >= 600) return fontFamilies.semibold;
    if (weight >= 500) return fontFamilies.medium;

    return fontFamilies.regular;
}

export const typography = {
    balance: {
        fontSize: 40,
        lineHeight: 48,
        fontWeight: "700",
        fontFamily: fontFamilies.bold,
        letterSpacing: -1,
    },
    h1: {
        fontSize: 22,
        lineHeight: 32,
        fontWeight: "600",
        fontFamily: fontFamilies.semibold,
        letterSpacing: -0.4,
    },
    h2: {
        fontSize: 20,
        lineHeight: 28,
        fontWeight: "600",
        fontFamily: fontFamilies.semibold,
        letterSpacing: -0.2,
    },
    h3: {
        fontSize: 17,
        lineHeight: 25,
        fontWeight: "600",
        fontFamily: fontFamilies.semibold,
        letterSpacing: 0,
    },
    subtitle: {
        fontSize: 15,
        lineHeight: 22,
        fontWeight: "600",
        fontFamily: fontFamilies.semibold,
        letterSpacing: 0,
    },
    body: {
        fontSize: 14,
        lineHeight: 21,
        fontWeight: "400",
        fontFamily: fontFamilies.regular,
        letterSpacing: 0,
    },
    label: {
        fontSize: 13,
        lineHeight: 20,
        fontWeight: "500",
        fontFamily: fontFamilies.medium,
        letterSpacing: 0,
    },
    subtext: {
        fontSize: 13,
        lineHeight: 20,
        fontWeight: "400",
        fontFamily: fontFamilies.regular,
        letterSpacing: 0,
    },
    caption: {
        fontSize: 12,
        lineHeight: 18,
        fontWeight: "400",
        fontFamily: fontFamilies.regular,
        letterSpacing: 0,
    },
    badge: {
        fontSize: 12,
        lineHeight: 18,
        fontWeight: "500",
        fontFamily: fontFamilies.medium,
        letterSpacing: 0,
    },
} as const;
