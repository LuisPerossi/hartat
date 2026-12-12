import { useState } from "react"
import { ArrowSquareOutIcon, CalendarBlankIcon, ClockIcon } from "@phosphor-icons/react"
import { getImageUrl } from "@/config/env"
import type { EventType } from "@hartat/types/events"
import { toSafeHttpUrl } from "@hartat/types/shared"

const DEFAULT_FALLBACK_IMAGE = "/images/default-cover.webp"

const MONTH_ABBR = [
    "JAN",
    "FEV",
    "MAR",
    "ABR",
    "MAI",
    "JUN",
    "JUL",
    "AGO",
    "SET",
    "OUT",
    "NOV",
    "DEZ"
] as const

const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const

const STATUS_BADGE = {
    ongoing: {
        label: "Em andamento",
        className: "bg-green-100 text-green-800 border-green-200"
    },
    upcoming: {
        label: "Em breve",
        className: "bg-amber-100 text-amber-800 border-amber-200"
    },
    past: {
        label: "Encerrado",
        className: "bg-slate-100 text-slate-600 border-slate-200"
    }
} as const

function getTodayDateKey(): string {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date())

    const year = parts.find((p) => p.type === "year")?.value ?? "0000"
    const month = parts.find((p) => p.type === "month")?.value ?? "01"
    const day = parts.find((p) => p.type === "day")?.value ?? "01"
    return `${year}-${month}-${day}`
}

function parseDateKey(key: string): { year: number; month: number; day: number } | null {
    const [y, m, d] = key.split("-").map((n) => Number.parseInt(n, 10))
    if (!y || !m || !d) return null
    return { year: y, month: m - 1, day: d }
}

function formatDateKeyShort(dateKey: string): string {
    const parsed = parseDateKey(dateKey)
    if (!parsed) return dateKey
    return `${String(parsed.day).padStart(2, "0")}/${String(parsed.month + 1).padStart(2, "0")}/${parsed.year}`
}

function getDateTileParts(dateKey: string): {
    weekday: string
    day: string
    month: string
} {
    const parsed = parseDateKey(dateKey)
    if (!parsed) {
        return { weekday: "---", day: "--", month: "---" }
    }
    const dow = new Date(parsed.year, parsed.month, parsed.day).getDay()
    return {
        weekday: WEEKDAY_LABELS[dow].toUpperCase(),
        day: String(parsed.day).padStart(2, "0"),
        month: MONTH_ABBR[parsed.month]
    }
}

function getPreviewVisualStatus(
    dateStart: string,
    dateEnd: string,
    todayKey: string
): "ongoing" | "upcoming" | "past" {
    if (!dateStart) return "upcoming"
    const endKey = dateEnd || dateStart
    if (todayKey >= dateStart && todayKey <= endKey) return "ongoing"
    if (todayKey < dateStart) return "upcoming"
    return "past"
}

interface EventCardPreviewProps {
    title: string
    description: string
    type: EventType
    url: string
    dateStart: string
    dateEnd: string
    timeStart: string
    timeEnd: string
    imageKey?: string
    imageName?: string
}

function EventCardPreview({
    title,
    description,
    type,
    url,
    dateStart,
    dateEnd,
    timeStart,
    timeEnd,
    imageKey,
    imageName
}: EventCardPreviewProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null)

    const displayTitle = title.trim() || "Nome do Evento"
    const trimmedDescription = description.trim()
    const trimmedUrl = toSafeHttpUrl(url)
    const effectiveEndDate = type === "special" ? dateStart : dateEnd || dateStart

    const primaryImageUrl = imageKey ? getImageUrl(imageKey, { preview: true }) : null
    const hasCustomImage = Boolean(primaryImageUrl && failedSrc !== primaryImageUrl)
    const imageUrl = hasCustomImage ? primaryImageUrl! : DEFAULT_FALLBACK_IMAGE

    const todayKey = getTodayDateKey()
    const status = getPreviewVisualStatus(dateStart, effectiveEndDate, todayKey)
    const badge = STATUS_BADGE[status]

    const startTime = timeStart.trim()
    const endTime = timeEnd.trim()
    const timeLabel =
        startTime && endTime && startTime !== endTime
            ? `${startTime} às ${endTime}`
            : startTime || (endTime ? `até ${endTime}` : null)

    const dateLabel =
        !dateStart && !effectiveEndDate
            ? type === "regular"
                ? "DD/MM/AAAA - DD/MM/AAAA"
                : "DD/MM/AAAA"
            : !effectiveEndDate || dateStart === effectiveEndDate
              ? formatDateKeyShort(dateStart || effectiveEndDate)
              : `${formatDateKeyShort(dateStart)} - ${formatDateKeyShort(effectiveEndDate)}`

    // Public site renders `regular` events with variant="featured"
    if (type === "regular") {
        return (
            <article className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md lg:grid-cols-12">
                {/* Feature Image */}
                <div className="flex h-56 items-center justify-center overflow-hidden bg-gray-100 lg:col-span-5 lg:h-auto lg:min-h-65">
                    <img
                        src={imageUrl}
                        alt={imageName || displayTitle}
                        onError={() => {
                            if (primaryImageUrl) setFailedSrc(primaryImageUrl)
                        }}
                        className={`h-full w-full object-cover ${hasCustomImage ? "object-center" : "object-bottom"}`}
                    />
                </div>

                {/* Content */}
                <div className="flex min-w-0 flex-col justify-between p-6 sm:p-8 lg:col-span-7">
                    <div>
                        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                            <span
                                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${badge.className}`}
                            >
                                {badge.label}
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-medium text-gray-600">
                                <CalendarBlankIcon size={16} aria-hidden="true" />
                                <span>{dateLabel}</span>
                            </span>
                            {timeLabel && (
                                <span className="inline-flex items-center gap-1.5 font-medium text-gray-600">
                                    <ClockIcon size={16} aria-hidden="true" />
                                    <span>{timeLabel}</span>
                                </span>
                            )}
                        </div>

                        <h3 className="mt-3 text-2xl font-bold leading-snug text-gray-900 wrap-break-word sm:text-3xl">
                            {displayTitle}
                        </h3>

                        {trimmedDescription && (
                            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-gray-700 wrap-break-word sm:text-base">
                                {trimmedDescription}
                            </p>
                        )}
                    </div>

                    {trimmedUrl && (
                        <div className="mt-6">
                            <a
                                href={trimmedUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
                            >
                                <span>Saiba mais</span>
                                <ArrowSquareOutIcon size={16} weight="bold" aria-hidden="true" />
                            </a>
                        </div>
                    )}
                </div>
            </article>
        )
    }

    // Public site renders `special` events with variant="agenda"
    const tile = getDateTileParts(dateStart)
    const isMultiDay = Boolean(dateStart && effectiveEndDate && dateStart !== effectiveEndDate)

    return (
        <article className="flex w-full flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs transition-all hover:bg-gray-50/70 hover:shadow-sm sm:flex-row sm:items-stretch sm:gap-5 sm:p-5">
            {/* Left Date Tile */}
            <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:justify-center">
                <div className="flex w-20 flex-col items-center justify-center rounded-2xl bg-slate-800 px-2 py-2.5 text-center text-white shadow-xs sm:h-full sm:w-22 sm:py-3">
                    <span className="text-[11px] font-semibold tracking-wider text-white/80">
                        {tile.weekday}
                    </span>
                    <span className="text-2xl font-bold leading-none sm:text-3xl">
                        {tile.day}
                    </span>
                    <span className="mt-0.5 text-xs font-semibold tracking-wider text-white/90">
                        {tile.month}
                    </span>
                </div>

                {/* Mobile status badge beside date tile */}
                <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:hidden ${badge.className}`}
                >
                    {badge.label}
                </span>
            </div>

            {/* Thumbnail */}
            <div className="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100 sm:h-auto sm:w-44">
                <img
                    src={imageUrl}
                    alt={imageName || displayTitle}
                    onError={() => {
                        if (primaryImageUrl) setFailedSrc(primaryImageUrl)
                    }}
                    className={`h-full w-full object-cover ${hasCustomImage ? "object-center" : "object-bottom"}`}
                />
            </div>

            {/* Details */}
            <div className="flex min-w-0 flex-1 flex-col justify-center">
                <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
                    <span
                        className={`hidden items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:inline-flex ${badge.className}`}
                    >
                        {badge.label}
                    </span>

                    {isMultiDay && (
                        <span className="inline-flex items-center gap-1 font-medium text-gray-600">
                            <CalendarBlankIcon size={15} aria-hidden="true" />
                            <span>{dateLabel}</span>
                        </span>
                    )}

                    {timeLabel && (
                        <span className="inline-flex items-center gap-1 font-medium text-gray-600">
                            <ClockIcon size={15} aria-hidden="true" />
                            <span>{timeLabel}</span>
                        </span>
                    )}
                </div>

                <h3 className="mt-1.5 text-xl font-bold leading-snug text-gray-900 wrap-break-word">
                    {displayTitle}
                </h3>

                {trimmedDescription && (
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-gray-700 wrap-break-word sm:text-base">
                        {trimmedDescription}
                    </p>
                )}

                {trimmedUrl && (
                    <div className="mt-3">
                        <a
                            href={trimmedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 underline-offset-2 transition-colors hover:text-blue-700 hover:underline"
                        >
                            <span>Saiba mais</span>
                            <ArrowSquareOutIcon size={15} weight="bold" aria-hidden="true" />
                        </a>
                    </div>
                )}
            </div>
        </article>
    )
}

export default EventCardPreview
