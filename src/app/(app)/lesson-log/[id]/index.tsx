import { usePullToRefresh } from "@/lib/hook/usePullToRefresh";
import { AppText } from "@/design-system/components/AppText";
import { ActionButton, AnimatedPressable, EmptyState, ErrorState, ListRow, Screen, Skeleton } from "@/design-system";
import { useTheme } from "@/design-system/utils/theme";
import { useMemberLessonLogById } from "@/lib/hook/useLessonLog";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import { getMemberReservationDetailQueryOptions } from "@/lib/hook/useReservation";
import { formatDateForDisplay } from "@/utils/time-helper";
import { useQueryClient } from "@tanstack/react-query";
import { useEvent } from "expo";
import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import Play from "lucide-react-native/icons/play";
import Star from "lucide-react-native/icons/star";
import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RefreshControl, View } from "react-native";

type LessonLogParams = {
    id: string;
};

function LessonVideo({ videoUrl }: { videoUrl: string }) {
    const [playRequested, setPlayRequested] = useState(false);
    const savedPositionRef = useRef(0);
    const { colors } = useTheme();
    const { t } = useTranslation();

    const handleDeactivate = useCallback((position: number) => {
        if (Number.isFinite(position) && position >= 0) {
            savedPositionRef.current = position;
        }
        setPlayRequested(false);
    }, []);

    const getInitialPosition = useCallback(() => savedPositionRef.current, []);

    if (!playRequested) {
        return (
            <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={t("common.playVideo")}
                className="aspect-video items-center justify-center overflow-hidden rounded-2xl bg-media-background"
                onPress={() => setPlayRequested(true)}
            >
                <View className="h-14 w-14 items-center justify-center rounded-full bg-scrim-control">
                    <Play size={26} color={colors.mediaForeground} fill={colors.mediaForeground} />
                </View>
            </AnimatedPressable>
        );
    }

    return (
        <LessonVideoPlayer
            videoUrl={videoUrl}
            getInitialPosition={getInitialPosition}
            onDeactivate={handleDeactivate}
        />
    );
}

function LessonVideoPlayer({
    videoUrl,
    getInitialPosition,
    onDeactivate,
}: {
    videoUrl: string;
    getInitialPosition: () => number;
    onDeactivate: (position: number) => void;
}) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const player = useVideoPlayer(videoUrl, (videoPlayer) => {
        videoPlayer.loop = false;
        const initialPosition = getInitialPosition();
        if (initialPosition > 0) {
            videoPlayer.currentTime = initialPosition;
        }
        videoPlayer.play();
    });

    useFocusEffect(
        useCallback(() => {
            return () => {
                let currentTime = Number.NaN;
                try {
                    currentTime = player.currentTime;
                    const duration = player.duration;
                    if (duration > 0 && currentTime >= duration) currentTime = 0;
                    player.pause();
                } catch {
                    // Player may already be released on unmount.
                }
                onDeactivate(currentTime);
            };
        }, [onDeactivate, player]),
    );

    const { status } = useEvent(player, "statusChange", {
        status: player.status,
    });

    return (
        <View className="overflow-hidden rounded-2xl bg-surface">
            <VideoView
                player={player}
                nativeControls
                fullscreenOptions={{ enable: true }}
                contentFit="contain"
                style={{
                    width: "100%",
                    aspectRatio: 16 / 9,
                    backgroundColor: colors.mediaBackground,
                }}
            />

            {status === "error" ? (
                <View className="px-4 py-3">
                    <AppText variant="subtext" color="danger">
                        {t("lessonLog.videoLoadFailed")}
                    </AppText>
                </View>
            ) : null}
        </View>
    );
}

function LessonLogDetailsScreen() {
    const { colors } = useTheme();
    const { t } = useTranslation();
    const { id } = useLocalSearchParams<LessonLogParams>();
    const router = useRouter();
    const navigation = useNavigation();
    const queryClient = useQueryClient();
    const { isLocked, runWithNavigationLock } = useNavigationLock();

    const { data: lessonLogResponse, isLoading, isError, refetch, isRefetching } = useMemberLessonLogById(Number(id));
    const { refreshing: isPullRefreshing, onRefresh: handlePullRefresh } = usePullToRefresh(() =>
        refetch({ cancelRefetch: false }),
    );

    const lessonLog = lessonLogResponse?.data;
    const videoUrl = lessonLog?.videoUrl?.trim() || null;

    if (isLoading) {
        return (
            <Screen contentClassName="gap-6">
                <View className="gap-2">
                    <Skeleton className="h-6 w-2/3 rounded-md" />
                    <Skeleton className="h-4 w-1/2 rounded-md" />
                </View>
                <Skeleton className="aspect-video w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-28 w-full rounded-2xl" />
            </Screen>
        );
    }

    if (isError && !lessonLogResponse) {
        return (
            <Screen
                contentClassName="grow"
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            >
                <ErrorState
                    title={t("lessonLog.failedPostTitle")}
                    message={t("common.pullToRefreshAndTryAgain")}
                    actionLabel={isRefetching ? t("common.refreshing") : t("common.refreshTryAgain")}
                    actionPending={isRefetching || isPullRefreshing}
                    onAction={handlePullRefresh}
                />
            </Screen>
        );
    }

    if (!lessonLog) {
        return (
            <Screen
                contentClassName="grow"
                refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            >
                <EmptyState title={t("lessonLog.postNotAvailableTitle")} message={t("lessonLog.postNotFoundMessage")} />
            </Screen>
        );
    }

    const canReview = lessonLog.status !== "APPROVED";
    const hasSubmittedReview = Boolean(lessonLog.comment?.trim()) || (lessonLog.ratings ?? 0) > 0;
    const reservationName = lessonLog.reservation?.name?.trim();
    const coachName = lessonLog.coachName?.trim() || t("lessonLog.coachFallback");

    return (
        <Screen
            contentClassName="grow gap-6"
            refreshControl={<RefreshControl refreshing={isPullRefreshing} onRefresh={handlePullRefresh} />}
            footer={
                canReview ? (
                    <ActionButton
                        label={hasSubmittedReview ? t("lessonLog.editReview") : t("lessonLog.leaveReview")}
                        disabled={isLocked}
                        haptic="selection"
                        onPress={() => {
                            runWithNavigationLock(() => {
                                router.push({
                                    pathname: "/lesson-log/[id]/comment",
                                    params: {
                                        id: String(lessonLog.id),
                                    },
                                });
                            });
                        }}
                    />
                ) : null
            }
        >
            <View className="gap-1">
                <AppText variant="h3">{reservationName || coachName}</AppText>
                <AppText variant="subtext" color="mutedForeground">
                    {[reservationName ? coachName : null, formatDateForDisplay(lessonLog.lessonDate)]
                        .filter(Boolean)
                        .join(" · ")}
                </AppText>
            </View>

            {videoUrl ? <LessonVideo key={videoUrl} videoUrl={videoUrl} /> : null}

            <View className="gap-3">
                <AppText variant="subtitle">{t("lessonLog.proCommentLabel")}</AppText>
                <AppText variant="body" color={lessonLog.body?.trim() ? "foreground" : "mutedForeground"} selectable>
                    {lessonLog.body?.trim() || t("lessonLog.noProComment")}
                </AppText>
            </View>

            <View className="gap-3 rounded-2xl bg-surface p-4">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                    <AppText variant="subtitle">{t("lessonLog.yourReviewLabel")}</AppText>
                    {hasSubmittedReview ? (
                        <AppText variant="caption" color="success">
                            {t("lessonLog.commentSubmitted")}
                        </AppText>
                    ) : null}
                </View>

                {(lessonLog.ratings ?? 0) > 0 ? (
                    <View className="flex-row flex-wrap items-center gap-2">
                        {Array.from({ length: 5 }, (_, index) => (
                            <Star
                                key={index}
                                size={20}
                                fill={index < lessonLog.ratings! ? colors.warning : "transparent"}
                                color={index < lessonLog.ratings! ? colors.warning : colors.border}
                                strokeWidth={1.8}
                            />
                        ))}
                        <AppText variant="subtext" color="mutedForeground" tabular>
                            {`${lessonLog.ratings}/5`}
                        </AppText>
                    </View>
                ) : null}

                {lessonLog.comment?.trim() ? (
                    <AppText variant="body" selectable>
                        {lessonLog.comment}
                    </AppText>
                ) : (
                    <AppText variant="body" color="mutedForeground">
                        {hasSubmittedReview
                            ? t("lessonLog.reviewSubmittedMessage")
                            : canReview
                              ? t("lessonLog.canLeaveReviewMessage")
                              : t("lessonLog.reviewPeriodEndedMessage")}
                    </AppText>
                )}
            </View>

            {lessonLog.reservation?.id ? (
                <View className="gap-2">
                    <AppText variant="subtitle">{t("lessonLog.relatedReservationLabel")}</AppText>

                    <ListRow
                        className="rounded-none border-0 bg-transparent px-0 py-3"
                        leading={
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                                <CalendarDays size={19} color={colors.primary} strokeWidth={2.2} />
                            </View>
                        }
                        title={
                            lessonLog.reservation.name?.trim() ||
                            t("reservations.reservationFallbackWithId", { id: lessonLog.reservation.id })
                        }
                        subtitle={t("lessonLog.viewReservationDetails")}
                        disabled={isLocked}
                        onPressIn={() => {
                            void queryClient.prefetchQuery(
                                getMemberReservationDetailQueryOptions(lessonLog.reservation!.id, "lesson"),
                            );
                        }}
                        onPress={() => {
                            const targetId = String(lessonLog.reservation!.id);
                            runWithNavigationLock(() => {
                                const routes = navigation.getState()?.routes ?? [];
                                const previousRoute = routes.length >= 2 ? routes[routes.length - 2] : undefined;
                                const previousParams = previousRoute?.params as
                                    { id?: string | number; type?: string } | undefined;
                                if (
                                    previousRoute?.name === "reservation/[id]" &&
                                    String(previousParams?.id) === targetId &&
                                    (!previousParams?.type || previousParams.type === "lesson")
                                ) {
                                    router.back();
                                    return;
                                }

                                router.push({
                                    pathname: "/reservation/[id]",
                                    params: {
                                        id: targetId,
                                        type: "lesson",
                                    },
                                });
                            });
                        }}
                    />
                </View>
            ) : null}
        </Screen>
    );
}

export default LessonLogDetailsScreen;
