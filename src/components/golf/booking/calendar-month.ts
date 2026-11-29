export const MONTHS_PER_YEAR = 12;

export type VisibleMonth = { year: number; month: number };

export function padDatePart(value: number) {
    return String(value).padStart(2, "0");
}

export function parseMonth(dateString: string): VisibleMonth {
    const [year, month] = dateString.split("-").map(Number);

    return { year, month };
}

export function getMonthIndex({ year, month }: VisibleMonth) {
    return year * MONTHS_PER_YEAR + month - 1;
}

export function offsetMonth({ year, month }: VisibleMonth, delta: number): VisibleMonth {
    const total = getMonthIndex({ year, month }) + delta;

    return {
        year: Math.floor(total / MONTHS_PER_YEAR),
        month: (total % MONTHS_PER_YEAR) + 1,
    };
}
