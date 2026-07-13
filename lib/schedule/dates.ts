const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function toDateOnlyString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function parseDateOnly(value: string): Date {
  if (!DATE_ONLY_PATTERN.test(value)) {
    throw new Error(`Invalid date format: ${value}`)
  }

  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

export function getWeekStart(date: Date): Date {
  const weekStart = new Date(date)
  const day = weekStart.getDay()
  const diff = day === 0 ? -6 : 1 - day
  weekStart.setDate(weekStart.getDate() + diff)
  weekStart.setHours(0, 0, 0, 0)
  return weekStart
}

export function addWeeks(weekStart: Date, weeks: number): Date {
  const next = new Date(weekStart)
  next.setDate(next.getDate() + weeks * 7)
  return next
}

export function getDayDate(weekStart: Date, dayOfWeek: number): Date {
  const date = new Date(weekStart)
  date.setDate(date.getDate() + dayOfWeek)
  return date
}

export function formatWeekRange(weekStart: Date): string {
  const weekEnd = addWeeks(weekStart, 1)
  weekEnd.setDate(weekEnd.getDate() - 1)

  const startFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  })
  const endFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })

  return `${startFormatter.format(weekStart)} – ${endFormatter.format(weekEnd)}`
}

export function formatDayHeading(weekStart: Date, dayOfWeek: number): string {
  const date = getDayDate(weekStart, dayOfWeek)
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date)
}

export function resolveWeekStart(weekParam?: string): Date {
  if (!weekParam) {
    return getWeekStart(new Date())
  }

  try {
    return getWeekStart(parseDateOnly(weekParam))
  } catch {
    return getWeekStart(new Date())
  }
}

export function normalizeTimeValue(value: string): string {
  return value.slice(0, 5)
}
