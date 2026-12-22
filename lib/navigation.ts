import {
  CalendarDays,
  Dumbbell,
  ImageIcon,
  LayoutDashboard,
  Settings,
  Tv,
  Users,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
}

export const TV_URL = "https://caamp-tv.vercel.app"

export const mainNavItems: NavItem[] = [
  { title: "Inicio", href: "/dashboard", icon: LayoutDashboard },
  { title: "Horarios", href: "/schedule", icon: CalendarDays },
  { title: "Coaches", href: "/coaches", icon: Users },
  { title: "Clases", href: "/classes", icon: Dumbbell },
  { title: "Anuncios", href: "/media", icon: ImageIcon },
  { title: "TV", href: "/tv", icon: Tv },
  { title: "Equipo", href: "/settings", icon: Settings },
]
