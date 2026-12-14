import { AppText, Screen, useTheme } from "@/design-system";
import { getNativeButtonTextStyle } from "@/design-system/utils/native-button-styles";
import { typography } from "@/design-system/utils/typography";
import { Button, Host, Text } from "@expo/ui";
import { defaultMinSize, fillMaxWidth } from "@expo/ui/jetpack-compose/modifiers";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Flag from "lucide-react-native/icons/flag";
import Sparkle from "lucide-react-native/icons/sparkle";
import { useState } from "react";

import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Line, RadialGradient, Stop } from "react-native-svg";

const SWINGS_PER_SET = 10;
const HOLES_PER_ROUND = 5;
const SESSION_GOAL = 2;
const numberFormat = new Intl.NumberFormat("en");
const DIAL_SIZE = 250;
const DIAL_CENTER = DIAL_SIZE / 2;
const RING_RADIUS = 108;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const TICK_ANGLES = Array.from({ length: 50 }, (_, index) => (index * 360) / 50);
const DASHBOARD_BUTTON_MODIFIERS =
    process.env.EXPO_OS === "ios"
        ? [frame({ maxWidth: Infinity, minHeight: 48 })]
        : [fillMaxWidth(), defaultMinSize({ minHeight: 48 })];
const ARENA = {
    sky: "#070b24",
    secondary: "#d3eefa",
    muted: "#c1dee7",
    beam: "#4affcc",
    haze: "#176852",
    dial: "#0b1724",
    ticks: "#405c69",
    track: "#243246",
    fairway: "#468d74",
    gold: "#ffd876",
    score: "#fff5d8",
    sparkle: "#ff9db4",
};
const BACKGROUND_TINT = ["#04082233", "#04082218", "#03071c76"] as const;
const COUNTER_TEXT_STYLE = {
    fontSize: typography.balance.fontSize * 2.1,
    lineHeight: typography.balance.lineHeight * 1.75,
    textShadowColor: ARENA.beam,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
};

export function PracticeSession() {
    const { colors, fontScale } = useTheme();

    const isFocused = useIsFocused();
    const [{ setNumber, swings }] = useState({ setNumber: 1, swings: 0 });

    const hole = ((setNumber - 1) % HOLES_PER_ROUND) + 1;
    const remaining = SWINGS_PER_SET - swings;
    const setComplete = remaining === 0;
    const completedSets = setNumber - 1 + Number(setComplete);
    const totalSwings = (setNumber - 1) * SWINGS_PER_SET + swings;
    const goalSets = Math.min(completedSets, SESSION_GOAL);
    const progressWidth = `${(swings / SWINGS_PER_SET) * 100}%` as const;
    const statusLabel = setComplete ? "Set complete" : `${remaining} ${remaining === 1 ? "swing" : "swings"} to go`;
    const dashboardLabel = "Show dashboard";

    return (
        <Screen
            headerShown={false}
            topPadding={4}
            bottomPadding={12}
            bottomSafeArea={process.env.EXPO_OS === "ios"}
            background={
                <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ARENA.sky }]}>
                    <Image
                        source={require("@/assets/images/orbit-aurora.webp")}
                        style={{ position: "absolute", top: "-12%", left: "-8%", width: "116%", height: "112%" }}
                        contentFit="cover"
                        contentPosition="bottom center"
                        accessible={false}
                    />
                    <LinearGradient colors={BACKGROUND_TINT} locations={[0, 0.52, 1]} style={StyleSheet.absoluteFill} />
                </View>
            }
        >
            {isFocused && <StatusBar style="light" />}
            <View className="min-h-12 flex-row flex-wrap items-center justify-between gap-x-2">
                <View className="shrink flex-row flex-wrap items-center gap-1.5">
                    <View
                        className="rounded-full border px-2.5 py-1"
                        style={{ backgroundColor: "#02392e", borderColor: "#23524b" }}
                    >
                        <AppText variant="badge" textStyle={{ color: ARENA.score, fontWeight: "700" }}>
                            {`SET ${setNumber}`}
                        </AppText>
                    </View>
                    <View
                        className="rounded-full border px-2.5 py-1"
                        style={{ backgroundColor: "#0d1a2b", borderColor: "#334d5c" }}
                    >
                        <AppText variant="badge" textStyle={{ color: ARENA.secondary }}>
                            Sensor standby
                        </AppText>
                    </View>
                </View>
                <View className="relative w-[36%] min-w-28 max-w-36">
                    <View
                        pointerEvents="none"
                        className="absolute inset-x-1 inset-y-2 rounded-full border"
                        style={{ backgroundColor: "#102b30", borderColor: "#427265" }}
                    />
                    <Host
                        matchContents={{ vertical: true }}
                        ignoreSafeArea="all"
                        style={{ width: "100%" }}
                        accessibilityLabel={dashboardLabel}
                        accessibilityState={{ disabled: true }}
                    >
                        <Button disabled variant="text" modifiers={DASHBOARD_BUTTON_MODIFIERS}>
                            <Text
                                textStyle={{
                                    ...getNativeButtonTextStyle(colors, "text", fontScale),
                                    color: "#d5fff0",
                                    fontSize: typography.caption.fontSize * fontScale,
                                    lineHeight: typography.caption.lineHeight * fontScale,
                                }}
                            >
                                {dashboardLabel}
                            </Text>
                        </Button>
                    </Host>
                </View>
            </View>

            <View className="grow items-center justify-center pb-14">
                <AppText
                    variant="label"
                    align="center"
                    accessibilityRole="header"
                    textStyle={{ color: ARENA.secondary, fontWeight: "700" }}
                >
                    {`Emerald Nebula · Hole ${hole} / ${HOLES_PER_ROUND}`}
                </AppText>

                <View className="mt-3 w-[81%] max-w-80 gap-1">
                    <View className="flex-row flex-wrap items-center justify-between gap-x-2">
                        <AppText variant="caption" color="mediaForeground" textStyle={{ fontWeight: "700" }}>
                            One swing closer to the cup
                        </AppText>
                        <AppText variant="caption" tabular textStyle={{ color: ARENA.muted }}>
                            {statusLabel}
                        </AppText>
                    </View>
                    <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: ARENA.track }}>
                        <LinearGradient
                            colors={[ARENA.beam, ARENA.gold]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={{ width: progressWidth, height: "100%" }}
                        />
                    </View>
                </View>

                <View className="relative mt-5 w-full max-w-96 items-center pb-5">
                    <PracticeDial swings={swings} />
                    <Image
                        source={require("@/assets/images/buddy-0.webp")}
                        style={{ position: "absolute", bottom: 0, left: "3%", width: "29%", aspectRatio: 1 }}
                        contentFit="contain"
                        accessible={false}
                    />
                    <Image
                        source={require("@/assets/images/caddie.webp")}
                        style={{ position: "absolute", bottom: 0, right: "3%", width: "30%", aspectRatio: 1 }}
                        contentFit="contain"
                        accessible={false}
                    />
                    <View className="absolute bottom-20 left-[29%]" aria-hidden>
                        <Sparkle size={19} color={ARENA.sparkle} fill={ARENA.sparkle} />
                    </View>
                </View>

                <View
                    className="mt-2 rounded-full border px-3 py-0.5"
                    style={{ backgroundColor: "#142738", borderColor: "#386057" }}
                >
                    <AppText variant="label" align="center" textStyle={{ color: "#d7ffee", fontWeight: "700" }}>
                        {"Let's go!"}
                    </AppText>
                </View>

                <View className="relative mt-3 h-5 w-[81%] max-w-[340px]" aria-hidden>
                    <View
                        className="absolute inset-x-0 bottom-0 h-1 rounded-full"
                        style={{ backgroundColor: ARENA.fairway }}
                    >
                        <View
                            className="h-full rounded-full"
                            style={{ width: progressWidth, backgroundColor: ARENA.beam }}
                        />
                    </View>
                    <View className="absolute -right-1 bottom-1">
                        <Flag size={14} color={ARENA.gold} fill={ARENA.gold} />
                    </View>
                    <View
                        className="absolute bottom-0.5 -ml-1 size-2.5 rounded-full"
                        style={{
                            left: progressWidth,
                            backgroundColor: colors.mediaForeground,
                            boxShadow: "0 0 6px #c8ffeb",
                        }}
                    />
                </View>

                <AppText variant="subtext" align="center" className="mt-3.5" tabular textStyle={{ color: ARENA.muted }}>
                    {`Today ${goalSets} / ${SESSION_GOAL} sets`}
                </AppText>

                <View
                    className="mt-2.5 w-[91%] max-w-[380px] flex-row rounded-2xl border px-1 py-1.5"
                    style={{ backgroundColor: "#001f2877", borderColor: "#ffebbc55" }}
                >
                    <View
                        className="flex-1 items-center justify-between border-r px-2"
                        style={{ borderColor: "#ffffff55" }}
                    >
                        <AppText variant="subtext" align="center" textStyle={{ color: ARENA.score }}>
                            Swings today
                        </AppText>
                        <AppText variant="h3" tabular textStyle={{ color: ARENA.score, fontWeight: "700" }}>
                            {numberFormat.format(totalSwings)}
                        </AppText>
                    </View>
                    <View className="flex-1 items-center justify-between px-2">
                        <AppText variant="subtext" align="center" textStyle={{ color: ARENA.score }}>
                            All-time swings
                        </AppText>
                        <AppText variant="h3" tabular textStyle={{ color: ARENA.score, fontWeight: "700" }}>
                            {numberFormat.format(completedSets)}
                        </AppText>
                    </View>
                </View>
            </View>
        </Screen>
    );
}

function PracticeDial({ swings }: { swings: number }) {
    return (
        <View
            className="aspect-square max-w-full items-center justify-center"
            style={{ width: DIAL_SIZE }}
            accessibilityRole="progressbar"
            accessibilityLabel="Swings this set"
            accessibilityValue={{ min: 0, max: SWINGS_PER_SET, now: swings }}
            accessible
        >
            <Svg
                width="100%"
                height="100%"
                viewBox={"0 0 " + DIAL_SIZE + " " + DIAL_SIZE}
                style={StyleSheet.absoluteFill}
            >
                <Defs>
                    <RadialGradient id="practice-dial-glow">
                        <Stop offset="65%" stopColor={ARENA.haze} stopOpacity={0.75} />
                        <Stop offset="100%" stopColor={ARENA.haze} stopOpacity={0} />
                    </RadialGradient>
                    <RadialGradient id="practice-dial-face" cx="48%" cy="65%" rx="64%" ry="64%">
                        <Stop offset="0%" stopColor={ARENA.haze} />
                        <Stop offset="100%" stopColor={ARENA.dial} />
                    </RadialGradient>
                </Defs>
                <Circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={DIAL_CENTER} fill="url(#practice-dial-glow)" />
                {TICK_ANGLES.map((angle, index) => (
                    <Line
                        key={angle}
                        x1={DIAL_CENTER}
                        y1={3.5}
                        x2={DIAL_CENTER}
                        y2={11}
                        stroke={index / TICK_ANGLES.length < swings / SWINGS_PER_SET ? ARENA.beam : ARENA.ticks}
                        strokeWidth={7}
                        strokeLinecap="round"
                        rotation={angle}
                        originX={DIAL_CENTER}
                        originY={DIAL_CENTER}
                    />
                ))}
                <Circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r={RING_RADIUS}
                    fill={ARENA.dial}
                    stroke={ARENA.beam}
                    strokeWidth={2.5}
                />
                <Circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r={RING_RADIUS - 7}
                    fill="url(#practice-dial-face)"
                    stroke={ARENA.beam}
                    strokeWidth={2.5}
                />
                {swings > 0 && (
                    <Circle
                        cx={DIAL_CENTER}
                        cy={DIAL_CENTER}
                        r={RING_RADIUS}
                        fill="none"
                        stroke={ARENA.beam}
                        strokeWidth={5}
                        strokeDasharray={[RING_LENGTH, RING_LENGTH]}
                        strokeDashoffset={RING_LENGTH * (1 - swings / SWINGS_PER_SET)}
                        strokeLinecap="round"
                        rotation={-90}
                        originX={DIAL_CENTER}
                        originY={DIAL_CENTER}
                    />
                )}
            </Svg>
            <View className="w-[72%] items-center">
                <AppText
                    variant="h1"
                    accessible={false}
                    maxFontSizeMultiplier={1.35}
                    textStyle={{ color: ARENA.beam, lineHeight: typography.h3.lineHeight }}
                >
                    ♛
                </AppText>
                <AppText
                    variant="label"
                    align="center"
                    maxFontSizeMultiplier={1.35}
                    textStyle={{ color: ARENA.beam, fontWeight: "700" }}
                >
                    THIS SET
                </AppText>
                <AppText
                    variant="balance"
                    color="mediaForeground"
                    tabular
                    textStyle={COUNTER_TEXT_STYLE}
                    maxFontSizeMultiplier={1.35}
                >
                    {numberFormat.format(swings)}
                </AppText>
                <AppText
                    variant="subtitle"
                    align="center"
                    maxFontSizeMultiplier={1.35}
                    textStyle={{ color: ARENA.beam, fontWeight: "700" }}
                >
                    {`/ ${SWINGS_PER_SET} SWINGS`}
                </AppText>
            </View>
        </View>
    );
}
