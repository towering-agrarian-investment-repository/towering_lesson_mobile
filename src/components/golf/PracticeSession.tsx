import { ActionButton, AppText, Badge, Screen, cn, useTheme } from "@/design-system";
import { typography } from "@/design-system/utils/typography";
import Check from "lucide-react-native/icons/check";
import Flag from "lucide-react-native/icons/flag";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

const SWINGS_PER_SET = 10;
const HOLES_PER_ROUND = 5;
const SESSION_GOAL = 2;
const numberFormat = new Intl.NumberFormat("en");
const RING_RADIUS = 98;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const COUNTER_TEXT_STYLE = {
    fontSize: typography.balance.fontSize * 1.5,
    lineHeight: typography.balance.lineHeight * 1.5,
};

export function PracticeSession() {
    const { colors } = useTheme();
    const [{ setNumber, swings }] = useState({ started: false, setNumber: 1, swings: 0 });

    const hole = ((setNumber - 1) % HOLES_PER_ROUND) + 1;
    const remaining = SWINGS_PER_SET - swings;
    const setComplete = remaining === 0;
    const completedSets = setNumber - 1 + Number(setComplete);
    const totalSwings = (setNumber - 1) * SWINGS_PER_SET + swings;
    const goalSets = Math.min(completedSets, SESSION_GOAL);
    const goalProgress = goalSets / SESSION_GOAL;
    const progressColor = setComplete ? colors.success : colors.primary;
    const statusLabel = setComplete ? "Set complete" : `${remaining} ${remaining === 1 ? "swing" : "swings"} to go`;

    return (
			<Screen headerShown={false} contentClassName="gap-4" bottomSafeArea={process.env.EXPO_OS === "ios"}>
					<View className="flex-row flex-wrap items-center justify-between gap-2">
							<View className="flex-row flex-wrap items-center gap-2">
									<Badge
											label={`Set ${numberFormat.format(setNumber)}`}
											variant="primary"
											className="rounded-full"
											wrap
									/>
									<Badge label="Sensor standby" className="rounded-full" wrap />
							</View>
							<View className="min-w-28 max-w-full shrink">
									<ActionButton label="Dashboard" appearance="text" onPress={() => {}} />
							</View>
					</View>

					<View className="overflow-hidden rounded-3xl border border-border bg-surface px-4 pt-5 pb-4">
							<View className="items-center gap-1">
									<View className="flex-row items-center justify-center gap-2">
											<Flag size={17} color={colors.primary} />
											<AppText variant="h2" align="center" accessibilityRole="header">
													{`Hole ${hole} of ${HOLES_PER_ROUND}`}
											</AppText>
									</View>
									<AppText variant="subtext" color={setComplete ? "success" : "mutedForeground"} align="center">
											{statusLabel}
									</AppText>
							</View>

							<View className="relative my-3 items-center">
									<View className="w-full max-w-56">
											<View
													className="aspect-square w-full items-center justify-center"
													accessibilityRole="progressbar"
													accessibilityLabel="Swings this set"
													accessibilityValue={{ min: 0, max: SWINGS_PER_SET, now: swings }}
													accessible
											>
													<Svg width="100%" height="100%" viewBox="0 0 240 240" style={StyleSheet.absoluteFill}>
															<Defs>
																	<RadialGradient id="practice-dial" cx="50%" cy="50%" rx="50%" ry="50%">
																			<Stop offset="0%" stopColor={colors.card} />
																			<Stop offset="100%" stopColor={colors.primary} stopOpacity={0.13} />
																	</RadialGradient>
															</Defs>
															<Circle
																	cx={120}
																	cy={120}
																	r={112}
																	fill="none"
																	stroke={colors.border}
																	strokeWidth={6}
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
																	strokeOpacity={0.22}
																	strokeWidth={5}
															/>
															{swings > 0 && (
																	<Circle
																			cx={120}
																			cy={120}
																			r={RING_RADIUS}
																			fill="none"
																			stroke={progressColor}
																			strokeWidth={5}
																			strokeDasharray={[RING_LENGTH, RING_LENGTH]}
																			strokeDashoffset={RING_LENGTH * (remaining / SWINGS_PER_SET)}
																			strokeLinecap="round"
																			rotation={-90}
																			origin="120,120"
																	/>
															)}
													</Svg>
													<View className="w-[68%] items-center">
															<AppText variant="label" align="center" maxFontSizeMultiplier={1.35}>
																This set
															</AppText>
															<AppText
																	variant="balance"
																	tabular
																	textStyle={COUNTER_TEXT_STYLE}
																	maxFontSizeMultiplier={1.35}
															>
																	{numberFormat.format(swings)}
															</AppText>
															<AppText
																	variant="subtext"
																	color="mutedForeground"
																	align="center"
																	maxFontSizeMultiplier={1.35}
															>
																	{`of ${SWINGS_PER_SET} swings`}
															</AppText>
													</View>
											</View>
									</View>
							</View>

							<Badge label="Let's go!" className="self-center rounded-full" />
					</View>

					<View className="rounded-2xl border border-border bg-card p-4 flex-row items-center gap-3">
						<View
								className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
								accessible
								accessibilityRole="progressbar"
								accessibilityLabel="Session goal"
								accessibilityValue={{ min: 0, max: SESSION_GOAL, now: goalSets }}
						>
								<View
										className={cn("h-full rounded-full", goalProgress === 1 ? "bg-success" : "bg-primary")}
										style={{ width: `${goalProgress * 100}%` }}
								/>
								{goalSets === 0 && <View className="absolute h-2 w-2 rounded-full bg-primary" />}
						</View>
						{goalProgress === 1 ? (
								<Check size={16} color={colors.success} />
						) : (
								<Flag size={16} color={colors.mutedForeground} />
						)}
						<AppText variant="label" color="mutedForeground" tabular>
							{`Today ${goalSets} / ${SESSION_GOAL} sets`}
						</AppText>
					</View>

					<View className="flex-row rounded-2xl border border-border bg-card py-3">
							<View className="flex-1 items-center gap-0.5 border-r border-border px-2">
									<AppText variant="caption" color="mutedForeground" align="center">
											Swings today
									</AppText>
									<AppText variant="h2" tabular>
											{numberFormat.format(totalSwings)}
									</AppText>
							</View>
							<View className="flex-1 items-center gap-0.5 px-2">
									<AppText variant="caption" color="mutedForeground" align="center">
											All-time swings
									</AppText>
									<AppText variant="h2" tabular>
											{numberFormat.format(completedSets)}
									</AppText>
							</View>
					</View>
			</Screen>
    );
}
