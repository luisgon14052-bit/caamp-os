import { FeatureCard } from "@/components/dashboard/feature-card"
import { dashboardModules } from "@/lib/navigation"

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Dashboard
        </h2>
        <p className="mt-1 text-muted-foreground">
          Everything you need to run your studio, in one place.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {dashboardModules.map((module) => (
          <FeatureCard
            key={module.href}
            title={module.title}
            description={module.description}
            href={module.href}
            icon={module.icon}
            emoji={module.emoji}
          />
        ))}
      </div>
    </div>
  )
}
