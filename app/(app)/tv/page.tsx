import { Tv } from "lucide-react"

import { PagePlaceholder } from "@/components/layout/page-placeholder"

export default function TvPage() {
  return (
    <PagePlaceholder
      title="TV Display"
      description="Manage the reception TV. Content and layout controls will appear here."
      icon={Tv}
    />
  )
}
