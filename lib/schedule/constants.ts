export const DAYS_OF_WEEK = [
  { index: 0, label: "Monday", shortLabel: "Mon" },
  { index: 1, label: "Tuesday", shortLabel: "Tue" },
  { index: 2, label: "Wednesday", shortLabel: "Wed" },
  { index: 3, label: "Thursday", shortLabel: "Thu" },
  { index: 4, label: "Friday", shortLabel: "Fri" },
  { index: 5, label: "Saturday", shortLabel: "Sat" },
  { index: 6, label: "Sunday", shortLabel: "Sun" },
] as const

export const DEFAULT_CAPACITY = 20

export const SCHEDULE_TABLES = {
  coaches: "coaches",
  workouts: "workouts",
  weeks: "schedule_weeks",
  slots: "schedule_slots",
} as const
