import { CalendarDays } from "lucide-react"

import { PagePlaceholder } from "@/components/layout/page-placeholder"

export default function SchedulePage() {
  return (
    <PagePlaceholder
      title="Schedule"
      description="Weekly schedule editor. Build and publish your studio timetable here."
      icon={CalendarDays}
    />
  )
}
