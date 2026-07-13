import { ImageIcon } from "lucide-react"

import { PagePlaceholder } from "@/components/layout/page-placeholder"

export default function MediaPage() {
  return (
    <PagePlaceholder
      title="Media"
      description="Images and announcements. Upload assets for TV displays and marketing."
      icon={ImageIcon}
    />
  )
}
