import { ApiResponse } from "@/lib/api-response/api-response";
import { apiClient } from "@/lib/client/api-client";
import {
    MemberReservationPageResponse,
    MemberReservationPeriod,
    MemberReservationSummaryResponse,
} from "@/types/member-reservation";

export type MemberReservationType = "all" | "bay" | "private" | "group" | "program";

type MemberReservationHistoryParams = {
    type: MemberReservationType;
    cursor?: string;
    limit?: number;
    from?: string;
    to?: string;
    period?: MemberReservationPeriod;
};

export const MEMBER_RESERVATION_CURSOR_PAGE_SIZE = 20;

export async function getMemberReservations(
    { type, cursor, limit = MEMBER_RESERVATION_CURSOR_PAGE_SIZE, from, to, period }: MemberReservationHistoryParams,
    signal?: AbortSignal,
): Promise<ApiResponse<MemberReservationPageResponse>> {
    const params = new URLSearchParams({
        type,
        limit: String(limit),
    });

    if (cursor) {
        params.set("cursor", cursor);
    }
    if (from) {
        params.set("from", from);
    }
    if (to) {
        params.set("to", to);
    }
    if (period) {
        params.set("period", period);
    }

    return apiClient(`/member/reservations?${params.toString()}`, {
        method: "GET",
        signal,
    });
}

export async function getMemberReservationsByDate(
    date: string,
    signal?: AbortSignal,
): Promise<ApiResponse<MemberReservationSummaryResponse[]>> {
    const params = new URLSearchParams({ date });

    return apiClient(`/member/reservations/by-date?${params.toString()}`, {
        method: "GET",
        signal,
    });
}

export async function getTodayMemberReservations(
    signal?: AbortSignal,
): Promise<ApiResponse<MemberReservationSummaryResponse[]>> {
    return apiClient("/member/reservations/today", {
        method: "GET",
        signal,
    });
}
