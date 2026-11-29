import { ActionButton, AnimatedPressable, cn, Skeleton } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useTheme } from "@/design-system/utils/theme";
import { formatTicketTypeLabel, getTicketTypeTone } from "@/design-system/utils/ticket-type";
import type { MemberTicketSummaryResponse } from "@/types/member-ticket";
import { getTicketStatusGroup, getTicketStatusLabel, getTicketStatusTone } from "@/utils/status-tone";
import { formatTicketPausePeriod, getTicketPausePeriods } from "@/utils/ticket-pause";
import { formatDateDotted } from "@/utils/time-helper";
import { toAppTimeZoneDate } from "@/utils/timezone";
import { differenceInCalendarDays } from "date-fns/differenceInCalendarDays";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { TicketBookingNotice } from "./TicketBookingNotice";
import { TicketPausePeriods } from "./TicketPausePeriods";
import { TicketTypeIcon } from "./TicketTypeIcon";

type Props = {
    item: MemberTicketSummaryResponse;
    todayKey: string;
    disabled?: boolean;
    showBookAction?: boolean;
    hideRoutineStatus?: boolean;
    solidTypeBadge?: boolean;
    onPress: (item: MemberTicketSummaryResponse) => void;
    onBookPress?: (item: MemberTicketSummaryResponse) => void;
};

function TicketHistoryCard({
    item,
    todayKey,
    disabled = false,
    showBookAction = false,
    hideRoutineStatus = false,
    solidTypeBadge = false,
    onPress,
    onBookPress,
}: Props) {
    const { colors } = useTheme();
    const { t, i18n } = useTranslation();
    const numberFormatter = new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language);
    const ticketTone = getTicketTypeTone(item.type);
    const isInactive = getTicketStatusGroup(item.effectiveStatus) !== "active";
    const statusTone = getTicketStatusTone(item.effectiveStatus);
    const statusLabel = getTicketStatusLabel(item.effectiveStatus, t);
    const showStatus =
        statusLabel &&
        statusLabel !== "-" &&
        !(hideRoutineStatus && (item.effectiveStatus === "ACTIVE" || item.effectiveStatus === "IN_USE"));
    const dateRange = `${formatDateDotted(item.startDate)} – ${formatDateDotted(item.endDate)}`;
    const totalCount = item.totalCount ?? 0;
    const hasCountLimit = !item.isUnlimited && totalCount > 0;
    const remainingCount = Math.max(0, item.remainingCount ?? 0);
    const today = toAppTimeZoneDate(todayKey);
    const ticketEndDate = item.endDate ? toAppTimeZoneDate(item.endDate) : null;
    const pausePeriods = getTicketPausePeriods(item.pauses).filter(({ endDate }) => endDate >= todayKey);
    const daysLeft = ticketEndDate && today ? differenceInCalendarDays(ticketEndDate, today) : null;
    const showExpiry = !isInactive && daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
    const showBookButton = showBookAction && item.canStartBooking && onBookPress != null;
    const openDetails = () => onPress(item);

    return (
        <View className={cn("overflow-hidden rounded-2xl border border-border bg-card", disabled && "opacity-75")}>
            <AnimatedPressable
                disabled={disabled}
                haptic="selection"
                onPress={openDetails}
                accessibilityRole="button"
                accessibilityLabel={t("tickets.openDetailAccessibility", { name: item.name })}
                accessibilityHint={
                    pausePeriods.map((period) => formatTicketPausePeriod(period, t)).join(", ") || undefined
                }
                accessibilityState={{ disabled }}
                className="gap-2.5 p-4"
            >
                <View className="flex-row items-center justify-between gap-3">
                    {solidTypeBadge ? (
                        <View
                            className={cn(
                                "min-w-0 shrink self-start rounded-md px-2 py-1",
                                isInactive ? "bg-border" : ticketTone.badgeSolidClassName,
                            )}
                        >
                            <AppText variant="badge" color={isInactive ? "mutedForeground" : "primaryForeground"}>
                                {formatTicketTypeLabel(item.type, t) || "-"}
                            </AppText>
                        </View>
                    ) : (
                        <View className="min-w-0 flex-1 flex-row items-center gap-2">
                            <View
                                className={cn(
                                    "h-7 w-7 shrink-0 items-center justify-center rounded-md",
                                    isInactive ? "bg-muted" : ticketTone.badgeClassName,
                                )}
                            >
                                <TicketTypeIcon
                                    type={item.type}
                                    size={15}
                                    color={isInactive ? colors.mutedForeground : colors[ticketTone.color]}
                                    strokeWidth={2.2}
                                />
                            </View>
                            <AppText variant="caption" color="mutedForeground" className="min-w-0 flex-1">
                                {formatTicketTypeLabel(item.type, t) || "-"}
                            </AppText>
                        </View>
                    )}
                    {showStatus ? (
                        <View className={cn("max-w-[45%] rounded-md px-2 py-0.5", statusTone.className)}>
                            <AppText variant="badge" color={statusTone.color} align="right">
                                {statusLabel}
                            </AppText>
                        </View>
                    ) : null}
                </View>

                <AppText variant="body" numberOfLines={1}>
                    {item.name}
                </AppText>

                <View className="gap-1">
                    <AppText
                        variant="subtitle"
                        color={isInactive ? "mutedForeground" : "foreground"}
                        tabular
                        textStyle={{ fontWeight: "700" }}
                    >
                        {dateRange}
                    </AppText>
                    {showExpiry ? (
                        <AppText variant="caption" color={daysLeft <= 3 ? "danger" : "warningText"}>
                            {daysLeft === 0 ? t("tickets.expiresToday") : t("tickets.daysLeft", { count: daysLeft })}
                        </AppText>
                    ) : null}
                </View>

                {pausePeriods.length > 0 || !item.canStartBooking ? (
                    <View className="gap-1 rounded-xl bg-warning/5 px-3 py-2">
                        <TicketPausePeriods periods={pausePeriods} compact />
                        <TicketBookingNotice ticket={item} compact />
                    </View>
                ) : null}
            </AnimatedPressable>

            <View className="border-b border-dashed border-border/60" />
            <View className="flex-row items-center justify-between gap-3 bg-surface px-4 py-2">
                <AnimatedPressable
                    accessible={false}
                    disabled={disabled}
                    haptic="selection"
                    onPress={openDetails}
                    className="min-w-0 flex-1 flex-row items-center justify-between gap-2"
                >
                    {hasCountLimit ? (
                        <View className="min-w-0 flex-1 flex-row flex-wrap items-baseline gap-x-1">
                            <AppText variant="subtitle" color={isInactive ? "mutedForeground" : "foreground"} tabular>
                                {numberFormatter.format(remainingCount)}
                            </AppText>
                            <AppText variant="caption" color="mutedForeground">
                                {t("tickets.ofTotalLeft", { total: numberFormatter.format(totalCount) })}
                            </AppText>
                        </View>
                    ) : (
                        <AppText
                            variant="label"
                            color={isInactive ? "mutedForeground" : "foreground"}
                            className="min-w-0 flex-1"
                        >
                            {item.isUnlimited ? t("tickets.unlimitedUsage") : t("tickets.flexibleUsage")}
                        </AppText>
                    )}

                    {!showBookButton ? (
                        <>
                            {showBookAction && !isInactive && item.type === "LESSON_PROGRAM" ? (
                                <AppText
                                    variant="caption"
                                    color="mutedForeground"
                                    align="right"
                                    className="max-w-[40%]"
                                >
                                    {t("tickets.adminEnrollmentLabel")}
                                </AppText>
                            ) : null}
                            <ChevronRight size={16} color={colors.mutedForeground} />
                        </>
                    ) : null}
                </AnimatedPressable>

                {showBookButton ? (
                    <View className="w-24 max-w-[45%]">
                        <ActionButton
                            label={t("tickets.bookWithTicket")}
                            accessibilityLabel={`${t("tickets.bookWithTicket")} — ${item.name}`}
                            disabled={disabled}
                            haptic="impact"
                            onPress={() => onBookPress?.(item)}
                        />
                    </View>
                ) : null}
            </View>
        </View>
    );
}

export function TicketHistoryCardSkeleton({
    showBookAction = false,
    hideRoutineStatus = false,
    solidTypeBadge = false,
}: {
    showBookAction?: boolean;
    hideRoutineStatus?: boolean;
    solidTypeBadge?: boolean;
}) {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-card">
            <View className="gap-2.5 p-4">
                <View className="flex-row items-center justify-between gap-3">
                    {solidTypeBadge ? (
                        <Skeleton className="h-6 w-24 rounded-md" />
                    ) : (
                        <View className="flex-row items-center gap-2">
                            <Skeleton className="h-7 w-7 rounded-md" />
                            <Skeleton className="h-3 w-20 rounded-md" />
                        </View>
                    )}
                    {!hideRoutineStatus ? <Skeleton className="h-5 w-14 rounded-md" /> : null}
                </View>
                <Skeleton className="h-5 w-3/4 rounded-md" />
                <Skeleton className="h-5 w-3/4 rounded-md" />
            </View>
            <View className="border-b border-dashed border-border/60" />
            <View className="flex-row items-center justify-between gap-3 bg-surface px-4 py-2">
                <Skeleton className="h-5 w-24 rounded-md" />
                <Skeleton className={showBookAction ? "h-[48px] w-24 rounded-xl" : "h-4 w-4 rounded-md"} />
            </View>
        </View>
    );
}

export default memo(TicketHistoryCard);
