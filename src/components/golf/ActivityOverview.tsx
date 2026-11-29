import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { AppText } from "@/design-system/components/AppText";
import { ActivitySharePreview } from "@/components/golf/ActivitySharePreview";
import { mapActivityDays } from "@/components/golf/activity-display-data";
import ReservationRow from "@/components/golf/ReservationRow";
import {
    ActivityHeatmap,
    AnimatedPressable,
    cn,
    CompactEmptyState,
    ErrorState,
    Screen,
    SCREEN_HORIZONTAL_PADDING,
    SCREEN_MAX_WIDTH,
    Skeleton,
    triggerSelectionHaptic,
    useTheme,
} from "@/design-system";
import { useMemberActivity, useMemberActivitySummary } from "@/lib/hook/useMemberActivity";
import { useDayClock } from "@/lib/hook/useMinuteClock";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import { getMemberReservationDetailQueryOptions, useMemberReservationsForDay } from "@/lib/hook/useReservation";
import { useGetMemberProfile } from "@/lib/hook/useUser";
import { toDateKey } from "@/design-system/components/charts/activity-chart-data";
import {
    HEATMAP_CELL_GAP,
    HEATMAP_CELL_RADIUS,
    getActivityHeatmapLayout,
} from "@/design-system/components/charts/activity-heatmap-layout";
import type { MemberReservationSummaryResponse } from "@/types/member-reservation";
import { formatDateForAPI, formatDateMedium, formatDateShort } from "@/utils/time-helper";
import { APP_TIME_ZONE } from "@/utils/timezone";
import { useQueryClient } from "@tanstack/react-query";
import { useIsFocused, useRouter, useScrollToTop } from "expo-router";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Sparkles from "lucide-react-native/icons/sparkles";
import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    RefreshControl,
    ScrollView,
    View,
    useWindowDimensions,
    type LayoutChangeEvent,
    type ScrollViewInstance,
} from "react-native";

type ActivityFilter = number | "all";

const ACTIVITY_FILTER_HIT_SLOP = { top: 24, bottom: 24 };

export function ActivityOverview() {
    const { colors } = useTheme();
    const { t, i18n } = useTranslation();
    const isFocused = useIsFocused();
    const scrollRef = useRef<ScrollViewInstance>(null);
    useScrollToTop(scrollRef);
    const [showShareCard, setShowShareCard] = useState(false);
    const referenceTime = useDayClock();
    const todayKey = formatDateForAPI(new Date(referenceTime));
    const currentYear = Number(todayKey.slice(0, 4));
    const [selectedYear, setSelectedYear] = useState<ActivityFilter>(currentYear);
    const [focusTodayToken, setFocusTodayToken] = useState(0);
    const [daySelection, setDaySelection] = useState<{
        filter: ActivityFilter;
        dateKey: string;
    } | null>(null);
    const { data: memberProfile } = useGetMemberProfile();
    const summaryQuery = useMemberActivitySummary(isFocused);
    const {
        data: activity,
        isPending,
        fetchStatus,
        isPlaceholderData,
        refetch,
        isRefetching,
    } = useMemberActivity(selectedYear, isFocused);

    const years = new Set([currentYear]);
    if (typeof selectedYear === "number") years.add(selectedYear);
    summaryQuery.data?.availableYears.forEach((year) => {
        if (year <= currentYear) years.add(year);
    });
    const availableYears = Array.from(years).sort((a, b) => b - a);

    const activityValues = useMemo(() => mapActivityDays(activity?.daily ?? []), [activity?.daily]);
    const firstDate =
        getActivityDate(activity?.daily[0]?.date) ?? getActivityDate(activity?.weekly[0]?.weekStart) ?? new Date();
    const lastDate =
        getActivityDate(activity?.daily.at(-1)?.date) ?? getActivityDate(activity?.weekly.at(-1)?.weekEnd) ?? firstDate;
    const activityYear = activity?.year ?? firstDate.getFullYear();
    const isAllActivity = selectedYear === "all";
    const totalReservations = activity?.totalReservations ?? 0;
    const totalHours = activity?.totalReservationHours ?? 0;
    const activeDays = activity?.totalReservationDays ?? 0;
    const daysInYear = isAllActivity ? daysBetween(firstDate, lastDate) : isLeapYear(activityYear) ? 366 : 365;
    const heatmapStartDate = isAllActivity ? firstDate : new Date(activityYear, 0, 1);
    const heatmapEndDate = isAllActivity ? lastDate : new Date(activityYear, 11, 31);
    const heatmapStartKey = toDateKey(heatmapStartDate);
    const heatmapEndKey = toDateKey(heatmapEndDate);
    const activityLabel = isAllActivity ? t("activity.allTime") : String(activityYear);
    const candidateDateKey =
        daySelection?.filter === selectedYear
            ? daySelection.dateKey
            : selectedYear === currentYear ||
                (selectedYear === "all" && todayKey >= toDateKey(firstDate) && todayKey <= toDateKey(lastDate))
              ? todayKey
              : null;
    const selectedDateKey =
        candidateDateKey && candidateDateKey >= heatmapStartKey && candidateDateKey <= heatmapEndKey
            ? candidateDateKey
            : null;
    const selectedDayHeatmapCount = selectedDateKey
        ? (activityValues.find((value) => toDateKey(value.date) === selectedDateKey)?.count ?? 0)
        : 0;
    const reservationDateKey = activity && !isPlaceholderData && selectedDayHeatmapCount > 0 ? selectedDateKey : null;
    const dayReservationsQuery = useMemberReservationsForDay(reservationDateKey, isFocused);
    const { refreshing: isPullRefreshing, onRefresh: handlePullRefresh } = usePullToRefresh(() =>
        Promise.all([
            refetch({ cancelRefetch: false }),
            summaryQuery.refetch({ cancelRefetch: false }),
            ...(reservationDateKey && isFocused ? [dayReservationsQuery.refetch({ cancelRefetch: false })] : []),
        ]),
    );

    const preview = (
        <ActivitySharePreview
            isAvailable={Boolean(summaryQuery.data || activity)}
            availableYears={summaryQuery.data?.availableYears ?? []}
            selectedYear={selectedYear}
            initialDailyValues={activityValues}
            open={showShareCard}
            onOpenChange={setShowShareCard}
            cardProps={{
                memberName: memberProfile?.data.name,
                memberImage: memberProfile?.data.profileImage,
            }}
        />
    );

    const isWaitingForConnection = fetchStatus === "paused";

    if (isPending && !isWaitingForConnection) {
        return (
            <>
                {preview}
                <ActivityLoadingState />
            </>
        );
    }

    if (!activity) {
        return (
            <>
                {preview}
                <Screen
                    scrollRef={scrollRef}
                    contentClassName="grow"
                    bottomPadding={16}
                    bottomSafeArea={process.env.EXPO_OS === "ios"}
                    refreshControl={
                        isWaitingForConnection ? undefined : (
                            <RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />
                        )
                    }
                >
                    <ErrorState
                        title={t("activity.couldNotLoad")}
                        message={isWaitingForConnection ? undefined : t("home.checkConnection")}
                        actionLabel={isWaitingForConnection ? undefined : t("common.refreshTryAgain")}
                        actionPending={isRefetching || isPullRefreshing}
                        onAction={() => {
                            void refetch();
                        }}
                    />
                </Screen>
            </>
        );
    }

    const handleTodayJump = () => {
        triggerSelectionHaptic();
        setSelectedYear(currentYear);
        setDaySelection({ filter: currentYear, dateKey: todayKey });
        setFocusTodayToken((token) => token + 1);
    };

    const showTodayShortcut = selectedYear !== currentYear || selectedDateKey !== todayKey;

    const selectedDayCount = dayReservationsQuery.data?.length ?? selectedDayHeatmapCount;
    const selectedDayLabel =
        selectedDateKey === todayKey
            ? t("reservations.today")
            : selectedDateKey === formatDateForAPI(referenceTime + 86_400_000)
              ? t("reservations.tomorrow")
              : selectedDateKey
                ? new Intl.DateTimeFormat(i18n.resolvedLanguage ?? i18n.language, {
                      weekday: "long",
                      timeZone: APP_TIME_ZONE,
                  }).format(new Date(selectedDateKey))
                : "";
    const selectedDateLabel = selectedDateKey
        ? Number(selectedDateKey.slice(0, 4)) === currentYear
            ? formatDateShort(selectedDateKey)
            : formatDateMedium(selectedDateKey)
        : "";

    return (
        <>
            {preview}
            <Screen
                scrollRef={scrollRef}
                bottomSafeArea={process.env.EXPO_OS === "ios"}
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            >
                <View className="gap-5">
                    <ScrollView
                        horizontal
                        nestedScrollEnabled
                        directionalLockEnabled
                        contentInsetAdjustmentBehavior="never"
                        showsHorizontalScrollIndicator={false}
                        style={{ flexGrow: 0, flexShrink: 0 }}
                        contentContainerStyle={{
                            gap: 8,
                            alignItems: "center",
                            minHeight: 48,
                        }}
                    >
                        {availableYears.map((year) => {
                            const isSelected = selectedYear === year;
                            return (
                                <AnimatedPressable
                                    key={year}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: isSelected }}
                                    accessibilityLabel={t("activity.showYear", {
                                        year,
                                    })}
                                    hitSlop={ACTIVITY_FILTER_HIT_SLOP}
                                    className={cn(
                                        "items-center justify-center rounded-full px-3.5 py-1.5",
                                        isSelected ? "bg-primary" : "bg-muted",
                                    )}
                                    onPress={() => {
                                        if (selectedYear === year) return;
                                        triggerSelectionHaptic();
                                        setSelectedYear(year);
                                    }}
                                >
                                    <AppText
                                        variant="subtext"
                                        wrap={false}
                                        color={isSelected ? "primaryForeground" : "mutedForeground"}
                                        tabular
                                        textStyle={{ fontWeight: "600" }}
                                    >
                                        {String(year ?? "")}
                                    </AppText>
                                </AnimatedPressable>
                            );
                        })}
                        <AnimatedPressable
                            accessibilityRole="button"
                            accessibilityState={{
                                selected: selectedYear === "all",
                            }}
                            accessibilityLabel={t("activity.showAll")}
                            hitSlop={ACTIVITY_FILTER_HIT_SLOP}
                            className={cn(
                                "items-center justify-center rounded-full px-3.5 py-1.5",
                                selectedYear === "all" ? "bg-primary" : "bg-muted",
                            )}
                            onPress={() => {
                                if (selectedYear === "all") return;
                                triggerSelectionHaptic();
                                setSelectedYear("all");
                            }}
                        >
                            <AppText
                                variant="subtext"
                                wrap={false}
                                color={selectedYear === "all" ? "primaryForeground" : "mutedForeground"}
                                textStyle={{ fontWeight: "600" }}
                            >
                                {t("activity.all")}
                            </AppText>
                        </AnimatedPressable>
                    </ScrollView>
                    <View className={cn("gap-5", isPlaceholderData && "opacity-60")}>
                        <View className="flex-row gap-3">
                            <ActivityStat value={String(activeDays)} label={t("activity.reservationDays")} />
                            <ActivityStat
                                value={t("activity.hoursValue", {
                                    value: totalHours.toFixed(1),
                                })}
                                label={t("activity.reservationHours")}
                            />
                            <ActivityStat value={String(totalReservations)} label={t("activity.totalReservations")} />
                        </View>
                        {totalReservations > 0 ? (
                            <AnimatedPressable
                                accessibilityRole="button"
                                accessibilityLabel={t("shareCard.bannerTitle")}
                                onPress={() => {
                                    triggerSelectionHaptic();
                                    setShowShareCard(true);
                                }}
                                className="flex-row items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3"
                            >
                                <View className="h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                                    <Sparkles size={18} color={colors.primary} strokeWidth={2.2} />
                                </View>
                                <View className="min-w-0 flex-1 gap-0.5">
                                    <AppText variant="subtext" numberOfLines={1} textStyle={{ fontWeight: "700" }}>
                                        {t("shareCard.bannerTitle")}
                                    </AppText>
                                    <AppText variant="caption" color="mutedForeground" numberOfLines={1}>
                                        {t("shareCard.bannerSubtitle")}
                                    </AppText>
                                </View>
                                <ChevronRight size={16} color={colors.mutedForeground} strokeWidth={2.2} />
                            </AnimatedPressable>
                        ) : null}
                        <View className="gap-4">
                            <ActivityChartHeader
                                title={t("activity.golfActivity")}
                                period={activityLabel}
                                onTodayPress={!isPlaceholderData && showTodayShortcut ? handleTodayJump : undefined}
                            />
                            <ActivityHeatmap
                                values={activityValues}
                                endDate={heatmapEndDate}
                                numDays={daysInYear}
                                selectedDateKey={selectedDateKey}
                                focusTodayToken={focusTodayToken}
                                disabled={isPlaceholderData}
                                onDayPress={
                                    isPlaceholderData
                                        ? undefined
                                        : (date) =>
                                              setDaySelection({
                                                  filter: selectedYear,
                                                  dateKey: toDateKey(date),
                                              })
                                }
                                onTodayPress={isPlaceholderData ? undefined : handleTodayJump}
                            />
                            {selectedDateKey && !isPlaceholderData ? (
                                <View className="pt-1">
                                    <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1 pb-1">
                                        <AppText
                                            variant="caption"
                                            color="mutedForeground"
                                            className="min-w-0 flex-1"
                                            textStyle={{ fontWeight: "600" }}
                                        >
                                            {`${selectedDayLabel} · ${selectedDateLabel}`}
                                        </AppText>
                                        <AppText
                                            variant="caption"
                                            color="mutedForeground"
                                            align="right"
                                            wrap={false}
                                            tabular
                                            textStyle={{ fontWeight: "600" }}
                                        >
                                            {t("activity.sessionCount", {
                                                count: selectedDayCount,
                                            })}
                                        </AppText>
                                    </View>
                                    <ActivityDayReservations
                                        query={dayReservationsQuery}
                                        expectedCount={selectedDayHeatmapCount}
                                    />
                                </View>
                            ) : null}
                        </View>
                    </View>
                </View>
            </Screen>
        </>
    );
}

function ActivityDayReservations({
    query,
    expectedCount,
}: {
    query: ReturnType<typeof useMemberReservationsForDay>;
    expectedCount: number;
}) {
    const { t } = useTranslation();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { isLocked, runWithNavigationLock } = useNavigationLock();
    const { data, fetchStatus, isError, isRefetching, refetch } = query;

    const handleReservationPress = useCallback(
        (reservation: MemberReservationSummaryResponse) => {
            void queryClient.prefetchQuery(
                getMemberReservationDetailQueryOptions(reservation.id, reservation.reservationType),
            );
            runWithNavigationLock(() => {
                router.push({
                    pathname: "/reservation/[id]",
                    params: {
                        id: String(reservation.id),
                        type: reservation.reservationType,
                    },
                });
            });
        },
        [queryClient, router, runWithNavigationLock],
    );

    if (expectedCount === 0) {
        return <CompactEmptyState title={t("reservations.noReservationsTitle")} />;
    }

    if (!data && !isError && fetchStatus !== "paused") {
        return (
            <AppText variant="subtext" color="mutedForeground" accessibilityRole="progressbar">
                {t("tickets.loadingReservations")}
            </AppText>
        );
    }

    if (!data) {
        return (
            <CompactEmptyState
                tone="danger"
                title={t("reservations.failedListTitle")}
                message={t(fetchStatus === "paused" ? "common.offlineMessage" : "common.pullToRefreshAndTryAgain")}
                actionLabel={fetchStatus === "paused" ? undefined : t("common.refreshTryAgain")}
                actionPending={isRefetching}
                onAction={() => {
                    void refetch();
                }}
            />
        );
    }

    return (
        <View>
            {isError ? (
                <AnimatedPressable
                    accessibilityRole="button"
                    disabled={isRefetching}
                    haptic="selection"
                    accessibilityState={{ disabled: isRefetching, busy: isRefetching }}
                    className="min-h-12 justify-center rounded-xl bg-muted px-4"
                    onPress={() => {
                        void refetch();
                    }}
                >
                    <AppText variant="subtext" color="mutedForeground">
                        {`${t("reservations.failedListTitle")} · ${t(isRefetching ? "common.refreshing" : "common.refreshTryAgain")}`}
                    </AppText>
                </AnimatedPressable>
            ) : null}
            {data.length === 0 ? (
                <CompactEmptyState title={t("reservations.noReservationsTitle")} />
            ) : (
                data.map((reservation) => (
                    <ReservationRow
                        key={`${reservation.reservationType}:${reservation.id}`}
                        reservation={reservation}
                        showDate={false}
                        showWeekday={false}
                        disabled={isLocked}
                        onPress={handleReservationPress}
                    />
                ))
            )}
        </View>
    );
}

function isLeapYear(year: number) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function getActivityDate(value?: string) {
    if (!value) return undefined;
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return new Date(year, month - 1, day);
}

function daysBetween(start: Date, end: Date) {
    return Math.max(1, Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1);
}

function ActivityChartHeader({
    title,
    period,
    onTodayPress,
}: {
    title: string;
    period: string;
    onTodayPress?: () => void;
}) {
    const { t } = useTranslation();

    return (
        <View className="flex-row items-center justify-between gap-3">
            <AppText variant="h3" style={{ flex: 1, minWidth: 0 }}>
                {title}
            </AppText>
            <View className="flex-row items-center gap-2">
                {onTodayPress ? (
                    <AnimatedPressable
                        accessibilityRole="button"
                        accessibilityLabel={t("activity.today")}
                        hitSlop={8}
                        className="justify-center rounded-full bg-muted px-3 py-1"
                        onPress={onTodayPress}
                    >
                        <AppText variant="caption" color="primary" wrap={false} textStyle={{ fontWeight: "700" }}>
                            {t("activity.today")}
                        </AppText>
                    </AnimatedPressable>
                ) : null}
                <AppText
                    variant="subtext"
                    color="mutedForeground"
                    align="right"
                    wrap={false}
                    style={{ flexShrink: 0 }}
                    textStyle={{ fontWeight: "600" }}
                >
                    {period}
                </AppText>
            </View>
        </View>
    );
}

function ActivityLoadingState() {
    const { t } = useTranslation();

    return (
        <Screen bottomSafeArea={process.env.EXPO_OS === "ios"}>
            <View className="gap-5" accessibilityRole="progressbar" accessibilityLabel={t("activity.loading")}>
                <View className="flex-row items-center gap-2">
                    <View className="min-h-12 justify-center">
                        <Skeleton className="h-8 w-16 rounded-full" />
                    </View>
                    <View className="min-h-12 justify-center">
                        <Skeleton className="h-8 w-14 rounded-full" />
                    </View>
                </View>
                <View className="flex-row gap-3">
                    {Array.from({ length: 3 }, (_, index) => (
                        <View key={index} className="min-w-0 flex-1 gap-1 py-2">
                            <Skeleton className="h-8 w-14" />
                            <Skeleton className="h-4 w-20 max-w-full" />
                        </View>
                    ))}
                </View>
                <View className="gap-4">
                    <View className="flex-row items-center justify-between gap-3">
                        <Skeleton className="h-7 w-36" />
                        <Skeleton className="h-4 w-14" />
                    </View>
                    <View className="gap-3">
                        <HeatmapSkeleton />
                        <View className="h-12 flex-row items-center justify-center gap-3 overflow-hidden">
                            {["w-10", "w-14", "w-16", "w-12"].map((widthClass, index) => (
                                <View key={index} className="flex-row items-center gap-1.5">
                                    <Skeleton className="h-2.5 w-2.5 rounded-[3px]" />
                                    <Skeleton className={`h-4 ${widthClass}`} />
                                </View>
                            ))}
                        </View>
                    </View>
                </View>
            </View>
        </Screen>
    );
}

function HeatmapSkeleton() {
    const { width: windowWidth, fontScale } = useWindowDimensions();
    const { i18n } = useTranslation();
    const [measuredWidth, setMeasuredWidth] = useState(0);
    const containerWidth = measuredWidth || Math.min(SCREEN_MAX_WIDTH, windowWidth) - SCREEN_HORIZONTAL_PADDING * 2;
    const { labelColumnWidth, monthLabelHeight, availableWidth, cellSize } = getActivityHeatmapLayout(
        containerWidth,
        fontScale,
        i18n.language,
    );
    const gridHeight = cellSize * 7 + HEATMAP_CELL_GAP * 6;

    return (
        <View
            className="w-full overflow-hidden"
            onLayout={(event: LayoutChangeEvent) => setMeasuredWidth(event.nativeEvent.layout.width)}
        >
            <Skeleton className="gap-1 rounded-none bg-transparent">
                <View className="flex-row" style={{ gap: HEATMAP_CELL_GAP }}>
                    <View style={{ width: labelColumnWidth }} />
                    <View
                        className="flex-row items-start justify-between"
                        style={{ width: availableWidth, height: monthLabelHeight }}
                    >
                        {[40, 32, 40].map((width, index) => (
                            <View key={index} className="h-4 rounded-xl bg-muted" style={{ width }} />
                        ))}
                    </View>
                </View>
                <View className="flex-row" style={{ gap: HEATMAP_CELL_GAP }}>
                    <View className="justify-between" style={{ width: labelColumnWidth, height: gridHeight }}>
                        {Array.from({ length: 7 }, (_, index) => (
                            <View key={index} className="justify-center" style={{ height: cellSize }}>
                                <View className="h-2.5 rounded-md bg-muted" style={{ width: labelColumnWidth * 0.7 }} />
                            </View>
                        ))}
                    </View>
                    <View className="flex-row overflow-hidden" style={{ width: availableWidth, gap: HEATMAP_CELL_GAP }}>
                        {Array.from({ length: 12 }, (_, weekIndex) => (
                            <View key={weekIndex} style={{ width: cellSize, gap: HEATMAP_CELL_GAP }}>
                                {Array.from({ length: 7 }, (_, dayIndex) => (
                                    <View
                                        key={dayIndex}
                                        className="bg-muted"
                                        style={{ width: cellSize, height: cellSize, borderRadius: HEATMAP_CELL_RADIUS }}
                                    />
                                ))}
                            </View>
                        ))}
                    </View>
                </View>
                <View className="h-3" />
            </Skeleton>
        </View>
    );
}

function ActivityStat({ value, label }: { value: string; label: string }) {
    return (
        <View className="min-w-0 flex-1 gap-1 py-1">
            <AppText variant="h1" color="primary" numberOfLines={1} tabular>
                {value}
            </AppText>
            <AppText variant="caption" color="mutedForeground" numberOfLines={2}>
                {label}
            </AppText>
        </View>
    );
}
