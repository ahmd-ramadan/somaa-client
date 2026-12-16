'use client'

import { useLocale, useTranslations } from "next-intl"
import Image from "next/image"
import { useMemo } from "react"
import { useLabels } from "./insights"
import DateTimePicker from "./DateTimePicker"
import { formatDate } from "@/utils/formatDateAndTime"

export interface IDateSectionProps {
    startDate: string
    endDate: string
    setStartDate: (date: string) => void
    setEndDate: (date: string) => void
    callData: () => void
    isLoading?: boolean
    /** How many analyses are on screen right now */
    loadedCount?: number
    /** Oldest / newest item actually loaded (ms) — makes it obvious what range the data really covers */
    loadedRange?: { from: number; to: number } | null
}

const DateSection = ({
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    callData,
    isLoading = false,
    loadedCount = 0,
    loadedRange = null,
}: IDateSectionProps) => {
    const t = useTranslations("DashboardPage")
    const L = useLabels()
    const locale = useLocale()

    const dayFmt = useMemo(
        () => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'Asia/Riyadh' }),
        [locale]
    )

    return (
        <div className="flex flex-col gap-1.5 rounded-lg border border-gray-700/50 bg-[rgba(11,18,32,var(--card-alpha,0.55))] backdrop-blur-[3px] p-2">
            <div className="flex items-center justify-between gap-2">
                <div className="relative h-9 w-36">
                    <Image src="/dash-logo.png" alt="Somaa Logo" fill sizes="144px" className="object-contain" />
                    <p className="text-[10px] tabular-nums text-gray-400">
                        {/* {L.loaded} {loadedCount.toLocaleString()} {L.items} */}
                        {/* {loadedRange && ` · ${formatDate({ date: loadedRange.from as any,  locale, withTime: true })} – ${formatDate({ date: loadedRange.to as any, locale, withTime: true })}`} */}
                    </p>
                </div>

                <div className="flex items-center gap-1.5">
                    <button
                        onClick={callData}
                        disabled={isLoading}
                        className="rounded bg-gradient-to-r from-primary to-secondary px-3 py-1 text-xs font-semibold whitespace-nowrap text-white shadow transition hover:from-secondary hover:to-primary disabled:cursor-wait disabled:opacity-60"
                    >
                        {isLoading ? L.applying : t("updateTime")}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
                <DateTimePicker value={startDate} onChange={setStartDate} ariaLabel="Start date" />
                <DateTimePicker value={endDate} onChange={setEndDate} ariaLabel="End date" />
            </div>

            {/* {loadedCount > 0 && (
                <p className="text-[10px] tabular-nums text-gray-400">
                    {L.loaded} {loadedCount.toLocaleString()} {L.items}
                    {loadedRange && ` · ${dayFmt.format(loadedRange.from)} – ${dayFmt.format(loadedRange.to)}`}
                </p>
            )} */}
        </div>
    )
}

export default DateSection;
