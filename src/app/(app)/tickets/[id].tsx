import ReservationRow, { ReservationRowSkeleton } from "@/components/golf/ReservationRow";
import { TicketPausePeriods } from "@/components/golf/TicketPausePeriods";
import {
    ActionButton,
    cn,
    CompactEmptyState,
    EmptyState,
    ErrorState,
    Screen,
    Skeleton,
    SwipeableTabBar,
} from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { formatTicketTypeLabel, isBookableTicketType } from "@/design-system/utils/ticket-type";
import { useTheme } from "@/design-system/utils/theme";
import { getTicketBookingBlockedMessage } from "@/utils/ticket-booking";
import Info from "lucide-react-native/icons/info";
import { prefetchTicketAvailability } from "@/lib/booking/prefetchTicketAvailability";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { useMemberTicketById } from "@/lib/hook/useTicket";
import type { MemberReservationSummaryResponse } from "@/types/member-reservation";
import type { MemberTicketDetailResponse } from "@/types/member-ticket";
import { getTicketStatusGroup, getTicketStatusLabel, getTicketStatusTone } from "@/utils/status-tone";
import { getTicketPausePeriods, isTicketDatePaused } from "@/utils/ticket-pause";
import { formatDateDotted, formatDateForAPI } from "@/utils/time-helper";
import { toAppTimeZoneDate } from "@/utils/timezone";
import { useQueryClient } from "@tanstack/react-query";
import { differenceInCalendarDays } from "date-fns/differenceInCalendarDays";
import { addDays } from "date-fns/addDays";
import { useMinuteClock } from "@/lib/hook/useMinuteClock";
import { getMemberReservationDetailQueryOptions } from "@/lib/hook/useReservation";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";
import { TabView, type TabBarProps } from "react-native-tab-view";
import { useReducedMotion } from "react-native-reanimated";

type ReservationRoute = { key: "upcoming" | "past"; title: string };

const reservationKeyExtractor = (item: MemberReservationSummaryResponse) => `${item.reservationType}:${item.id}`;
const RESERVATION_LIST_CONTENT_STYLE = {
    flexGrow: 1,
    paddingBottom: 24,
} as const;
const EMPTY_RESERVATION_LIST_CONTENT_STYLE = { flexGrow: 1 } as const;
const CONTINUOUS_BAR_MIN_TOTAL = 50;

function getDaysLeftCount(endDate: string | null, isActive: boolean, referenceTime: number) {
    if (!isActive || !endDate) return null;
    const end = toAppTimeZoneDate(endDate);
    const today = toAppTimeZoneDate(referenceTime);
    if (!end || !today) return null;
    const days = differenceInCalendarDays(end, today);
    return days >= 0 ? days : null;
}

export default function TicketDetailScreen() {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const { id } = useLocalSearchParams<{ id: string }>();
    const isFocused = useIsFocused();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { isLocked, runWithNavigationLock } = useNavigationLock();
    const referenceTime = useMinuteClock(isFocused);
    const [reservationIndex, setReservationIndex] = useState(0);
    const reducedMotion = useReducedMotion();

    const parsedId = id ? Number(id) : undefined;
    const ticketId = parsedId != null && Number.isSafeInteger(parsedId) && parsedId > 0 ? parsedId : undefined;

    const {
        data: ticket,
        isLoading,
        isError,
        isPlaceholderData,
        refetch,
        isRefetching,
    } = useMemberTicketById(ticketId);
    const canBook = ticket?.canStartBooking === true;

    const { refreshing: isPullRefreshing, onRefresh: handlePullRefresh } = usePullToRefresh(() =>
        refetch({ cancelRefetch: false }),
    );

    const reservations = useMemo(() => ticket?.reservations ?? [], [ticket?.reservations]);

    const reservationsByPeriod = useMemo(() => {
        const upcoming: MemberReservationSummaryResponse[] = [];
        const past: MemberReservationSummaryResponse[] = [];
        for (const reservation of reservations) {
            const status = reservation.reservationStatus.toUpperCase().replaceAll("-", "_");
            const isUpcoming =
                (status === "RESERVED" || status === "CHECKED_IN") &&
                new Date(reservation.endTime).getTime() > referenceTime;
            (isUpcoming ? upcoming : past).push(reservation);
        }
        upcoming.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
        past.sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));
        return { upcoming, past };
    }, [referenceTime, reservations]);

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

    const handleBookPress = useCallback(() => {
        if (!ticket || !canBook || isLocked) return;
        prefetchTicketAvailability(queryClient, ticket);
        runWithNavigationLock(() => {
            router.push({
                pathname: "/select-date",
                params: {
                    ticketId: String(ticket.id),
                    ticketName: ticket.name,
                    ticketType: ticket.type,
                },
            });
        });
    }, [canBook, isLocked, queryClient, router, runWithNavigationLock, ticket]);

    const renderReservationItem = useCallback(
        ({ item }: { item: MemberReservationSummaryResponse }) => (
            <ReservationRow reservation={item} disabled={isLocked} onPress={handleReservationPress} />
        ),
        [handleReservationPress, isLocked],
    );

    const reservationRoutes = useMemo<ReservationRoute[]>(
        () =>
            (["upcoming", "past"] as const).map((key) => ({
                key,
                title: `${t(`reservations.period.${key}`)} ${reservationsByPeriod[key].length}`,
            })),
        [reservationsByPeriod, t],
    );

    const renderReservationScene = useCallback(
        ({ route }: { route: ReservationRoute }) => (
            <FlatList
                className="flex-1"
                data={reservationsByPeriod[route.key]}
                keyExtractor={reservationKeyExtractor}
                renderItem={renderReservationItem}
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
                contentContainerStyle={
                    reservationsByPeriod[route.key].length === 0
                        ? EMPTY_RESERVATION_LIST_CONTENT_STYLE
                        : RESERVATION_LIST_CONTENT_STYLE
                }
                showsVerticalScrollIndicator={false}
                scrollsToTop={route.key === reservationRoutes[reservationIndex].key}
                ListEmptyComponent={
                    isPlaceholderData && ticket?.reservations === undefined ? (
                        <View
                            className="gap-2.5"
                            accessibilityLiveRegion="polite"
                            accessibilityLabel={t("tickets.loadingReservations")}
                        >
                            <ReservationRowSkeleton />
                            <ReservationRowSkeleton />
                        </View>
                    ) : (
                        <View className="grow justify-center">
                            <CompactEmptyState
                                title={t(
                                    route.key === "upcoming"
                                        ? "reservations.noUpcomingReservationsTitle"
                                        : "reservations.noPastReservationsTitle",
                                )}
                            />
                        </View>
                    )
                }
            />
        ),
        [
            reservationsByPeriod,
            renderReservationItem,
            isPullRefreshing,
            handlePullRefresh,
            reservationRoutes,
            reservationIndex,
            isPlaceholderData,
            ticket?.reservations,
            t,
        ],
    );

    const renderReservationTabBar = useCallback(
        (props: TabBarProps<ReservationRoute>) => (
            <SwipeableTabBar {...props} variant="underline" onTabPress={setReservationIndex} />
        ),
        [],
    );
    if (isLoading && !ticket) {
        return (
            <Screen contentClassName="gap-6">
                <View className="gap-5">
                    <View className="gap-2">
                        <Skeleton className="h-6 w-3/5 rounded-md" />
                        <Skeleton className="h-3 w-4/5 rounded-md" />
                    </View>

                    <View className="gap-3">
                        <View className="flex-row items-end gap-2">
                            <Skeleton className="h-14 w-16 rounded-md" />
                            <Skeleton className="mb-1 h-4 w-32 rounded-md" />
                        </View>
                        <Skeleton className="h-2.5 w-full rounded-[3px]" />
                        <View className="flex-row justify-between">
                            <Skeleton className="h-3 w-12 rounded-md" />
                            <Skeleton className="h-3 w-16 rounded-md" />
                        </View>
                    </View>
                </View>

                <View className="gap-3">
                    <View className="flex-row gap-6 border-b border-border py-3">
                        <Skeleton className="h-4 w-20 rounded-md" />
                        <Skeleton className="h-4 w-14 rounded-md" />
                    </View>
                    <View>
                        {Array.from({ length: 3 }, (_, index) => (
                            <ReservationRowSkeleton key={index} />
                        ))}
                    </View>
                </View>
            </Screen>
        );
    }

    if (isError && !ticket) {
        return (
            <Screen
                contentClassName="grow"
                bottomPadding={16}
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            >
                <ErrorState
                    title={t("tickets.detailLoadError")}
                    message={t("common.pullToRefreshAndTryAgain")}
                    actionLabel={isRefetching ? t("common.refreshing") : t("common.refreshTryAgain")}
                    actionPending={isRefetching || isPullRefreshing}
                    onAction={handlePullRefresh}
                />
            </Screen>
        );
    }

    if (!ticket) {
        return (
            <Screen
                contentClassName="grow"
                bottomPadding={16}
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            >
                <EmptyState
                    title={t("tickets.notFoundTitle")}
                    message={t("tickets.notFoundMessage")}
                    actionLabel={t("tickets.historyTitle")}
                    onAction={() => {
                        runWithNavigationLock(() => {
                            router.dismissTo("/ticket-history");
                        });
                    }}
                />
            </Screen>
        );
    }

    const hasReservationHistory = ticket.type !== "LOCKER_SERVICE";
    const bookingBlockedMessage = getTicketBookingBlockedMessage(ticket, t);
    const showBookingAction = canBook || isBookableTicketType(ticket.type);
    const footer =
        showBookingAction || bookingBlockedMessage ? (
            <View className="gap-2">
                {bookingBlockedMessage ? (
                    <View className="flex-row items-center justify-center gap-1.5" accessibilityLiveRegion="polite">
                        <Info size={14} color={colors.mutedForeground} />
                        <AppText variant="caption" color="mutedForeground" align="center" style={{ flexShrink: 1 }}>
                            {bookingBlockedMessage}
                        </AppText>
                    </View>
                ) : null}
                {showBookingAction ? (
                    <ActionButton
                        label={t("tickets.bookWithTicket")}
                        disabled={!canBook || isLocked}
                        disabledAppearance="muted"
                        shape="pill"
                        accessibilityHint={bookingBlockedMessage ?? undefined}
                        haptic="selection"
                        onPress={handleBookPress}
                    />
                ) : null}
            </View>
        ) : undefined;

    if (!hasReservationHistory) {
        return (
            <Screen
                footer={footer}
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            >
                <TicketDetailHeader ticket={ticket} referenceTime={referenceTime} />
            </Screen>
        );
    }

    return (
        <Screen scroll={false} bottomPadding={0} footer={footer}>
            <ScrollView
                style={{ flexGrow: 0, flexShrink: 1 }}
                showsVerticalScrollIndicator={false}
                scrollsToTop={false}
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            >
                <TicketDetailHeader ticket={ticket} referenceTime={referenceTime} />
            </ScrollView>
            <View className="min-h-40 flex-1">
                <TabView
                    animationEnabled={!reducedMotion}
                    navigationState={{ index: reservationIndex, routes: reservationRoutes }}
                    onIndexChange={setReservationIndex}
                    renderScene={renderReservationScene}
                    renderTabBar={renderReservationTabBar}
                    lazy
                    style={{ flex: 1 }}
                />
            </View>
        </Screen>
    );
}
function TicketDetailHeader({ ticket, referenceTime }: { ticket: MemberTicketDetailResponse; referenceTime: number }) {
    const { t, i18n } = useTranslation();
    const typeLabel = formatTicketTypeLabel(ticket.type, t);
    const isActive = getTicketStatusGroup(ticket.effectiveStatus) === "active";
    const statusTone = getTicketStatusTone(ticket.effectiveStatus);
    const statusLabel = getTicketStatusLabel(ticket.effectiveStatus, t);
    const totalCount = ticket.totalCount ?? 0;
    const hasCountLimit = !ticket.isUnlimited && totalCount > 0;
    const remainingCount = Math.max(0, ticket.remainingCount ?? 0);
    const remainingRatio = hasCountLimit ? Math.min(1, remainingCount / totalCount) : 0;
    const isSegmentedBar = hasCountLimit && totalCount < CONTINUOUS_BAR_MIN_TOTAL;
    const segmentGapClassName = totalCount <= 12 ? "gap-1" : totalCount <= 25 ? "gap-0.5" : "gap-px";
    const segmentRadiusClassName =
        totalCount <= 12 ? "rounded-[3px]" : totalCount <= 25 ? "rounded-[2px]" : "rounded-[1px]";
    const fillClassName = isActive ? "bg-primary" : "bg-muted-foreground";
    const daysLeftCount = getDaysLeftCount(ticket.endDate, isActive, referenceTime);
    const todayKey = formatDateForAPI(referenceTime);
    const pausePeriods = getTicketPausePeriods(ticket.pauses);
    const activePauses = pausePeriods.filter((period) => isTicketDatePaused([period], todayKey));
    const activePauseEndDate = activePauses.reduce((latest, { endDate }) => (endDate > latest ? endDate : latest), "");
    const activePauseStartDate = activePauses[0]?.startDate;
    const showPauseStatus = isActive && Boolean(activePauseEndDate);
    const pauseEnd = toAppTimeZoneDate(activePauseEndDate);
    const resumeDate = pauseEnd ? addDays(pauseEnd, 1) : null;
    const otherPauses = pausePeriods.filter((period) => !showPauseStatus || !isTicketDatePaused([period], todayKey));
    const numberFormatter = new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language);
    const isLessonTicket =
        ticket.type === "PRIVATE_LESSON" || ticket.type === "GROUP_LESSON" || ticket.type === "LESSON_PROGRAM";
    const dateRange = `${formatDateDotted(ticket.startDate)} – ${formatDateDotted(ticket.endDate)}`;
    const subtitle = [
        typeLabel,
        ticket.endDate ? t("tickets.validUntil", { date: formatDateDotted(ticket.endDate) }) : null,
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <View className="gap-5 pb-4">
            <View className="gap-1">
                <AppText variant="h3" textStyle={{ fontWeight: "700" }}>
                    {ticket.name}
                </AppText>
                {subtitle ? (
                    <AppText variant="caption" color="mutedForeground">
                        {subtitle}
                    </AppText>
                ) : null}
                {!isActive && statusLabel && statusLabel !== "-" ? (
                    <View className={cn("self-start rounded-md px-2 py-1 mt-1", statusTone.className)}>
                        <AppText variant="badge" color={statusTone.color}>
                            {statusLabel}
                        </AppText>
                    </View>
                ) : null}
            </View>

            <View className="gap-3">
                <View className="flex-row flex-wrap items-baseline gap-x-2 gap-y-1">
                    <AppText variant={hasCountLimit ? "balance" : "h1"} tabular>
                        {hasCountLimit
                            ? numberFormatter.format(remainingCount)
                            : ticket.isUnlimited
                              ? t("tickets.unlimitedShort")
                              : t("tickets.flexibleShort")}
                    </AppText>
                    <AppText variant="subtext" color="mutedForeground">
                        {hasCountLimit
                            ? t("tickets.usesLeftOfTotal", {
                                  count: totalCount,
                                  total: numberFormatter.format(totalCount),
                              })
                            : t("tickets.statUsage")}
                    </AppText>
                </View>
                {hasCountLimit ? (
                    <View
                        accessible
                        accessibilityRole="progressbar"
                        accessibilityLabel={t("tickets.statRemaining")}
                        accessibilityValue={{
                            min: 0,
                            max: totalCount,
                            now: Math.min(remainingCount, totalCount),
                        }}
                        className={
                            isSegmentedBar
                                ? cn("h-2.5 flex-row", segmentGapClassName)
                                : cn(
                                      "h-2.5 w-full overflow-hidden rounded-[3px]",
                                      remainingRatio >= 1 ? fillClassName : "bg-border",
                                  )
                        }
                    >
                        {isSegmentedBar ? (
                            Array.from({ length: totalCount }, (_, index) => (
                                <View
                                    key={index}
                                    className={cn(
                                        "flex-1",
                                        segmentRadiusClassName,
                                        index < remainingCount ? fillClassName : "bg-border",
                                    )}
                                />
                            ))
                        ) : remainingRatio > 0 && remainingRatio < 1 ? (
                            <View
                                className={cn("h-full", fillClassName)}
                                style={{ width: `${remainingRatio * 100}%` }}
                            />
                        ) : null}
                    </View>
                ) : null}
                <View className="flex-row items-start justify-between gap-4">
                    <AppText variant="caption" color="mutedForeground">
                        {t("tickets.usedCount", {
                            count: ticket.usedCount ?? 0,
                            value: numberFormatter.format(ticket.usedCount ?? 0),
                        })}
                    </AppText>
                    {daysLeftCount != null ? (
                        <AppText
                            variant="caption"
                            color={daysLeftCount <= 7 ? "danger" : "mutedForeground"}
                            align="right"
                        >
                            {t("tickets.daysLeft", { count: daysLeftCount })}
                        </AppText>
                    ) : null}
                </View>
            </View>

            {showPauseStatus ? (
                <View className="flex-row flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-warning/10 px-3 py-3">
                    <View className="flex-row items-center gap-2">
                        <View className="h-1.5 w-1.5 rounded-full bg-warning" />
                        <AppText variant="caption" color="warningText" textStyle={{ fontWeight: "600" }}>
                            {t("tickets.pausedRange", {
                                startDate: formatDateDotted(activePauseStartDate),
                                endDate: formatDateDotted(activePauseEndDate),
                            })}
                        </AppText>
                    </View>
                    {resumeDate ? (
                        <AppText variant="caption" color="warningText">
                            {t("tickets.resumesOn", { date: formatDateDotted(resumeDate) })}
                        </AppText>
                    ) : null}
                </View>
            ) : null}

            <View className="gap-2">
                <MetadataRow label={t("tickets.validityPeriod")} value={dateRange} />
                {isLessonTicket && ticket.coachName ? (
                    <MetadataRow label={t("reservations.coachLabel")} value={ticket.coachName} />
                ) : null}
                {!ticket.isUnlimited && ticket.onlyOnePerDay ? (
                    <MetadataRow label={t("tickets.dailyLimitLabel")} value={t("tickets.useOncePerDay")} />
                ) : null}
            </View>

            {otherPauses.length > 0 ? (
                <View className="gap-2">
                    <AppText variant="caption" color="mutedForeground">
                        {t("tickets.pausesTitle")}
                    </AppText>
                    <TicketPausePeriods periods={otherPauses} />
                </View>
            ) : null}

            {isActive && ticket.type === "LESSON_PROGRAM" ? (
                <View className="rounded-xl bg-surface px-4 py-3">
                    <AppText variant="subtext" color="mutedForeground">
                        {t("tickets.adminEnrollmentMessage")}
                    </AppText>
                </View>
            ) : null}
        </View>
    );
}

function MetadataRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row items-start justify-between gap-4">
            <AppText variant="caption" color="mutedForeground">
                {label}
            </AppText>
            <AppText variant="caption" align="right" style={{ flex: 1 }} textStyle={{ fontWeight: "600" }}>
                {value}
            </AppText>
        </View>
    );
}
