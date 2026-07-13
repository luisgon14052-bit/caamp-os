import { Users } from "lucide-react"

import { PagePlaceholder } from "@/components/layout/page-placeholder"

export default function CoachesPage() {
  return (
    <PagePlaceholder
      title="Coaches"
      description="Manage coaches. Profiles, availability, and assignments will live here."
      icon={Users}
    />
  )
}
