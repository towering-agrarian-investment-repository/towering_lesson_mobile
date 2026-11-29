const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");
const query = require("@tanstack/react-query");

function load(relativePath, mocks) {
    const filename = path.resolve(__dirname, "../../src", relativePath);
    const exports = {};
    vm.runInNewContext(
        ts.transpileModule(fs.readFileSync(filename, "utf8"), {
            compilerOptions: { module: ts.ModuleKind.CommonJS },
        }).outputText,
        {
            exports,
            URLSearchParams,
            require(id) {
                if (id in mocks) return mocks[id];
                throw new Error(`Missing test dependency: ${id}`);
            },
        },
        { filename },
    );
    return exports;
}

function reservations(request) {
    const service = load("service/reservation.service.ts", { "@/lib/client/api-client": { apiClient: request } });
    const hooks = load("lib/hook/useReservation.ts", {
        "@/service/reservation.service": service,
        "@/service/member-bay-reservation.service": {},
        "@/service/member-lesson-reservation.service": {},
        "@tanstack/react-query": { ...query, useInfiniteQuery: (options) => options },
        "../api-response/api-response": {},
    });
    return { service, hooks };
}

test("reservation requests send period and preserve cursor, category, legacy dates, and cancellation", async () => {
    const calls = [];
    const { service } = reservations(async (endpoint, options) => {
        calls.push({ url: new URL(endpoint, "https://example.invalid"), options });
    });
    const signal = new AbortController().signal;
    for (const period of ["all", "upcoming", "past"]) {
        await service.getMemberReservations({ type: "bay", period, cursor: "cursor+1=", limit: 10 }, signal);
    }
    await service.getMemberReservations({ type: "group", from: "2026-11-01", to: "2026-11-30" });
    for (const [index, period] of ["all", "upcoming", "past"].entries()) {
        const { url, options } = calls[index];
        assert.equal(url.pathname, "/member/reservations");
        assert.equal(url.searchParams.get("period"), period);
        assert.equal(url.searchParams.get("type"), "bay");
        assert.equal(url.searchParams.get("limit"), "10");
        assert.equal(url.searchParams.get("cursor"), "cursor+1=");
        assert.equal(url.searchParams.has("from"), false);
        assert.equal(url.searchParams.has("to"), false);
        assert.equal(options.method, "GET");
        assert.equal(options.signal, signal);
    }
    assert.equal(calls[3].url.searchParams.has("period"), false);
    assert.equal(calls[3].url.searchParams.get("from"), "2026-11-01");
    assert.equal(calls[3].url.searchParams.get("to"), "2026-11-30");
});

test("reservation pagination preserves server order, statuses, and totals with isolated period caches", async () => {
    const calls = [];
    const futureCancelled = {
        id: 7,
        reservationType: "lesson",
        reservationStatus: "CANCELLED",
        startTime: "2026-12-01T09:00:00+07:00",
    };
    const expiredReserved = {
        id: 7,
        reservationType: "bay",
        reservationStatus: "RESERVED",
        startTime: "2026-11-29T08:00:00+07:00",
    };
    const ongoing = { id: 8, reservationType: "bay", reservationStatus: "CHECKED_IN" };
    const counts = { upcoming: 1, past: 43 };
    const { hooks } = reservations(async (endpoint) => {
        const url = new URL(endpoint, "https://example.invalid");
        calls.push(url);
        const past = url.searchParams.get("period") === "past";
        const all = url.searchParams.get("period") === "all";
        const nextPage = url.searchParams.has("cursor");
        return {
            data: {
                items: all
                    ? nextPage
                        ? [expiredReserved]
                        : [ongoing, futureCancelled]
                    : past
                      ? [nextPage ? expiredReserved : futureCancelled]
                      : [ongoing],
                hasMore: (past || all) && !nextPage,
                nextCursor: (past || all) && !nextPage ? "page+2=" : null,
                counts,
            },
        };
    });
    const past = hooks.useMemberReservations("all", "past");
    const upcoming = hooks.useMemberReservations("all", "upcoming");
    const bay = hooks.useMemberReservations("bay", "past");
    const allPeriods = hooks.useMemberReservations("all", "all");
    const noPeriod = hooks.useMemberReservations("all");
    const client = new query.QueryClient();
    try {
        const firstPage = await client.fetchInfiniteQuery(past);
        assert.equal(calls.length, 1, "Initial load does not scan history");
        assert.equal(past.select(firstPage).counts.past, 43, "Totals come from the server, not loaded rows");
        const pages = await client.fetchInfiniteQuery({ ...past, staleTime: 0, pages: 2 });
        const selected = past.select(pages);
        assert.deepEqual(Array.from(selected.items), [futureCancelled, expiredReserved]);
        assert.equal(selected.counts, counts);
        assert.equal(calls.at(-1).searchParams.get("cursor"), "page+2=");
        await client.fetchInfiniteQuery(upcoming);
        assert.equal(upcoming.select(client.getQueryData(upcoming.queryKey)).items[0], ongoing);
        assert.equal(past.select(client.getQueryData(past.queryKey)).items[0], futureCancelled);
        assert.equal(past.placeholderData(pages, { queryKey: upcoming.queryKey }), undefined);
        assert.equal(past.placeholderData(pages, { queryKey: bay.queryKey }), undefined);
        assert.equal(past.placeholderData(pages, { queryKey: allPeriods.queryKey }), undefined);
        assert.equal(allPeriods.placeholderData(pages, { queryKey: noPeriod.queryKey }), undefined);
        assert.equal(past.placeholderData(pages, { queryKey: past.queryKey }), pages);
        assert.equal(past.select({ pages: [{ data: { items: [] } }] }).counts, undefined);
        const combined = await client.fetchInfiniteQuery({ ...allPeriods, pages: 2 });
        assert.deepEqual(Array.from(allPeriods.select(combined).items), [ongoing, futureCancelled, expiredReserved]);
        assert.equal(calls.at(-1).searchParams.get("period"), "all");
        assert.equal(calls.at(-1).searchParams.get("cursor"), "page+2=");
        assert.equal(allPeriods.select(combined).counts, counts);
        assert.equal(past.select(client.getQueryData(past.queryKey)).items[0], futureCancelled);
    } finally {
        client.clear();
    }
});
