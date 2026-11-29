import { CompactEmptyState } from "@/design-system";
import { getMemberReservationDetailQueryOptions, useTodayMemberReservations } from "@/lib/hook/useReservation";
import { useNavigationLock } from "@/lib/hook/useNavigationLock";
import type { MemberReservationSummaryResponse } from "@/types/member-reservation";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import ReservationRow, { ReservationRowSkeleton } from "./ReservationRow";
import TitleSectionWithBadge from "./TitleSectionWithBadge";

function TodayReservation() {
    const { t } = useTranslation();
    const queryClient = useQueryClient();
    const router = useRouter();
    const { isLocked, runWithNavigationLock } = useNavigationLock();
    const handleReservationPress = useCallback(
        (reservation: MemberReservationSummaryResponse) => {
            void queryClient.prefetchQuery(
                getMemberReservationDetailQueryOptions(reservation.id, reservation.reservationType),
            );
            runWithNavigationLock(() => {
                router.push({
                    pathname: "/reservation/[id]",
                    params: { id: String(reservation.id), type: reservation.reservationType },
                });
            });
        },
        [queryClient, router, runWithNavigationLock],
    );

    const {
        data,
        isLoading: todayReservationsLoading,
        isError: todayReservationError,
        isFetching,
        errorUpdateCount,
        refetch,
    } = useTodayMemberReservations();
    const todayReservations = data ?? [];
    const showInitialLoading = todayReservationsLoading && errorUpdateCount === 0;
    const showLoadError = !data && (todayReservationError || errorUpdateCount > 0);

    return (
        <View className="gap-3">
            <TitleSectionWithBadge label={t("reservations.todayTitle")} length={todayReservations.length} />

            {showInitialLoading ? (
                <View>
                    <ReservationRowSkeleton />
                    <ReservationRowSkeleton />
                </View>
            ) : showLoadError ? (
                <View className="min-h-40 items-center justify-center">
                    <CompactEmptyState
                        title={t("reservations.loadError")}
                        tone="danger"
                        actionLabel={isFetching ? t("common.refreshing") : t("common.refreshTryAgain")}
                        actionPending={isFetching}
                        onAction={() => {
                            void refetch();
                        }}
                    />
                </View>
            ) : todayReservations.length === 0 ? (
                <View className="min-h-40 items-center justify-center">
                    <CompactEmptyState title={t("reservations.empty")} />
                </View>
            ) : (
                <View>
                    {todayReservations.map((reservation) => (
                        <ReservationRow
                            key={`${reservation.reservationType}:${reservation.id}`}
                            reservation={reservation}
                            showDate={false}
                            showWeekday={false}
                            disabled={isLocked}
                            onPress={handleReservationPress}
                        />
                    ))}
                </View>
            )}
        </View>
    );
}

export default TodayReservation;
