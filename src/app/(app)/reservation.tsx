import { ReservationTabScene } from "@/components/golf/reservation/ReservationTabScene";
import { AnimatedPressable, cn, Screen, SwipeableTabBar, type SwipeableTabRoute } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useDayClock } from "@/lib/hook/useMinuteClock";
import { useMemberReservations } from "@/lib/hook/useReservation";
import type { MemberReservationType } from "@/service/reservation.service";
import type { MemberReservationPeriod } from "@/types/member-reservation";
import { useIsFocused } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { TabView, type TabBarProps } from "react-native-tab-view";

const CATEGORIES: MemberReservationType[] = ["all", "bay", "private", "group", "program"];
const PERIODS: MemberReservationPeriod[] = ["all", "upcoming", "past"];

export default function ReservationScreen() {
    const { t, i18n } = useTranslation();
    const reducedMotion = useReducedMotion();
    const isFocused = useIsFocused();
    const referenceTime = useDayClock();
    const [activeIndex, setActiveIndex] = useState(1);
    const [category, setCategory] = useState<MemberReservationType>("all");
    const { data: groupReservations } = useMemberReservations("group", "all", isFocused);
    const { data: programReservations } = useMemberReservations("program", "all", isFocused);
    const hasGroupReservations = Boolean(groupReservations?.items.length);
    const hasProgramReservations = Boolean(programReservations?.items.length);
    const categories = useMemo(
        () =>
            CATEGORIES.filter(
                (type) => (type !== "group" || hasGroupReservations) && (type !== "program" || hasProgramReservations),
            ),
        [hasGroupReservations, hasProgramReservations],
    );
    const selectedCategory = categories.includes(category) ? category : "all";
    const { data } = useMemberReservations(selectedCategory, PERIODS[activeIndex], isFocused);
    const counts = data?.counts;
    const locale = i18n.resolvedLanguage ?? i18n.language;
    const routes = useMemo<SwipeableTabRoute[]>(
        () =>
            PERIODS.map((key) => {
                const count =
                    key === "all" ? (counts?.all ?? (counts && counts.upcoming + counts.past)) : counts?.[key];
                return {
                    key,
                    title: `${t(`reservations.period.${key}`)}${count !== undefined ? ` ${new Intl.NumberFormat(locale).format(count)}` : ""}`,
                };
            }),
        [counts, locale, t],
    );
    const showAllCategories = useCallback(() => setCategory("all"), []);
    const renderScene = useCallback(
        ({ route }: { route: SwipeableTabRoute }) => (
            <ReservationTabScene
                type={selectedCategory}
                period={route.key as MemberReservationPeriod}
                referenceTime={referenceTime}
                isActive={isFocused && route.key === PERIODS[activeIndex]}
                onShowAllCategories={showAllCategories}
            />
        ),
        [activeIndex, selectedCategory, isFocused, referenceTime, showAllCategories],
    );

    const renderTabBar = useCallback(
        (props: TabBarProps<SwipeableTabRoute>) => (
            <View className="gap-4">
                <SwipeableTabBar {...props} variant="underline" onTabPress={setActiveIndex} />
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentInsetAdjustmentBehavior="never"
                    contentContainerStyle={{ gap: 8 }}
                    style={{ flexGrow: 0 }}
                >
                    <View accessibilityRole="tablist" className="flex-row gap-2">
                        {categories.map((type) => {
                            const selected = selectedCategory === type;
                            const title = t(`reservations.tabs.${type}`);
                            return (
                                <AnimatedPressable
                                    key={type}
                                    accessibilityRole="tab"
                                    accessibilityLabel={t("reservations.showTabAccessibility", { label: title })}
                                    accessibilityState={{ selected }}
                                    haptic="selection"
                                    onPress={() => setCategory(type)}
                                    className={cn(
                                        "min-h-12 min-w-12 items-center justify-center rounded-xl px-4 py-2",
                                        selected ? "bg-primary" : "bg-surface",
                                    )}
                                >
                                    <AppText
                                        variant="subtext"
                                        color={selected ? "primaryForeground" : "mutedForeground"}
                                        textStyle={{ fontWeight: selected ? "700" : "600" }}
                                    >
                                        {title}
                                    </AppText>
                                </AnimatedPressable>
                            );
                        })}
                    </View>
                </ScrollView>
            </View>
        ),
        [categories, selectedCategory, t],
    );

    return (
        <Screen scroll={false} topPadding={0} bottomPadding={0}>
            <TabView
                animationEnabled={!reducedMotion}
                navigationState={{ index: activeIndex, routes }}
                onIndexChange={setActiveIndex}
                renderScene={renderScene}
                renderTabBar={renderTabBar}
                lazy
                style={{ flex: 1 }}
            />
        </Screen>
    );
}
