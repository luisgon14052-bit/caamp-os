import { Settings } from "lucide-react"

import { PagePlaceholder } from "@/components/layout/page-placeholder"

export default function SettingsPage() {
  return (
    <PagePlaceholder
      title="Settings"
      description="System configuration. Studio preferences and integrations will be managed here."
      icon={Settings}
    />
  )
}
