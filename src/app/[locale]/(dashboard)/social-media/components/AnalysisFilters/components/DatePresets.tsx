import React from 'react';
import { DatePreset, DATE_PRESETS, matchDatePreset } from '../dateFilters';

interface DatePresetsProps {
    /** The applied range, used to highlight the matching preset. */
    range?: { start?: Date; end?: Date };
    /** Highlights "all time" (no date limit is applied). */
    isAllTime: boolean;
    onSelect: (preset: DatePreset) => void;
    t: (key: string) => string;
}

/** One-click ranges (Saudi calendar); a click applies the filter right away. */
const DatePresets: React.FC<DatePresetsProps> = ({ range, isAllTime, onSelect, t }) => {
    const active = range?.start && range?.end
        ? matchDatePreset(range.start, range.end)
        : isAllTime ? 'allTime' : null;

    return (
        <div className="flex flex-wrap gap-1.5">
            {DATE_PRESETS.map((preset) => (
                <button
                    key={preset}
                    type="button"
                    onClick={() => onSelect(preset)}
                    aria-pressed={active === preset}
                    className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${active === preset
                        ? 'border-primary bg-primary text-white'
                        : 'border-gray-200 bg-gray-50 text-gray-700 hover:border-primary hover:text-primary'
                        }`}
                >
                    {t(preset)}
                </button>
            ))}
        </div>
    );
};

export default DatePresets;
