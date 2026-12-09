const EVENT_TIME_ZONE = "America/Sao_Paulo"
const EVENT_UTC_OFFSET = "-03:00"

function getEventDateParts(isoDate?: string): {
    year: string
    month: string
    day: string
    hour: string
    minute: string
    second: string
} | null {
    if (!isoDate) return null
    const parsed = new Date(isoDate)
    if (Number.isNaN(parsed.getTime())) return null

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: EVENT_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    }).formatToParts(parsed)

    const get = (type: Intl.DateTimeFormatPartTypes) =>
        parts.find((p) => p.type === type)?.value ?? ""

    return {
        year: get("year"),
        month: get("month"),
        day: get("day"),
        hour: get("hour"),
        minute: get("minute"),
        second: get("second")
    }
}

export function toDateInputValue(isoDate?: string): string {
    const parts = getEventDateParts(isoDate)
    if (!parts) return ""
    return `${parts.year}-${parts.month}-${parts.day}`
}

export function toTimeInputValue(isoDate?: string, isEnd = false): string {
    const parts = getEventDateParts(isoDate)
    if (!parts) return ""

    const hms = `${parts.hour}:${parts.minute}:${parts.second}`
    if (!isEnd && hms === "00:00:00") return ""
    if (isEnd && hms === "23:59:59") return ""

    return `${parts.hour}:${parts.minute}`
}

export function toEventDateTimeIso(dateInput: string, timeInput?: string, isEnd = false): string {
    const trimmedTime = timeInput?.trim()
    if (trimmedTime) {
        return `${dateInput}T${trimmedTime}:00${EVENT_UTC_OFFSET}`
    }
    return isEnd
        ? `${dateInput}T23:59:59${EVENT_UTC_OFFSET}`
        : `${dateInput}T00:00:00${EVENT_UTC_OFFSET}`
}

export function formatEventDate(dateStr?: string): string {
    if (!dateStr) return "-"
    if (!dateStr.includes("T")) {
        const [year, month, day] = dateStr.split("-")
        if (year && month && day) {
            return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`
        }
    }

    const parsed = new Date(dateStr)
    if (Number.isNaN(parsed.getTime())) return dateStr

    return parsed.toLocaleDateString("pt-BR", {
        timeZone: EVENT_TIME_ZONE,
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    })
}

export function formatEventScheduleFromInputs(
    dateStart: string,
    dateEnd: string,
    timeStart = "",
    timeEnd = ""
): string {
    if (!dateStart && !dateEnd) return "-"

    const startDate = formatEventDate(dateStart)
    const endDate = dateEnd ? formatEventDate(dateEnd) : startDate
    const sameDay = !dateEnd || startDate === endDate

    if (sameDay) {
        if (timeStart && timeEnd) return `${startDate}, ${timeStart} - ${timeEnd}`
        if (timeStart) return `${startDate} às ${timeStart}`
        if (timeEnd) return `${startDate} até ${timeEnd}`
        return startDate
    }

    const startLabel = timeStart ? `${startDate} ${timeStart}` : startDate
    const endLabel = timeEnd ? `${endDate} ${timeEnd}` : endDate
    return `${startLabel} - ${endLabel}`
}

export function formatEventSchedule(dateStart?: string, dateEnd?: string): string {
    if (!dateStart && !dateEnd) return "-"

    const startDay = toDateInputValue(dateStart)
    const endDay = toDateInputValue(dateEnd)
    const startTime = toTimeInputValue(dateStart, false)
    const endTime = toTimeInputValue(dateEnd, true)

    return formatEventScheduleFromInputs(startDay, endDay, startTime, endTime)
}

export function getEventStatus(dateStart: string, dateEnd: string): "upcoming" | "ongoing" | "past" {
    const now = Date.now()
    const start = new Date(dateStart).getTime()
    const end = new Date(dateEnd).getTime()

    if (now > end) return "past"
    if (now < start) return "upcoming"
    return "ongoing"
}

export function formatDisplayUrl(url: string): string {
    return url.replace(/^https?:\/\//i, "").replace(/\/+$/, "")
}
