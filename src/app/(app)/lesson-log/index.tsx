import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { AppText } from "@/design-system/components/AppText";
import {
    AnimatedPressable,
    cn,
    EmptyState,
    ErrorState,
    ListRetryFooter,
    Screen,
    Skeleton,
    StateList,
} from "@/design-system";
import { useTheme } from "@/design-system/utils/theme";
import { getMemberLessonLogByIdQueryOptions, useMemberLessonLogs } from "@/lib/hook/useLessonLog";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import type { MemberLessonLogResponse } from "@/types/member-lesson-log";
import { formatDateForDisplay, formatMonthYear, getMonthKey } from "@/utils/time-helper";
import { APP_TIME_ZONE, toAppTimeZoneDate } from "@/utils/timezone";
import { FlashList } from "@shopify/flash-list";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import Video from "lucide-react-native/icons/video";
import { memo, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, RefreshControl, View } from "react-native";

type LessonLogListEntry =
    { kind: "header"; key: string; label: string } | { kind: "item"; item: MemberLessonLogResponse };

const lessonLogKeyExtractor = (entry: LessonLogListEntry, index: number) =>
    entry.kind === "header"
        ? `section-${entry.key}`
        : entry.item.id != null
          ? `lesson-log-${entry.item.id}`
          : `lesson-log-${index}`;
const getLessonLogItemType = (entry: LessonLogListEntry) => entry.kind;
const LESSON_LOG_LIST_CONTENT_STYLE = {
    paddingBottom: 24,
} as const;

function LessonLogScreen() {
    const { t, i18n } = useTranslation();
    const { colors } = useTheme();
    const router = useRouter();
    const queryClient = useQueryClient();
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
    } = useMemberLessonLogs();
    const { refreshing: isPullRefreshing, onRefresh: handlePullRefresh } = usePullToRefresh(() =>
        refetch({ cancelRefetch: false }),
    );

    const lessonLogs = useMemo(() => data?.items ?? [], [data]);
    const groupedLessonLogs = useMemo(() => {
        const entries: LessonLogListEntry[] = [];
        const stickyHeaderIndices: number[] = [];
        const locale = i18n.resolvedLanguage ?? i18n.language;
        let currentKey: string | null = null;

        for (const log of lessonLogs) {
            const key = getMonthKey(log.lessonDate);
            if (key && key !== currentKey) {
                stickyHeaderIndices.push(entries.length);
                entries.push({
                    kind: "header",
                    key,
                    label: formatMonthYear(log.lessonDate, locale),
                });
                currentKey = key;
            }
            entries.push({ kind: "item", item: log });
        }

        return { data: entries, stickyHeaderIndices };
    }, [i18n.language, i18n.resolvedLanguage, lessonLogs]);
    const { runWithNavigationLock } = useNavigationLock();
    const refreshControl = <RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />;
    const handleLessonLogPress = useCallback(
        (item: MemberLessonLogResponse) => {
            const lessonLogId = typeof item.id === "number" ? item.id : null;

            if (lessonLogId != null) {
                void queryClient.prefetchQuery(getMemberLessonLogByIdQueryOptions(lessonLogId));
            }

            runWithNavigationLock(() => {
                router.push({
                    pathname: "/lesson-log/[id]",
                    params: {
                        id: String(item.id),
                    },
                });
            });
        },
        [queryClient, router, runWithNavigationLock],
    );

    const renderLessonLogItem = useCallback(
        ({ item, index }: { item: LessonLogListEntry; index: number }) =>
            item.kind === "header" ? (
                <View accessibilityRole="header" className={cn("bg-background pb-2", index > 0 && "pt-5")}>
                    <AppText variant="label" color="mutedForeground">
                        {item.label}
                    </AppText>
                </View>
            ) : (
                <LessonLogRow item={item.item} onPress={handleLessonLogPress} />
            ),
        [handleLessonLogPress],
    );
    const handleFetchNextPage = useCallback(() => {
        if (hasNextPage && !isFetching) {
            void fetchNextPage({ cancelRefetch: false });
        }
    }, [fetchNextPage, hasNextPage, isFetching]);
    const handleEndReached = useCallback(() => {
        if (!isFetchNextPageError) handleFetchNextPage();
    }, [handleFetchNextPage, isFetchNextPageError]);

    return (
        <Screen scroll={false} bottomPadding={0} contentClassName="grow">
            {isLoading ? (
                <LessonLogListSkeleton />
            ) : isError && !data ? (
                <StateList refreshing={isPullRefreshing} onRefresh={handlePullRefresh}>
                    <ErrorState
                        title={t("lessonLog.failedPostsTitle")}
                        message={t("common.pullToRefreshAndTryAgain")}
                        actionLabel={isRefetching ? t("common.refreshing") : t("common.refreshTryAgain")}
                        actionPending={isRefetching || isPullRefreshing}
                        onAction={handlePullRefresh}
                    />
                </StateList>
            ) : lessonLogs.length === 0 ? (
                <StateList refreshing={isPullRefreshing} onRefresh={handlePullRefresh}>
                    <EmptyState
                        title={t("lessonLog.noPostsTitle")}
                        message={t("lessonLog.noPostsMessage")}
                        actionLabel={t("lessonLog.refresh")}
                        actionPending={isRefetching || isPullRefreshing}
                        onAction={handlePullRefresh}
                    />
                </StateList>
            ) : (
                <FlashList
                    data={groupedLessonLogs.data}
                    keyExtractor={lessonLogKeyExtractor}
                    getItemType={getLessonLogItemType}
                    stickyHeaderIndices={groupedLessonLogs.stickyHeaderIndices}
                    stickyHeaderConfig={{ hideRelatedCell: true }}
                    renderItem={renderLessonLogItem}
                    refreshControl={refreshControl}
                    contentContainerStyle={LESSON_LOG_LIST_CONTENT_STYLE}
                    contentInsetAdjustmentBehavior="automatic"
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
                                disabled={isFetching || isFetchingNextPage}
                                busy={isFetchingNextPage}
                                onRetry={handleFetchNextPage}
                            />
                        ) : undefined
                    }
                />
            )}
        </Screen>
    );
}

export default LessonLogScreen;

const LessonLogRow = memo(function LessonLogRow({
    item,
    onPress,
}: {
    item: MemberLessonLogResponse;
    onPress: (item: MemberLessonLogResponse) => void;
}) {
    const { colors } = useTheme();
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage ?? i18n.language;
    const date = toAppTimeZoneDate(item.lessonDate);
    const day = date ? new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: APP_TIME_ZONE }).format(date) : "—";
    const weekday = date
        ? new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: APP_TIME_ZONE }).format(date)
        : "—";
    const formattedLessonDate = formatDateForDisplay(item.lessonDate);
    const reservationName = item.reservation?.name?.trim();
    const coachName = item.coachName?.trim() || t("lessonLog.coachFallback");
    const hasSubmittedReview = Boolean(item.comment?.trim()) || (item.ratings ?? 0) > 0;
    const reviewLabel = hasSubmittedReview
        ? t("lessonLog.commentSubmitted")
        : item.status === "APPROVED"
          ? t("lessonLog.reviewPeriodEndedTitle")
          : t("lessonLog.leaveReview");

    return (
        <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t("lessonLog.openLessonLog", {
                coach: coachName,
                date: formattedLessonDate,
            })}
            className="min-h-16 flex-row items-start gap-3 border-b border-border/60 py-4"
            onPress={() => {
                onPress(item);
            }}
        >
            <View className="min-w-10 items-center">
                <AppText variant="h2" align="center" tabular textStyle={{ fontWeight: "700" }}>
                    {day}
                </AppText>
                <AppText variant="caption" color="mutedForeground" align="center">
                    {weekday}
                </AppText>
            </View>

            <View className="min-w-0 flex-1 gap-1.5">
                <AppText variant="subtitle" numberOfLines={2}>
                    {reservationName || coachName}
                </AppText>
                {reservationName ? (
                    <AppText variant="caption" color="mutedForeground" numberOfLines={2}>
                        {coachName}
                    </AppText>
                ) : null}

                {item.body?.trim() ? (
                    <AppText variant="subtext" color="mutedForeground" numberOfLines={2}>
                        {item.body}
                    </AppText>
                ) : null}

                <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
                    <AppText variant="caption" color={hasSubmittedReview ? "success" : "mutedForeground"}>
                        {reviewLabel}
                    </AppText>
                    {item.videoUrl?.trim() ? (
                        <View className="flex-row items-center gap-1">
                            <Video size={12} color={colors.mutedForeground} />
                            <AppText variant="caption" color="mutedForeground">
                                {t("lessonLog.videoBadge")}
                            </AppText>
                        </View>
                    ) : null}
                </View>
            </View>

            <View className="self-center">
                <ChevronRight size={16} color={colors.mutedForeground} />
            </View>
        </AnimatedPressable>
    );
});

function LessonLogListSkeleton() {
    return (
        <View>
            {Array.from({ length: 5 }, (_, index) => (
                <View key={index} className="flex-row items-start gap-3 border-b border-border/60 py-4">
                    <Skeleton className="h-12 w-10 rounded-md" />
                    <View className="flex-1 gap-2">
                        <Skeleton className="h-5 w-3/4 rounded-md" />
                        <Skeleton className="h-4 w-full rounded-md" />
                        <Skeleton className="h-3 w-24 rounded-md" />
                    </View>
                </View>
            ))}
        </View>
    );
}
