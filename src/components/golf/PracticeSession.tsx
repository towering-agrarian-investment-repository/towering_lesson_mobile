import practiceBuddy from "@/assets/images/buddy-0.webp";
import { ActionButton, AppText, Badge, Screen, cn, showAppToast, useTheme } from "@/design-system";
import { typography } from "@/design-system/utils/typography";
import { Image } from "expo-image";
import { useIsFocused } from "expo-router/react-navigation";
import Check from "lucide-react-native/icons/check";
import Flag from "lucide-react-native/icons/flag";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

const SWINGS_PER_SET = 10;
const HOLES_PER_SET = 5;
const DAILY_SET_GOAL = 2;
const PREVIEW_SWING_INTERVAL = 1000;
const RING_RADIUS = 98;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const COUNTER_TEXT_STYLE = {
	fontSize: typography.balance.fontSize * 1.5,
	lineHeight: typography.balance.lineHeight * 1.5,
};

type PracticePreview = { setNumber: number; swings: number };

export function PracticeSession() {
	const { colors } = useTheme();
	const isFocused = useIsFocused();
	const [preview, setPreview] = useState<PracticePreview | null>(null);
	const { setNumber, swings } = preview ?? { setNumber: 1, swings: 0 };

	const setComplete = swings === SWINGS_PER_SET;
	const remaining = SWINGS_PER_SET - swings;
	const completedSets = setNumber - 1 + Number(setComplete);
	const dailyGoalComplete = completedSets === DAILY_SET_GOAL;
	const swingProgress = swings / SWINGS_PER_SET;
	const hole = Math.max(1, Math.ceil(swingProgress * HOLES_PER_SET));
	const progressColor = setComplete ? colors.success : colors.primary;

	useEffect(() => {
		if (!isFocused || !preview || setComplete) return;

		const timer = setTimeout(() => {
			setPreview((current) => (current === preview ? { ...preview, swings: preview.swings + 1 } : current));
		}, PREVIEW_SWING_INTERVAL);
		return () => clearTimeout(timer);
	}, [isFocused, preview, setComplete]);

	return (
		<Screen
			headerShown={false}
			topPadding={12}
			contentClassName="gap-2.5"
			bottomSafeArea={process.env.EXPO_OS === "ios"}
		>
			<View className="flex-row flex-wrap items-center justify-between gap-2">
				<AppText variant="h2" accessibilityRole="header">
					Swing Quest
				</AppText>
				<Badge
					label={setComplete ? "Set Complete" : preview ? "Practicing · Preview" : "Sensor Standby"}
					variant={setComplete ? "success" : preview ? "primary" : "default"}
					className="self-center rounded-full"
					wrap
				/>
			</View>

			<View className="gap-1.5 rounded-xl border border-border bg-card p-2.5">
				<View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
					<AppText variant="subtitle" tabular>
						{`Set ${setNumber}`}
					</AppText>
					<AppText variant="label" color={setComplete ? "success" : "mutedForeground"} tabular>
						{`${remaining} ${remaining === 1 ? "swing" : "swings"} remaining`}
					</AppText>
				</View>

				<View
					className="aspect-square w-43 max-w-full items-center justify-center self-center"
					accessible
					accessibilityRole="progressbar"
					accessibilityLabel="Swings this set"
					accessibilityValue={{ min: 0, max: SWINGS_PER_SET, now: swings }}
				>
					<Svg width="100%" height="100%" viewBox="0 0 240 240" style={StyleSheet.absoluteFill}>
						<Defs>
							<RadialGradient id="practice-dial" cx="50%" cy="50%" rx="50%" ry="50%">
								<Stop offset="0%" stopColor={colors.card} />
								<Stop offset="100%" stopColor={progressColor} stopOpacity={0.13} />
							</RadialGradient>
						</Defs>
						<Circle
							cx={120}
							cy={120}
							r={112}
							fill="none"
							stroke={colors.border}
							strokeWidth={5}
							strokeDasharray="2 9.5"
							strokeLinecap="round"
						/>
						<Circle cx={120} cy={120} r={90} fill="url(#practice-dial)" />
						<Circle
							cx={120}
							cy={120}
							r={RING_RADIUS}
							fill="none"
							stroke={progressColor}
							strokeOpacity={0.2}
							strokeWidth={6}
						/>
						{swings > 0 && (
							<Circle
								cx={120}
								cy={120}
								r={RING_RADIUS}
								fill="none"
								stroke={progressColor}
								strokeWidth={6}
								strokeDasharray={setComplete ? undefined : [RING_LENGTH, RING_LENGTH]}
								strokeDashoffset={RING_LENGTH * (1 - swingProgress)}
								strokeLinecap="round"
								rotation={-90}
								origin="120,120"
							/>
						)}
					</Svg>
					<View className="w-[68%] items-center">
						<AppText
							variant="balance"
							align="center"
							tabular
							textStyle={COUNTER_TEXT_STYLE}
							maxFontSizeMultiplier={1.35}
						>
							{swings}
						</AppText>
						<AppText
							variant="subtext"
							color="mutedForeground"
							align="center"
							tabular
							maxFontSizeMultiplier={1.35}
						>
							{`of ${SWINGS_PER_SET} swings`}
						</AppText>
					</View>
				</View>

				<View className="flex-row items-center gap-2 rounded-lg bg-success/10 px-2 py-1">
					<Image
						source={practiceBuddy}
						style={{ width: 52, height: 52 }}
						contentFit="contain"
						accessible={false}
					/>
					<View className="min-w-0 flex-1 gap-1 py-1">
						<AppText variant="label" tabular>
							{`Course hole ${hole} of ${HOLES_PER_SET}`}
						</AppText>
						<View className="flex-row items-center gap-2" importantForAccessibility="no-hide-descendants">
							<View className="h-3 flex-1 justify-center">
								<View className="h-1 rounded-full bg-success/30">
									<View
										className="h-full rounded-full bg-success"
										style={{ width: `${swingProgress * 100}%` }}
									/>
								</View>
								<View
									className="absolute -ml-1.5 h-3 w-3 rounded-full border-2 border-success bg-card"
									style={{ left: `${swingProgress * 100}%` }}
								/>
							</View>
							{setComplete ? (
								<Check size={18} color={colors.success} />
							) : (
								<Flag size={18} color={colors.success} />
							)}
						</View>
					</View>
				</View>
			</View>

			<View className="gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
				<View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
					<AppText variant="label" color="mutedForeground">
						Daily set goal
					</AppText>
					<AppText variant="subtitle" color={dailyGoalComplete ? "success" : "foreground"} tabular>
						{`${completedSets} / ${DAILY_SET_GOAL} sets`}
					</AppText>
				</View>
				<View
					className="flex-row gap-1"
					accessible
					accessibilityRole="progressbar"
					accessibilityLabel="Daily set goal"
					accessibilityValue={{ min: 0, max: DAILY_SET_GOAL, now: completedSets }}
				>
					{Array.from({ length: DAILY_SET_GOAL }, (_, index) => (
						<View
							key={index}
							className={cn(
								"h-1.5 flex-1 rounded-full",
								index < completedSets ? (dailyGoalComplete ? "bg-success" : "bg-primary") : "bg-border",
							)}
						/>
					))}
				</View>
			</View>

			{preview ? (
				<View className="gap-1">
					{setComplete && !dailyGoalComplete && (
						<ActionButton
							label="Next Set"
							onPress={() => setPreview({ setNumber: setNumber + 1, swings: 0 })}
						/>
					)}
					<ActionButton
						label={dailyGoalComplete ? "Finish Preview" : "End Preview"}
						appearance={dailyGoalComplete ? "filled" : "text"}
						onPress={() => setPreview(null)}
					/>
				</View>
			) : (
				<View className="gap-1">
					<ActionButton
						label="Connect Sensor"
						onPress={() =>
							showAppToast({
								message: "Sensor pairing is coming soon. Try Preview Practice in the meantime.",
							})
						}
					/>
					<ActionButton
						label="Preview Practice"
						appearance="text"
						onPress={() => setPreview({ setNumber: 1, swings: 0 })}
					/>
				</View>
			)}
		</Screen>
	);
}
