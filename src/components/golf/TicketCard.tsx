import { AnimatedPressable, cn, Skeleton } from "@/design-system";
import { AppText } from "@/design-system/components/AppText";
import { useTheme } from "@/design-system/utils/theme";
import { formatTicketTypeLabel, getTicketTypeTone, isBookableTicketType } from "@/design-system/utils/ticket-type";
import type { MemberTicketSummaryResponse } from "@/types/member-ticket";
import { getTicketStatusGroup } from "@/utils/status-tone";
import { formatTicketPausePeriod, getTicketPausePeriods } from "@/utils/ticket-pause";
import { formatDateDotted } from "@/utils/time-helper";
import { toAppTimeZoneDate } from "@/utils/timezone";
import { differenceInCalendarDays } from "date-fns/differenceInCalendarDays";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { TicketPausePeriods } from "./TicketPausePeriods";
import { TicketBookingNotice } from "./TicketBookingNotice";

type Props = {
    item: MemberTicketSummaryResponse;
    todayKey: string;
    disabled?: boolean;
    onPress?: (item: MemberTicketSummaryResponse) => void;
};

function TicketCard({ item, todayKey, disabled = false, onPress }: Props) {
    const { colors } = useTheme();
    const { t, i18n } = useTranslation();
    const numberFormatter = new Intl.NumberFormat(i18n.resolvedLanguage ?? i18n.language);
    const effectiveStatus = item.effectiveStatus;
    const isRefunded = effectiveStatus === "REFUNDED";
    const isFullyUsed = effectiveStatus === "FULLY_USED";
    const isInactive = getTicketStatusGroup(effectiveStatus) !== "active";
    const ticketTone = getTicketTypeTone(item.type);
    const isPressDisabled = disabled || isInactive || (isBookableTicketType(item.type) && !item.canStartBooking);

    const badgeLabel = formatTicketTypeLabel(item.type, t) || "-";
    const totalCount = item.totalCount ?? 0;
    const hasCountLimit = !item.isUnlimited && totalCount > 0;
    const remainingCount = Math.max(0, item.remainingCount ?? 0);
    const dateRange = `${formatDateDotted(item.startDate)} – ${formatDateDotted(item.endDate)}`;
    const today = toAppTimeZoneDate(todayKey);
    const ticketEndDate = item.endDate ? toAppTimeZoneDate(item.endDate) : null;
    const daysLeft = ticketEndDate && today ? differenceInCalendarDays(ticketEndDate, today) : null;
    const showExpiry = !isInactive && daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;
    const pausePeriods = getTicketPausePeriods(item.pauses).filter(({ endDate }) => endDate >= todayKey);
    const inactiveBadgeLabel = isRefunded
        ? t("tickets.statuses.refunded")
        : isFullyUsed
          ? t("tickets.limitReachedBadge")
          : null;
    const accessibilityStatus = isRefunded
        ? inactiveBadgeLabel
        : isFullyUsed
          ? t("tickets.limitReached")
          : item.type === "LESSON_PROGRAM"
            ? t("tickets.adminEnrollmentLabel")
            : null;

    return (
        <AnimatedPressable
            disabled={isPressDisabled}
            haptic={isPressDisabled ? false : "selection"}
            onPress={() => {
                if (isPressDisabled) {
                    return;
                }
                onPress?.(item);
            }}
            accessibilityRole="button"
            accessibilityLabel={accessibilityStatus ? `${item.name}, ${accessibilityStatus}` : item.name}
            accessibilityHint={pausePeriods.map((period) => formatTicketPausePeriod(period, t)).join(", ") || undefined}
            accessibilityState={{ disabled: isPressDisabled }}
            className={cn(
                "w-full overflow-hidden rounded-2xl border border-border bg-card",
                isPressDisabled && "opacity-75",
            )}
        >
            <View className="gap-2.5 p-4">
                <View className="flex-row items-center justify-between gap-3">
                    <View
                        className={cn(
                            "min-w-0 shrink self-start rounded-md px-2 py-1",
                            !isInactive && ticketTone.badgeSolidClassName,
                            isInactive && "bg-border",
                        )}
                    >
                        <AppText variant="badge" color={isInactive ? "mutedForeground" : "primaryForeground"}>
                            {badgeLabel}
                        </AppText>
                    </View>

                    {inactiveBadgeLabel ? (
                        <View className="min-w-0 shrink rounded-md bg-card px-2 py-1">
                            <AppText
                                variant="badge"
                                color={isRefunded ? "mutedForeground" : "warning"}
                                align="right"
                                numberOfLines={2}
                            >
                                {inactiveBadgeLabel}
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
            </View>

            <View className="border-b border-dashed border-border/60" />
            <View className="flex-row items-center justify-between gap-3 bg-surface px-4 py-2">
                <View className="min-w-0 flex-1 gap-1">
                    {hasCountLimit ? (
                        <View className="flex-row flex-wrap items-baseline gap-x-1">
                            <AppText variant="subtitle" color={isInactive ? "mutedForeground" : "foreground"} tabular>
                                {numberFormatter.format(remainingCount)}
                            </AppText>
                            <AppText variant="caption" color="mutedForeground">
                                {t("tickets.ofTotalLeft", { total: numberFormatter.format(totalCount) })}
                            </AppText>
                        </View>
                    ) : (
                        <AppText variant="label" color={isInactive ? "mutedForeground" : "foreground"}>
                            {item.isUnlimited ? t("tickets.unlimitedUsage") : t("tickets.flexibleUsage")}
                        </AppText>
                    )}
                    {!item.isUnlimited && item.onlyOnePerDay ? (
                        <AppText variant="caption" color="mutedForeground">
                            {t("tickets.useOncePerDay")}
                        </AppText>
                    ) : null}
                </View>
                {item.type === "LESSON_PROGRAM" ? (
                    <AppText variant="caption" color="mutedForeground" align="right" className="max-w-[40%]">
                        {t("tickets.adminEnrollmentLabel")}
                    </AppText>
                ) : (
                    <ChevronRight size={16} color={colors.mutedForeground} />
                )}
            </View>
        </AnimatedPressable>
    );
}

export function TicketCardSkeleton() {
    return (
        <View
            className="w-full overflow-hidden rounded-2xl border border-border bg-card"
            accessibilityRole="progressbar"
        >
            <View className="gap-2.5 p-4">
                <Skeleton className="h-6 w-24 rounded-md" />
                <Skeleton className="h-5 w-3/4 rounded-md" />
                <Skeleton className="h-5 w-3/4 rounded-md" />
            </View>
            <View className="border-b border-dashed border-border/60" />
            <View className="flex-row items-center justify-between gap-3 bg-surface px-4 py-2">
                <Skeleton className="h-5 w-24 rounded-md" />
                <Skeleton className="h-4 w-4 rounded-md" />
            </View>
        </View>
    );
}

export default memo(TicketCard);
