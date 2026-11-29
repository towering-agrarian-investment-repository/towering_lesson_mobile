import { AppText } from "@/design-system/components/AppText";
import { cn } from "@/design-system/utils/cn";
import { formatTicketPausePeriod, type TicketPausePeriod } from "@/utils/ticket-pause";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

export function TicketPausePeriods({
    periods,
    compact = false,
}: {
    periods: readonly TicketPausePeriod[];
    compact?: boolean;
}) {
    const { t } = useTranslation();

    if (periods.length === 0) return null;

    return (
        <View className={cn("gap-1", !compact && "rounded-xl bg-warning/5 px-3 py-2")}>
            {periods.map((period) => (
                <AppText key={period.id} variant="caption" color="warningText">
                    {formatTicketPausePeriod(period, t)}
                </AppText>
            ))}
        </View>
    );
}
