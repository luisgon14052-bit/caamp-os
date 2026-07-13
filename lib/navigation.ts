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

export const mainNavItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "TV Display", href: "/tv", icon: Tv },
  { title: "Schedule", href: "/schedule", icon: CalendarDays },
  { title: "Coaches", href: "/coaches", icon: Users },
  { title: "Classes", href: "/classes", icon: Dumbbell },
  { title: "Media", href: "/media", icon: ImageIcon },
  { title: "Settings", href: "/settings", icon: Settings },
]

export type DashboardModule = {
  title: string
  description: string
  href: string
  icon: LucideIcon
  emoji: string
}

export const dashboardModules: DashboardModule[] = [
  {
    title: "TV Display",
    description: "Manage the reception TV.",
    href: "/tv",
    icon: Tv,
    emoji: "📺",
  },
  {
    title: "Schedule",
    description: "Weekly schedule editor.",
    href: "/schedule",
    icon: CalendarDays,
    emoji: "📅",
  },
  {
    title: "Coaches",
    description: "Manage coaches.",
    href: "/coaches",
    icon: Users,
    emoji: "👥",
  },
  {
    title: "Classes",
    description: "Workout templates.",
    href: "/classes",
    icon: Dumbbell,
    emoji: "💪",
  },
  {
    title: "Media",
    description: "Images and announcements.",
    href: "/media",
    icon: ImageIcon,
    emoji: "🖼",
  },
  {
    title: "Settings",
    description: "System configuration.",
    href: "/settings",
    icon: Settings,
    emoji: "⚙",
  },
]
