'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';

interface ArrayFilterChipProps {
    /** Filter name shown before the values, e.g. "التحليلات". */
    label: string;
    values: string[];
    /** Turns a stored value into display text (e.g. translate enum values). */
    format?: (value: string) => string;
    onRemoveAll: () => void;
    onRemoveValue: (value: string) => void;
    removeTitle?: string;
}

/**
 * Compact chip for a filter that holds many values (a search like "مهارة" can match dozens of
 * long analysis texts). Shows the first value, truncated, plus a "+N" counter; clicking the chip
 * opens a list of every value, each removable on its own.
 */
const ArrayFilterChip: React.FC<ArrayFilterChipProps> = ({
    label,
    values,
    format = (v) => v,
    onRemoveAll,
    onRemoveValue,
    removeTitle,
}) => {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onDown = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    if (values.length === 0) return null;

    const texts = values.map(format);
    const extra = values.length - 1;

    return (
        <div ref={ref} className="relative">
            <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-full text-xs shadow-sm border border-gray-200 max-w-[22rem]">
                <button
                    type="button"
                    onClick={() => setOpen((o) => !o)}
                    className="flex min-w-0 items-center gap-1"
                    title={texts.join('\n')}
                    aria-expanded={open}
                >
                    <span className="shrink-0 font-medium text-gray-700">{label}:</span>
                    <span className="truncate text-gray-600">{texts[0]}</span>
                    {extra > 0 && (
                        <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary tabular-nums">
                            +{extra}
                        </span>
                    )}
                    <ChevronDown className={`h-3 w-3 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                <button
                    type="button"
                    onClick={onRemoveAll}
                    className="shrink-0 text-gray-400 hover:text-red-500 transition-colors ms-1"
                    title={removeTitle}
                >
                    <X className="w-3.5 h-3.5" />
                </button>
            </div>

            {open && (
                <div className="absolute top-full start-0 z-20 mt-1 w-80 max-w-[90vw] rounded-lg border border-gray-200 bg-white shadow-lg">
                    <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2 text-xs">
                        <span className="font-semibold text-gray-700">{label}</span>
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-600 tabular-nums">{values.length}</span>
                    </div>
                    <ul className="max-h-64 overflow-y-auto py-1">
                        {values.map((v, i) => (
                            <li key={v} className="group flex items-start gap-2 px-3 py-1.5 text-xs hover:bg-gray-50">
                                <span className="flex-1 text-gray-700 line-clamp-2" title={texts[i]}>{texts[i]}</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (values.length === 1) setOpen(false);
                                        onRemoveValue(v);
                                    }}
                                    className="mt-0.5 shrink-0 text-gray-300 hover:text-red-500 transition-colors"
                                    title={removeTitle}
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default ArrayFilterChip;
