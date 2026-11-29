import { AppText } from "@/design-system/components/AppText";
import { cn } from "@/design-system/utils/cn";
import type { ThemeColors } from "@/design-system/utils/theme";
import { formatCalendarMonthTitle, type CalendarLocaleData } from "@/lib/calendar-locale";
import { isTicketDatePaused, type TicketPausePeriod } from "@/utils/ticket-pause";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { memo, useMemo } from "react";
import { Pressable, View } from "react-native";
import { offsetMonth, padDatePart, parseMonth } from "./calendar-month";

const DAYS_PER_WEEK = 7;
const ARROW_HIT_SLOP = { top: 20, right: 20, bottom: 20, left: 20 };

function buildMonthWeeks(year: number, month: number): (number | null)[][] {
    const firstWeekday = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const weekCount = Math.ceil((firstWeekday + daysInMonth) / DAYS_PER_WEEK);
    const weeks: (number | null)[][] = [];

    for (let weekIndex = 0; weekIndex < weekCount; weekIndex++) {
        const week: (number | null)[] = [];
        for (let dayIndex = 0; dayIndex < DAYS_PER_WEEK; dayIndex++) {
            const day = weekIndex * DAYS_PER_WEEK + dayIndex - firstWeekday + 1;
            week.push(day >= 1 && day <= daysInMonth ? day : null);
        }
        weeks.push(week);
    }

    return weeks;
}

type DayCellLabels = {
    paused: string;
    available: string;
    unavailable: string;
    today: string;
};

type DayCellProps = {
    dateString: string;
    day: number;
    today: string;
    dateLabel: string;
    labels: DayCellLabels;
    colors: ThemeColors;
    isAvailabilityKnown: boolean;
    isAvailable: boolean;
    isPaused: boolean;
    isSelected: boolean;
    onPress: (dateString: string) => void;
};

const DayCell = memo(function DayCell({
    dateString,
    day,
    today,
    dateLabel,
    labels,
    colors,
    isAvailabilityKnown,
    isAvailable,
    isPaused,
    isSelected,
    onPress,
}: DayCellProps) {
    const isPast = dateString < today;
    const isToday = dateString === today;
    const isDisabled = isPast || isPaused || !isAvailabilityKnown;
    const isAvailableFuture = isAvailable && !isPast && !isPaused;
    const statusLabel = isPaused
        ? `, ${labels.paused}`
        : isAvailabilityKnown || isPast
          ? `, ${isAvailableFuture ? labels.available : labels.unavailable}`
          : "";

    const textColor = isPaused
        ? colors.warning
        : isSelected
          ? colors.primary
          : isToday
            ? colors.success
            : isAvailableFuture
              ? colors.primary
              : colors.mutedForeground;

    const textOpacity =
        isPaused || isSelected || isToday || isAvailableFuture ? 1 : isPast ? 0.35 : isAvailabilityKnown ? 0.7 : 0.5;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${dateLabel}${statusLabel}${isToday ? ` (${labels.today})` : ""}`}
            accessibilityState={{ disabled: isDisabled, selected: isSelected }}
            disabled={isDisabled}
            hitSlop={4}
            onPress={() => onPress(dateString)}
            className="h-11 w-11 items-center justify-center"
            style={({ pressed }) => (pressed ? { opacity: 0.7 } : undefined)}
        >
            <View
                className={cn(
                    "h-11 w-11 items-center justify-center overflow-hidden rounded-full",
                    isPaused
                        ? "bg-warning/10"
                        : isSelected
                          ? "border-2 border-primary bg-primary/15"
                          : isToday
                            ? isAvailableFuture
                                ? "bg-success/15"
                                : "border border-success"
                            : isAvailableFuture
                              ? "bg-primary/10"
                              : undefined,
                )}
            >
                <AppText
                    variant="body"
                    align="center"
                    tabular
                    wrap={false}
                    maxFontSizeMultiplier={1.35}
                    style={{ opacity: textOpacity }}
                    textStyle={{
                        color: textColor,
                        ...(isToday || isAvailableFuture || isSelected ? { fontWeight: "700" as const } : null),
                    }}
                >
                    {String(day)}
                </AppText>

                {isAvailableFuture ? (
                    <View
                        className={cn("absolute bottom-1 h-1 w-1 rounded-full", isToday ? "bg-success" : "bg-primary")}
                    />
                ) : null}
            </View>
        </Pressable>
    );
});

type CalendarMonthPageProps = {
    monthStart: string;
    index: number;
    width: number;
    minHeight: number;
    locale: CalendarLocaleData;
    today: string;
    dayCellLabels: DayCellLabels;
    getDateLabel: (dateString: string) => string;
    colors: ThemeColors;
    isAvailabilityKnown: boolean;
    availableDates: Set<string>;
    pausePeriods: TicketPausePeriod[];
    selectedDate: string | null;
    onPressArrow: (targetIndex: number) => void;
    onDayPress: (dateString: string) => void;
};

export const CalendarMonthPage = memo(function CalendarMonthPage({
    monthStart,
    index,
    width,
    minHeight,
    locale,
    today,
    dayCellLabels,
    getDateLabel,
    colors,
    isAvailabilityKnown,
    availableDates,
    pausePeriods,
    selectedDate,
    onPressArrow,
    onDayPress,
}: CalendarMonthPageProps) {
    const current = parseMonth(monthStart);
    const monthPrefix = `${current.year}-${padDatePart(current.month)}-`;
    const weeks = useMemo(() => buildMonthWeeks(current.year, current.month), [current.month, current.year]);
    const monthTitle = formatCalendarMonthTitle(current.year, current.month, locale);
    const prevMonth = offsetMonth(current, -1);
    const nextMonth = offsetMonth(current, 1);
    const disableArrowLeft = index === 0;

    return (
        <View className="bg-card px-[5px]" style={{ width, minHeight }}>
            <View>
                <View className="mt-[6px] flex-row items-center justify-between px-[10px]">
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={formatCalendarMonthTitle(prevMonth.year, prevMonth.month, locale)}
                        accessibilityState={{ disabled: disableArrowLeft }}
                        disabled={disableArrowLeft}
                        hitSlop={ARROW_HIT_SLOP}
                        onPress={() => onPressArrow(index - 1)}
                        className={cn("p-[10px]", !disableArrowLeft && "active:opacity-50")}
                    >
                        <ChevronLeft size={20} color={disableArrowLeft ? colors.mutedForeground : colors.primary} />
                    </Pressable>

                    <AppText
                        variant="subtitle"
                        color="foreground"
                        accessibilityRole="header"
                        align="center"
                        wrap={false}
                        maxFontSizeMultiplier={1.35}
                        className="m-[10px]"
                        textStyle={{ fontWeight: "700" }}
                    >
                        {monthTitle}
                    </AppText>

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={formatCalendarMonthTitle(nextMonth.year, nextMonth.month, locale)}
                        hitSlop={ARROW_HIT_SLOP}
                        onPress={() => onPressArrow(index + 1)}
                        className="p-[10px] active:opacity-50"
                    >
                        <ChevronRight size={20} color={colors.primary} />
                    </Pressable>
                </View>

                <View importantForAccessibility="no-hide-descendants" className="mt-[7px] flex-row justify-around">
                    {locale.dayNamesShort.map((dayName, dayIndex) => (
                        <AppText
                            key={dayIndex}
                            variant="subtext"
                            color="mutedForeground"
                            align="center"
                            numberOfLines={1}
                            maxFontSizeMultiplier={1.35}
                            className="mt-[2px] mb-[7px] min-w-[32px]"
                            textStyle={{ fontWeight: "600" }}
                        >
                            {dayName}
                        </AppText>
                    ))}
                </View>
            </View>

            <View className="bg-card">
                {weeks.map((week, weekIndex) => (
                    <View key={weekIndex} className="my-[6px] flex-row justify-between">
                        {week.map((day, dayIndex) => {
                            if (day === null) {
                                return <View key={dayIndex} className="flex-1" />;
                            }

                            const dateString = `${monthPrefix}${padDatePart(day)}`;
                            const isAvailable = availableDates.has(dateString);
                            const isPaused = !isAvailable && isTicketDatePaused(pausePeriods, dateString);

                            return (
                                <View key={dayIndex} className="flex-1 items-center">
                                    <DayCell
                                        dateString={dateString}
                                        day={day}
                                        today={today}
                                        dateLabel={getDateLabel(dateString)}
                                        labels={dayCellLabels}
                                        colors={colors}
                                        isAvailabilityKnown={isAvailabilityKnown}
                                        isAvailable={isAvailable}
                                        isPaused={isPaused}
                                        isSelected={!isPaused && selectedDate === dateString}
                                        onPress={onDayPress}
                                    />
                                </View>
                            );
                        })}
                    </View>
                ))}
            </View>
        </View>
    );
});
