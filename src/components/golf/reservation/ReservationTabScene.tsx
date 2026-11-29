import ReservationRow, { ReservationRowSkeleton } from "@/components/golf/ReservationRow";
import { ActionButton, CompactEmptyState, ListRetryFooter, StateList, useTheme } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { getMemberReservationDetailQueryOptions, useMemberReservations } from "@/lib/hook/useReservation";
import type { MemberReservationType } from "@/service/reservation.service";
import type { MemberReservationPeriod, MemberReservationSummaryResponse } from "@/types/member-reservation";
import { formatDateForAPI } from "@/utils/time-helper";
import { APP_TIME_ZONE } from "@/utils/timezone";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { memo, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, RefreshControl, View } from "react-native";

type AgendaEntry = {
    reservation: MemberReservationSummaryResponse;
    dateKey: string;
    showDate: boolean;
};

const reservationKeyExtractor = ({ reservation }: AgendaEntry) => `${reservation.reservationType}:${reservation.id}`;

const RESERVATION_LIST_CONTENT_STYLE = {
    paddingTop: 16,
    paddingBottom: 24,
} as const;

type ReservationTabSceneProps = {
    type: MemberReservationType;
    isActive: boolean;
    period: MemberReservationPeriod;
    referenceTime: number;
    onShowAllCategories: () => void;
};

function ReservationTabSceneContent({
    type,
    isActive,
    period,
    referenceTime,
    onShowAllCategories,
}: ReservationTabSceneProps) {
    const { t, i18n } = useTranslation();
    const { colors } = useTheme();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { isLocked, runWithNavigationLock } = useNavigationLock();

    const locale = i18n.resolvedLanguage ?? i18n.language;

    const { today, tomorrow, currentYear } = useMemo(() => {
        const today = formatDateForAPI(referenceTime);

        // Advance the calendar date without applying a timezone twice.
        const nextDay = new Date(`${today}T00:00:00Z`);
        nextDay.setUTCDate(nextDay.getUTCDate() + 1);

        return {
            today,
            tomorrow: nextDay.toISOString().slice(0, 10),
            currentYear: today.slice(0, 4),
        };
    }, [referenceTime]);

    const weekdayFormatter = useMemo(
        () =>
            new Intl.DateTimeFormat(locale, {
                weekday: "long",
                timeZone: APP_TIME_ZONE,
            }),
        [locale],
    );

    const dateFormatter = useMemo(
        () =>
            new Intl.DateTimeFormat(locale, {
                month: "short",
                day: "numeric",
                timeZone: APP_TIME_ZONE,
            }),
        [locale],
    );

    const dateWithYearFormatter = useMemo(
        () =>
            new Intl.DateTimeFormat(locale, {
                month: "short",
                day: "numeric",
                year: "numeric",
                timeZone: APP_TIME_ZONE,
            }),
        [locale],
    );

    const {
        data,
        isLoading,
        isError,
        isFetching,
        refetch,
        isRefetching,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isFetchNextPageError,
        fetchStatus,
    } = useMemberReservations(type, period, isActive);

    const entries = useMemo(() => {
        const seen = new Set<string>();
        const result: AgendaEntry[] = [];

        let previousDateKey: string | undefined;

        for (const reservation of data?.items ?? []) {
            const key = `${reservation.reservationType}:${reservation.id}`;

            if (seen.has(key)) continue;

            seen.add(key);

            const dateKey = formatDateForAPI(reservation.startTime);

            result.push({
                reservation,
                dateKey,
                showDate: dateKey !== previousDateKey,
            });

            previousDateKey = dateKey;
        }

        return result;
    }, [data?.items]);

    const handleReservationPress = useCallback(
        (reservation: MemberReservationSummaryResponse) => {
            void queryClient.prefetchQuery(
                getMemberReservationDetailQueryOptions(reservation.id, reservation.reservationType),
            );

            runWithNavigationLock(() =>
                router.push({
                    pathname: "/reservation/[id]",
                    params: {
                        id: String(reservation.id),
                        type: reservation.reservationType,
                    },
                }),
            );
        },
        [queryClient, router, runWithNavigationLock],
    );

    const formatSectionTitle = useCallback(
        (item: AgendaEntry) => {
            const date = new Date(item.reservation.startTime);

            if (Number.isNaN(date.getTime())) {
                return item.dateKey;
            }

            const dayLabel =
                item.dateKey === today
                    ? t("reservations.today")
                    : item.dateKey === tomorrow
                      ? t("reservations.tomorrow")
                      : weekdayFormatter.format(date);

            const dateLabel =
                item.dateKey.slice(0, 4) === currentYear
                    ? dateFormatter.format(date)
                    : dateWithYearFormatter.format(date);

            return `${dayLabel} · ${dateLabel}`;
        },
        [today, tomorrow, currentYear, t, weekdayFormatter, dateFormatter, dateWithYearFormatter],
    );

    const renderReservationItem: ListRenderItem<AgendaEntry> = useCallback(
        ({ item, index }) => (
            <View>
                {item.showDate && (
                    <AppText
                        variant="caption"
                        color="mutedForeground"
                        className={index === 0 ? "pb-1" : "pb-1 pt-3"}
                        textStyle={{ fontWeight: "600" }}
                    >
                        {formatSectionTitle(item)}
                    </AppText>
                )}

                {/* Reserve the date column's min-w-10 + gap-3 within the title to keep names compact. */}
                <ReservationRow
                    reservation={item.reservation}
                    titleClassName="mr-13"
                    showDate={false}
                    showWeekday={false}
                    disabled={isLocked}
                    onPress={handleReservationPress}
                />
            </View>
        ),
        [formatSectionTitle, handleReservationPress, isLocked],
    );

    const { refreshing: isPullRefreshing, onRefresh: handleRefetch } = usePullToRefresh(() =>
        refetch({ cancelRefetch: false }),
    );

    const handleFetchNextPage = useCallback(() => {
        if (hasNextPage && !isFetching && !isPullRefreshing) {
            void fetchNextPage({ cancelRefetch: false });
        }
    }, [fetchNextPage, hasNextPage, isFetching, isPullRefreshing]);

    const handleEndReached = useCallback(() => {
        if (isActive && !isFetchNextPageError) {
            handleFetchNextPage();
        }
    }, [handleFetchNextPage, isActive, isFetchNextPageError]);

    const cannotFinish = fetchStatus === "paused" || isFetchNextPageError || isError;

    if (isLoading || (!data && !cannotFinish)) {
        return (
            <View
                className="flex-1 overflow-hidden pt-4"
                accessibilityRole="progressbar"
                accessibilityLabel={t("common.loading")}
            >
                {Array.from({ length: 5 }, (_, index) => (
                    <ReservationRowSkeleton key={index} />
                ))}
            </View>
        );
    }

    if (!data && cannotFinish) {
        return (
            <StateList refreshing={isPullRefreshing} onRefresh={handleRefetch}>
                <CompactEmptyState
                    className="grow"
                    tone="danger"
                    title={t("reservations.failedListTitle")}
                    message={t(fetchStatus === "paused" ? "common.offlineMessage" : "common.pullToRefreshAndTryAgain")}
                    actionLabel={t("common.refreshTryAgain")}
                    actionPending={isFetching || isPullRefreshing}
                    onAction={isFetchNextPageError ? handleFetchNextPage : handleRefetch}
                />
            </StateList>
        );
    }

    if (entries.length === 0) {
        return (
            <StateList refreshing={isPullRefreshing} onRefresh={handleRefetch}>
                <CompactEmptyState
                    className="grow"
                    title={t(
                        period === "all"
                            ? "reservations.noReservationsTitle"
                            : period === "past"
                              ? "reservations.noPastReservationsTitle"
                              : "reservations.noUpcomingReservationsTitle",
                    )}
                    message={t(
                        period === "all"
                            ? "reservations.noReservationsMessage"
                            : period === "past"
                              ? "reservations.noPastReservationsMessage"
                              : "reservations.noUpcomingReservationsMessage",
                    )}
                    actionLabel={t(type === "all" ? "common.refresh" : "reservations.showAllCategories")}
                    actionPending={isRefetching || isPullRefreshing}
                    onAction={type === "all" ? handleRefetch : onShowAllCategories}
                />
            </StateList>
        );
    }

    return (
        <FlashList
            data={entries}
            extraData={isLocked}
            keyExtractor={reservationKeyExtractor}
            renderItem={renderReservationItem}
            refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handleRefetch} />}
            contentContainerStyle={RESERVATION_LIST_CONTENT_STYLE}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
                isError && !isFetchNextPageError ? (
                    <ActionButton
                        label={t("common.refreshTryAgain")}
                        appearance="text"
                        disabled={isFetching}
                        onPress={handleRefetch}
                    />
                ) : isFetching && !isFetchingNextPage && !isPullRefreshing ? (
                    <AppText variant="caption" color="mutedForeground" align="right">
                        {t("reservations.updating")}
                    </AppText>
                ) : null
            }
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
                isFetchingNextPage ? (
                    <View className="py-3">
                        <ActivityIndicator color={colors.primary} accessibilityLabel={t("common.loading")} />
                    </View>
                ) : isFetchNextPageError ? (
                    <ListRetryFooter disabled={isFetching} busy={isFetchingNextPage} onRetry={handleFetchNextPage} />
                ) : undefined
            }
        />
    );
}

export const ReservationTabScene = memo(ReservationTabSceneContent);
