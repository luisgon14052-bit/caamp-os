"use client"

import { useAccount } from "@/components/auth/auth-gate"
import { MobileMenuButton } from "@/components/layout/app-sidebar"

type AppHeaderProps = {
  onMenuClick: () => void
}

export function AppHeader({ onMenuClick }: AppHeaderProps) {
  const { email, signOut } = useAccount()

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border/50 bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <MobileMenuButton onClick={onMenuClick} />
      <div className="ml-auto flex min-w-0 items-center gap-4 text-sm">
        <span className="truncate text-muted-foreground">{email}</span>
        <button type="button" onClick={signOut} className="shrink-0 py-2 underline-offset-4 hover:underline">
          Salir
        </button>
      </div>
    </header>
  )
}
