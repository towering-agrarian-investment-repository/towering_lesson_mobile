import TicketHistoryCard, { TicketHistoryCardSkeleton } from "@/components/golf/TicketHistoryCard";
import { EmptyState, ErrorState, ListRetryFooter, StateList, useTheme } from "@/design-system";
import { prefetchTicketAvailability } from "@/lib/booking/prefetchTicketAvailability";
import { useDayClock } from "@/lib/hook/useMinuteClock";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { getMemberTicketByIdQueryOptions, MY_TICKET_TYPES, useMemberTickets } from "@/lib/hook/useTicket";
import type { MemberTicketSummaryResponse } from "@/types/member-ticket";
import type { TicketType } from "@/types/member.type";
import { formatDateForAPI } from "@/utils/time-helper";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { memo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, RefreshControl, View } from "react-native";

export const TICKET_TABS = ["all", "bay", "lesson"] as const;
type TicketTabType = (typeof TICKET_TABS)[number];

const TICKET_TYPES_BY_TAB: Record<TicketTabType, readonly TicketType[]> = {
    all: MY_TICKET_TYPES,
    bay: ["BAY_USAGE"],
    lesson: ["PRIVATE_LESSON", "GROUP_LESSON"],
};

const ticketKeyExtractor = (item: MemberTicketSummaryResponse) => String(item.id);
const TICKET_LIST_CONTENT_STYLE = {
    paddingTop: 16,
    paddingBottom: 24,
} as const;

function TicketSeparator() {
    return <View className="h-3" />;
}

type TicketTabSceneProps = {
    type: TicketTabType;
    isActive: boolean;
};

function TicketTabSceneContent({ type, isActive }: TicketTabSceneProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const router = useRouter();
    const queryClient = useQueryClient();
    const { isLocked, runWithNavigationLock } = useNavigationLock();
    const dayClock = useDayClock();
    const todayKey = formatDateForAPI(dayClock);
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
    } = useMemberTickets({ history: "active", types: TICKET_TYPES_BY_TAB[type] }, isActive);
    const { refreshing: isPullRefreshing, onRefresh: handlePullRefresh } = usePullToRefresh(() =>
        refetch({ cancelRefetch: false }),
    );
    const tickets = data?.items ?? [];

    const handleFetchNextPage = useCallback(() => {
        if (hasNextPage && !isFetching && !isPullRefreshing) {
            void fetchNextPage({ cancelRefetch: false });
        }
    }, [fetchNextPage, hasNextPage, isFetching, isPullRefreshing]);
    const handleEndReached = useCallback(() => {
        if (!isFetchNextPageError && isActive) handleFetchNextPage();
    }, [handleFetchNextPage, isActive, isFetchNextPageError]);

    const handleTicketPress = useCallback(
        (item: MemberTicketSummaryResponse) => {
            runWithNavigationLock(() => {
                void queryClient.prefetchQuery(getMemberTicketByIdQueryOptions(item.id));
                router.push({
                    pathname: "/tickets/[id]",
                    params: { id: String(item.id) },
                });
            });
        },
        [queryClient, router, runWithNavigationLock],
    );

    const handleBookPress = useCallback(
        (item: MemberTicketSummaryResponse) => {
            if (!item.canStartBooking) return;

            runWithNavigationLock(() => {
                prefetchTicketAvailability(queryClient, item);
                router.push({
                    pathname: "/select-date",
                    params: {
                        ticketId: String(item.id),
                        ticketName: item.name,
                        ticketType: item.type,
                    },
                });
            });
        },
        [queryClient, router, runWithNavigationLock],
    );

    const renderTicket: ListRenderItem<MemberTicketSummaryResponse> = useCallback(
        ({ item }) => (
            <TicketHistoryCard
                item={item}
                todayKey={todayKey}
                disabled={isLocked}
                showBookAction
                hideRoutineStatus
                solidTypeBadge
                onPress={handleTicketPress}
                onBookPress={handleBookPress}
            />
        ),
        [handleBookPress, handleTicketPress, isLocked, todayKey],
    );

    const cannotFinish = fetchStatus === "paused" || isError;

    if (isLoading || (!data && !cannotFinish)) {
        return (
            <View className="flex-1 gap-3 overflow-hidden pt-4">
                {Array.from({ length: 6 }, (_, index) => (
                    <TicketHistoryCardSkeleton key={index} showBookAction hideRoutineStatus solidTypeBadge />
                ))}
            </View>
        );
    }

    if (!data && cannotFinish) {
        return (
            <StateList refreshing={isPullRefreshing} onRefresh={handlePullRefresh}>
                <ErrorState
                    title={t("tickets.loadError")}
                    message={t(fetchStatus === "paused" ? "common.offlineMessage" : "common.pullToRefreshAndTryAgain")}
                    actionLabel={isRefetching ? t("common.refreshing") : t("common.refreshTryAgain")}
                    actionPending={isRefetching || isPullRefreshing}
                    onAction={handlePullRefresh}
                />
            </StateList>
        );
    }

    if (tickets.length === 0) {
        return (
            <StateList refreshing={isPullRefreshing} onRefresh={handlePullRefresh}>
                <EmptyState
                    title={t("tickets.empty")}
                    actionLabel={t("common.refresh")}
                    actionPending={isRefetching || isPullRefreshing}
                    onAction={handlePullRefresh}
                />
            </StateList>
        );
    }

    return (
        <FlashList
            data={tickets}
            extraData={`${todayKey}:${isLocked}`}
            keyExtractor={ticketKeyExtractor}
            renderItem={renderTicket}
            ItemSeparatorComponent={TicketSeparator}
            decelerationRate="normal"
            nestedScrollEnabled
            contentContainerStyle={TICKET_LIST_CONTENT_STYLE}
            refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            showsVerticalScrollIndicator={false}
            onEndReached={handleEndReached}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
                isFetchingNextPage ? (
                    <View className="py-3">
                        <ActivityIndicator color={colors.primary} accessibilityLabel={t("common.loading")} />
                    </View>
                ) : isFetchNextPageError ? (
                    <ListRetryFooter
                        disabled={isFetching || isFetchingNextPage || isPullRefreshing}
                        busy={isFetchingNextPage}
                        onRetry={handleFetchNextPage}
                    />
                ) : undefined
            }
        />
    );
}

export const TicketTabScene = memo(TicketTabSceneContent);
