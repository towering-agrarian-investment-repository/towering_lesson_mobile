import { AnimatedPressable, Skeleton } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useTheme } from "@/design-system/utils/theme";
import type { MemberReservationSummaryResponse } from "@/types/member-reservation";
import { getReservationStatusColor, getReservationStatusLabel } from "@/utils/status-tone";
import { formatTicketTypeLabel } from "@/design-system/utils/ticket-type";
import { formatDateWeekdayYear, formatTimeRange } from "@/utils/time-helper";
import { APP_TIME_ZONE, toAppTimeZoneDate } from "@/utils/timezone";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
function ReservationRow({
    reservation,
    disabled = false,
    onPress,
    showDate = true,
    showWeekday = true,
    titleClassName,
}: {
    reservation: MemberReservationSummaryResponse;
    disabled?: boolean;
    onPress: (reservation: MemberReservationSummaryResponse) => void;
    /** Hide the leading date column when the list renders date group headers. */
    showDate?: boolean;
    showWeekday?: boolean;
    titleClassName?: string;
}) {
    const { t, i18n } = useTranslation();
    const { colors } = useTheme();
    const locale = i18n.resolvedLanguage ?? i18n.language;
    const date = toAppTimeZoneDate(reservation.startTime);
    const month = date
        ? new Intl.DateTimeFormat(locale, { month: "short", timeZone: APP_TIME_ZONE }).format(date)
        : "—";
    const day = date ? new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: APP_TIME_ZONE }).format(date) : "—";
    const weekday = date
        ? new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: APP_TIME_ZONE }).format(date)
        : "—";
    const title =
        reservation.bayName ??
        reservation.lessonAvailabilityName ??
        reservation.lessonProgramGroupName ??
        reservation.lessonProgramName ??
        formatTicketTypeLabel(reservation.ticketType, t);
    const status = getReservationStatusLabel(reservation.reservationStatus, t);
    const timeRange = formatTimeRange(reservation.startTime, reservation.endTime);

    return (
        <AnimatedPressable
            haptic="selection"
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${formatDateWeekdayYear(reservation.startTime)}, ${timeRange}, ${status}`}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => onPress(reservation)}
            className="min-h-16 flex-row items-center gap-3 border-b border-border/60 py-3"
        >
            {showDate ? (
                <View className="min-w-10 items-center">
                    <AppText variant="caption" color="mutedForeground" align="center" className="uppercase">
                        {month}
                    </AppText>
                    <AppText variant="h2" align="center" tabular textStyle={{ fontWeight: "700" }}>
                        {day}
                    </AppText>
                </View>
            ) : null}
            <View className="min-w-0 flex-1 gap-0.5">
                <AppText
                    variant="subtext"
                    numberOfLines={2}
                    className={titleClassName}
                    textStyle={{ fontWeight: "700" }}
                >
                    {title}
                </AppText>
                <AppText variant="caption" color="mutedForeground">
                    {`${showWeekday ? `${weekday} · ` : ""}${timeRange}`}
                </AppText>
            </View>
            {status ? (
                <AppText
                    variant="caption"
                    align="right"
                    textStyle={{ color: getReservationStatusColor(colors, reservation.reservationStatus) }}
                    style={{ maxWidth: "32%" }}
                >
                    {status}
                </AppText>
            ) : null}
            <ChevronRight size={16} color={colors.mutedForeground} />
        </AnimatedPressable>
    );
}

export function ReservationRowSkeleton() {
    return (
        <View className="flex-row items-center gap-4 py-4">
            <Skeleton className="h-10 w-10 rounded-md" />
            <View className="flex-1 gap-1.5">
                <Skeleton className="h-4 w-24 rounded-md" />
                <Skeleton className="h-3 w-40 rounded-md" />
            </View>
            <Skeleton className="h-3 w-16 rounded-md" />
        </View>
    );
}

export default memo(ReservationRow);
