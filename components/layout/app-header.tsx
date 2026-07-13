import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { MobileMenuButton } from "@/components/layout/app-sidebar"

type AppHeaderProps = {
  onMenuClick: () => void
}

export function AppHeader({ onMenuClick }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-border/50 bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <MobileMenuButton onClick={onMenuClick} />
        <div>
          <h1 className="text-base font-semibold tracking-tight sm:text-lg">
            CAAMP OS
          </h1>
          <p className="text-[11px] text-muted-foreground sm:text-xs">
            Studio Management System
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Avatar className="size-9 bg-gradient-to-br from-zinc-600 to-zinc-800">
          <AvatarFallback className="bg-transparent text-xs font-semibold text-white">
            AD
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
