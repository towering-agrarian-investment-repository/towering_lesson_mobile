import TicketHistoryCard, { TicketHistoryCardSkeleton } from "@/components/golf/TicketHistoryCard";
import {
    AppText,
    cn,
    EmptyState,
    ErrorState,
    ListRetryFooter,
    Screen,
    Skeleton,
    StateList,
    SwipeableTabBar,
    type SwipeableTabRoute,
    triggerSelectionHaptic,
    useTheme,
} from "@/design-system";
import { useDayClock } from "@/lib/hook/useMinuteClock";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { getMemberTicketByIdQueryOptions, useMemberTickets } from "@/lib/hook/useTicket";
import type { MemberTicketSummaryResponse } from "@/types/member-ticket";
import { getTicketStatusGroup } from "@/utils/status-tone";
import { formatDateForAPI } from "@/utils/time-helper";
import { FlashList, type ListRenderItem } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import { useIsFocused, useRouter } from "expo-router";
import { Fragment, memo, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, RefreshControl, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { TabView, type TabBarProps } from "react-native-tab-view";

const TICKET_HISTORY_TABS = ["all", "active", "past"] as const;
type TicketHistoryFilter = (typeof TICKET_HISTORY_TABS)[number];

const TICKET_HISTORY_GROUP_TITLES = {
    active: "tickets.historyFilters.active",
    past: "tickets.historyFilters.past",
    other: "tickets.types.other",
} as const;
type TicketHistoryGroup = keyof typeof TICKET_HISTORY_GROUP_TITLES;
type TicketItemEntry = { type: "item"; ticket: MemberTicketSummaryResponse };
type TicketHistoryEntry =
    { type: "header"; group: TicketHistoryGroup; count: number; isFirst: boolean } | TicketItemEntry;

const ticketHistoryKeyExtractor = (entry: TicketHistoryEntry) =>
    entry.type === "header" ? `group:${entry.group}` : String(entry.ticket.id);
const getTicketHistoryItemType = (entry: TicketHistoryEntry) => entry.type;
const TICKET_HISTORY_LIST_CONTENT_STYLE = {
    paddingTop: 16,
    paddingBottom: 24,
} as const;

function TicketHistorySeparator({ leadingItem }: { leadingItem: TicketHistoryEntry }) {
    if (leadingItem.type === "header") return null;
    return <View className="h-3" />;
}

export default function TicketHistoryScreen() {
    const { t } = useTranslation();
    const reducedMotion = useReducedMotion();
    const [activeIndex, setActiveIndex] = useState(0);

    const routes = useMemo<SwipeableTabRoute[]>(
        () =>
            TICKET_HISTORY_TABS.map((key) => {
                const title = t(`tickets.historyFilters.${key}`);
                return {
                    key,
                    title,
                    accessibilityLabel: t("tickets.showTabAccessibility", {
                        label: title,
                    }),
                };
            }),
        [t],
    );

    const handleTabChange = useCallback(
        (nextIndex: number) => {
            if (nextIndex === activeIndex) {
                return;
            }
            triggerSelectionHaptic();
            setActiveIndex(nextIndex);
        },
        [activeIndex],
    );

    const handleShowAll = useCallback(() => {
        handleTabChange(0);
    }, [handleTabChange]);

    const isFocused = useIsFocused();
    const renderScene = useCallback(
        ({ route }: { route: { key: string } }) => (
            <TicketHistoryTabScene
                filter={route.key as TicketHistoryFilter}
                isActive={isFocused && route.key === TICKET_HISTORY_TABS[activeIndex]}
                onShowAll={handleShowAll}
            />
        ),
        [activeIndex, handleShowAll, isFocused],
    );

    const renderTabBar = useCallback(
        (props: TabBarProps<SwipeableTabRoute>) => <SwipeableTabBar {...props} onTabPress={handleTabChange} />,
        [handleTabChange],
    );

    return (
        <Screen scroll={false} bottomPadding={0}>
            <TabView
                animationEnabled={!reducedMotion}
                navigationState={{ index: activeIndex, routes }}
                onIndexChange={handleTabChange}
                renderScene={renderScene}
                renderTabBar={renderTabBar}
                lazy
                style={{ flex: 1 }}
            />
        </Screen>
    );
}

const TicketHistoryTabScene = memo(function TicketHistoryTabScene({
    filter,
    isActive,
    onShowAll,
}: {
    filter: TicketHistoryFilter;
    isActive: boolean;
    onShowAll: () => void;
}) {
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
    } = useMemberTickets({ history: filter === "all" ? undefined : filter }, isActive);

    const { refreshing: isPullRefreshing, onRefresh: handlePullRefresh } = usePullToRefresh(() =>
        refetch({ cancelRefetch: false }),
    );

    const entries = useMemo(() => {
        const ticketEntries = (data?.items ?? []).map<TicketItemEntry>((ticket) => ({ type: "item", ticket }));
        if (filter !== "all") {
            return ticketEntries;
        }

        const groups: Record<TicketHistoryGroup, TicketItemEntry[]> = {
            active: [],
            past: [],
            other: [],
        };
        for (const entry of ticketEntries) {
            groups[getTicketStatusGroup(entry.ticket.effectiveStatus)].push(entry);
        }

        const entries: TicketHistoryEntry[] = [];
        for (const group of ["active", "past", "other"] as const) {
            const tickets = groups[group];
            if (tickets.length === 0) continue;

            entries.push({
                type: "header",
                group,
                count: tickets.length,
                isFirst: entries.length === 0,
            });
            entries.push(...tickets);
        }
        return entries;
    }, [data?.items, filter]);

    const handleFetchNextPage = useCallback(() => {
        if (hasNextPage && !isFetching && !isPullRefreshing) {
            void fetchNextPage({ cancelRefetch: false });
        }
    }, [fetchNextPage, hasNextPage, isFetching, isPullRefreshing]);

    const handleEndReached = useCallback(() => {
        if (!isFetchNextPageError && isActive) {
            handleFetchNextPage();
        }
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

    const renderTicket: ListRenderItem<TicketHistoryEntry> = useCallback(
        ({ item }) =>
            item.type === "header" ? (
                <TicketSectionHeader
                    group={item.group}
                    count={hasNextPage ? undefined : item.count}
                    isFirst={item.isFirst}
                />
            ) : (
                <TicketHistoryCard
                    item={item.ticket}
                    todayKey={todayKey}
                    disabled={isLocked}
                    onPress={handleTicketPress}
                />
            ),
        [handleTicketPress, hasNextPage, isLocked, todayKey],
    );

    const emptyCopy =
        filter === "active"
            ? {
                  title: t("tickets.emptyActiveHistoryTitle"),
                  message: t("tickets.emptyActiveHistoryMessage"),
              }
            : filter === "past"
              ? {
                    title: t("tickets.emptyPastHistoryTitle"),
                    message: t("tickets.emptyPastHistoryMessage"),
                }
              : {
                    title: t("tickets.emptyHistoryTitle"),
                    message: t("tickets.emptyHistoryMessage"),
                };

    const cannotFinish = fetchStatus === "paused" || isError;

    if (isLoading || (!data && !cannotFinish)) {
        return <TicketHistorySkeletonList grouped={filter === "all"} />;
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

    if (entries.length === 0) {
        return (
            <StateList refreshing={isPullRefreshing} onRefresh={handlePullRefresh}>
                <EmptyState
                    title={emptyCopy.title}
                    message={emptyCopy.message}
                    actionLabel={filter === "all" ? t("common.refresh") : t("tickets.showAllTickets")}
                    actionPending={filter === "all" && (isRefetching || isPullRefreshing)}
                    onAction={filter === "all" ? handlePullRefresh : onShowAll}
                />
            </StateList>
        );
    }

    return (
        <FlashList
            data={entries}
            extraData={`${todayKey}:${isLocked}`}
            keyExtractor={ticketHistoryKeyExtractor}
            getItemType={getTicketHistoryItemType}
            renderItem={renderTicket}
            ItemSeparatorComponent={TicketHistorySeparator}
            contentContainerStyle={TICKET_HISTORY_LIST_CONTENT_STYLE}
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
});

function TicketSectionHeader({
    group,
    count,
    isFirst,
}: {
    group: TicketHistoryGroup;
    count?: number;
    isFirst: boolean;
}) {
    const { t } = useTranslation();

    return (
        <View className={cn("flex-row flex-wrap items-baseline justify-between gap-2 pb-2", !isFirst && "pt-3")}>
            <AppText
                variant="label"
                color="mutedForeground"
                accessibilityRole="header"
                className="min-w-0 flex-1"
                textStyle={{ fontWeight: "600" }}
            >
                {t(TICKET_HISTORY_GROUP_TITLES[group])}
            </AppText>
            {count !== undefined ? (
                <AppText variant="caption" color="mutedForeground" tabular>
                    {t("tickets.count", { count })}
                </AppText>
            ) : null}
        </View>
    );
}

function TicketHistorySkeletonList({ grouped }: { grouped: boolean }) {
    return (
        <View className="flex-1 gap-3 overflow-hidden pt-4">
            {Array.from({ length: 6 }, (_, index) => (
                <Fragment key={index}>
                    {grouped && (index === 0 || index === 3) ? <Skeleton className="h-4 w-24 rounded-md" /> : null}
                    <TicketHistoryCardSkeleton />
                </Fragment>
            ))}
        </View>
    );
}
