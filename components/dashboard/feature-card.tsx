import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { ArrowUpRight } from "lucide-react"

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

type FeatureCardProps = {
  title: string
  description: string
  href: string
  icon: LucideIcon
  emoji: string
  className?: string
}

export function FeatureCard({
  title,
  description,
  href,
  icon: Icon,
  emoji,
  className,
}: FeatureCardProps) {
  return (
    <Link href={href} className={cn("group block", className)}>
      <Card className="h-full rounded-2xl border-border/50 bg-card/80 shadow-sm ring-0 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-border hover:bg-card hover:shadow-lg hover:shadow-black/20">
        <CardHeader className="gap-4">
          <div className="flex items-start justify-between">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-muted/60 text-2xl transition-colors duration-300 group-hover:bg-muted">
              <span role="img" aria-hidden="true">
                {emoji}
              </span>
            </div>
            <div className="flex size-8 items-center justify-center rounded-full bg-muted/40 text-muted-foreground opacity-0 transition-all duration-300 group-hover:opacity-100">
              <ArrowUpRight className="size-4" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Icon className="size-4 text-muted-foreground" />
              <CardTitle className="text-lg font-semibold tracking-tight">
                {title}
              </CardTitle>
            </div>
            <CardDescription className="text-base leading-relaxed">
              {description}
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </Link>
  )
}
