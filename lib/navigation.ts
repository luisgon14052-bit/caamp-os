import {
  Cake,
  CalendarDays,
  Dumbbell,
  Globe,
  ImageIcon,
  LayoutDashboard,
  MessageCircle,
  Settings,
  Smartphone,
  Tv,
  Users,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
}

export const TV_URL = "https://tv.caampstudio.mx"

export const mainNavItems: NavItem[] = [
  { title: "Inicio", href: "/dashboard", icon: LayoutDashboard },
  { title: "Horarios", href: "/schedule", icon: CalendarDays },
  { title: "Coaches", href: "/coaches", icon: Users },
  { title: "Clases", href: "/classes", icon: Dumbbell },
  { title: "Anuncios", href: "/media", icon: ImageIcon },
  { title: "Cumpleaños", href: "/cumples", icon: Cake },
  { title: "TV", href: "/tv", icon: Tv },
  { title: "Mensajes", href: "/mensajes", icon: MessageCircle },
  { title: "Sitio web", href: "/sitio", icon: Globe },
  { title: "Demo de la app", href: "/reservas", icon: Smartphone },
  { title: "Equipo", href: "/settings", icon: Settings },
]
