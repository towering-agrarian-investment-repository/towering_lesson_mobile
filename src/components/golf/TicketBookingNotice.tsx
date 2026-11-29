import { AppText } from "@/design-system/components/AppText";
import type { MemberTicketSummaryResponse } from "@/types/member-ticket";
import { getTicketBookingBlockedMessage } from "@/utils/ticket-booking";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

export function TicketBookingNotice({
    ticket,
    compact = false,
}: {
    ticket: MemberTicketSummaryResponse;
    compact?: boolean;
}) {
    const { t } = useTranslation();
    const message = getTicketBookingBlockedMessage(ticket, t);

    if (!message) return null;

    const text = (
        <AppText variant="caption" color="warningText">
            {compact && ticket.bookingBlockedReason === "RESERVATION_LIMIT_REACHED"
                ? t("tickets.reservationLimitReachedShort")
                : message}
        </AppText>
    );

    if (compact) return text;

    return <View className="rounded-xl bg-warning/10 px-3 py-2">{text}</View>;
}
