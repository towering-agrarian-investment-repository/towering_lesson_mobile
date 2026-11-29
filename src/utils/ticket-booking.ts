import type { MemberTicketSummaryResponse, TicketBookingBlockedReason } from "@/types/member-ticket";
import type { TFunction } from "i18next";

const BLOCKED_REASON_KEYS: Record<TicketBookingBlockedReason, string> = {
    RESERVATION_LIMIT_REACHED: "tickets.bookingBlockedReasons.RESERVATION_LIMIT_REACHED",
    TICKET_FULLY_USED: "tickets.bookingBlockedReasons.TICKET_FULLY_USED",
    TICKET_EXPIRED: "tickets.bookingBlockedReasons.TICKET_EXPIRED",
    TICKET_INACTIVE: "tickets.bookingBlockedReasons.TICKET_INACTIVE",
    TICKET_USAGE_INVALID: "tickets.bookingBlockedReasons.TICKET_USAGE_INVALID",
    BOOKING_NOT_SUPPORTED: "tickets.bookingBlockedReasons.BOOKING_NOT_SUPPORTED",
};

export function getTicketBookingBlockedMessage(
    ticket: Pick<MemberTicketSummaryResponse, "canStartBooking" | "bookingBlockedReason"> | undefined,
    t: TFunction,
): string | null {
    if (!ticket || ticket.canStartBooking) return null;

    const key = ticket.bookingBlockedReason ? BLOCKED_REASON_KEYS[ticket.bookingBlockedReason] : undefined;
    return t(key ?? "tickets.bookingUnavailable");
}
