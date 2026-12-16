import { FilterState } from '@/hooks/useAnalysisFilters';
import { fromKsaWall, isKsaTodayRange, ksaDayKey, ksaDayRange, ksaWeekKey } from '@/utils/ksaTime';

/*
 * Two date filters: `dateRange` = monitoring date (createdAt), `publishDateRange` = publish date.
 * Both together are ANDed. The page starts with "monitored today", which is only a default, so it
 * must not silently narrow a publish-date filter (published last week AND monitored today = almost nothing).
 */

interface Range {
    start: Date;
    end: Date;
}

export const DATE_PRESETS = ['today', 'thisWeek', 'thisMonth', 'thisYear', 'allTime'] as const;
export type DatePreset = (typeof DATE_PRESETS)[number];

/** Whole Saudi calendar period containing `now` (weeks start on Sunday); undefined = no limit. */
export const datePresetRange = (preset: DatePreset, now: Date = new Date()): Range | undefined => {
    if (preset === 'allTime') return undefined;
    if (preset === 'today') return ksaDayRange(now);

    const [y, m] = ksaDayKey(now).split('-').map(Number);
    const month = (year: number, mo: number) => `${year}-${String(mo).padStart(2, '0')}-01`;
    const between = (from: string, next: string): Range => ({
        start: fromKsaWall(from)!,
        end: new Date(fromKsaWall(next)!.getTime() - 1),
    });

    if (preset === 'thisWeek') {
        const start = fromKsaWall(ksaWeekKey(now))!;
        return { start, end: new Date(start.getTime() + 7 * 86_400_000 - 1) };
    }
    if (preset === 'thisMonth') return between(month(y, m), m === 12 ? month(y + 1, 1) : month(y, m + 1));
    return between(month(y, 1), month(y + 1, 1));
};

/** The preset a range corresponds to right now, if any. */
export const matchDatePreset = (start: Date, end: Date): DatePreset | null => {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return DATE_PRESETS.find((preset) => {
        const range = datePresetRange(preset);
        return !!range && range.start.getTime() === s && range.end.getTime() === e;
    }) ?? null;
};

/** What the page opens with: everything monitored today (Saudi day). */
export const defaultDateFilters = (): FilterState => ({ dateRange: ksaDayRange() });

export const isMonitoredToday = ({ dateRange }: FilterState): boolean =>
    !!dateRange?.start && !!dateRange?.end && isKsaTodayRange(dateRange.start, dateRange.end);

/** `range` undefined = monitored at any time. */
export const applyMonitoringRange = (filters: FilterState, range?: Range): FilterState => ({
    ...filters,
    dateRange: range,
    noDate: !range,
});

/** `range` undefined = published at any time. */
export const applyPublishRange = (filters: FilterState, range?: Range): FilterState => ({
    ...filters,
    dateRange: isMonitoredToday(filters) ? undefined : filters.dateRange,
    publishDateRange: range,
    noDate: range ? filters.noDate : true,
});

/** Back to "monitored today", or to no monitoring filter while a publish range is active. */
export const clearMonitoringRange = (filters: FilterState): FilterState => ({
    ...filters,
    dateRange: filters.publishDateRange ? undefined : ksaDayRange(),
});

/** Back to "monitored today" when no other date filter is left, unless the user chose to have none. */
export const clearPublishRange = (filters: FilterState): FilterState => ({
    ...filters,
    publishDateRange: undefined,
    dateRange: filters.dateRange ?? (filters.noDate ? undefined : ksaDayRange()),
});

export const toDateQuery = (filters: FilterState) => ({
    startDate: filters.dateRange?.start,
    endDate: filters.dateRange?.end,
    publishStartDate: filters.publishDateRange?.start,
    publishEndDate: filters.publishDateRange?.end,
});
