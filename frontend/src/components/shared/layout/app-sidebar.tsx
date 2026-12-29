// Menu lateral do app: grupos filtrados pelo papel, usuário logado e sair. Mesmo desenho do crm-callcenter.
import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import {
    CalendarDaysIcon,
    ClockIcon,
    KeyRoundIcon,
    LayoutDashboardIcon,
    ListIcon,
    LogOutIcon,
    TagsIcon,
    UsersIcon,
} from "lucide-react"
import { useState } from "react"
import { PasswordDialog } from "@/components/Layout/password-dialog"
import { roleLabels } from "@/components/Settings/user-dialog"
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    useSidebar,
} from "@/components/ui/sidebar"
import { useAuth } from "@/hooks/use-auth"
import { useCollaborators } from "@/hooks/use-data"

const navGroups = [
    {
        label: "Operação",
        items: [
            { to: "/", label: "Painel", icon: LayoutDashboardIcon, admin: false },
            { to: "/extrato", label: "Extrato", icon: ListIcon, admin: false },
            { to: "/escala", label: "Escala", icon: CalendarDaysIcon, admin: false },
        ],
    },
    {
        label: "Cadastro",
        items: [
            { to: "/colaboradores", label: "Colaboradores", icon: UsersIcon, admin: true },
            { to: "/acessos", label: "Acessos", icon: KeyRoundIcon, admin: true, superOnly: true },
            { to: "/tipos", label: "Tipos de lançamento", icon: TagsIcon, admin: true },
            { to: "/horarios", label: "Horários", icon: ClockIcon, admin: true },
        ],
    },
] as const

const initials = (name: string) =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("")

export function AppSidebar() {
    const { user, isAdmin, isSuperAdmin, logout } = useAuth()
    const { open, setOpenMobile } = useSidebar()
    const { data: people = [] } = useCollaborators()
    const photo = people.find((p) => p.id === user?.collaboratorId)?.avatarUrl
    const toggleLabel = open ? "Recolher menu" : "Expandir menu"
    const { pathname } = useLocation()
    const navigate = useNavigate()
    const [changing, setChanging] = useState(false)

    return (
        <Sidebar collapsible="icon">
            {/* a borda inteira recolhe ou expande no clique; tabIndex 0 porque é o único controle no desktop */}
            <SidebarRail
                aria-label={toggleLabel}
                title={toggleLabel}
                tabIndex={0}
                className="hover:after:bg-muted-foreground/60 focus-visible:after:bg-ring outline-none sm:hidden md:flex"
            />
            <SidebarHeader>
                {/* sr-only e não hidden: recolhida, o link continua com nome */}
                <Link
                    to="/"
                    onClick={() => setOpenMobile(false)}
                    className="focus-visible:ring-ring flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm font-semibold tracking-tight outline-none focus-visible:ring-2"
                >
                    <img src="/logo.svg" alt="" className="size-6 shrink-0" />
                    <span className="truncate group-data-[collapsible=icon]:sr-only">BAITER scale</span>
                </Link>
            </SidebarHeader>
            <SidebarContent>
                {navGroups.map((group) => {
                    const items = group.items.filter((item) =>
                        "superOnly" in item ? isSuperAdmin : isAdmin || !item.admin,
                    )
                    if (items.length === 0) return null
                    return (
                        <SidebarGroup key={group.label}>
                            {/* recolhido, o rótulo invisível sobrepõe o item de cima e rouba o clique */}
                            <SidebarGroupLabel className="group-data-[collapsible=icon]:pointer-events-none">
                                {group.label}
                            </SidebarGroupLabel>
                            <SidebarGroupContent>
                                <SidebarMenu>
                                    {items.map((item) => (
                                        <SidebarMenuItem key={item.to}>
                                            <SidebarMenuButton
                                                tooltip={item.label}
                                                isActive={pathname === item.to}
                                                render={<Link to={item.to} onClick={() => setOpenMobile(false)} />}
                                            >
                                                <item.icon />
                                                <span>{item.label}</span>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    ))}
                                </SidebarMenu>
                            </SidebarGroupContent>
                        </SidebarGroup>
                    )
                })}
            </SidebarContent>
            <SidebarFooter>
                <div className="flex items-center justify-between px-1 text-xs group-data-[collapsible=icon]:hidden">
                    <span className="text-muted-foreground">Tema escuro</span>
                    <AnimatedThemeToggler />
                </div>
                <div className="flex items-center gap-1 rounded-md bg-black/5 p-1 transition-colors hover:bg-black/10 dark:bg-white/7 dark:hover:bg-white/12">
                    <button
                        type="button"
                        onClick={() => setChanging(true)}
                        aria-label="Trocar senha"
                        className="focus-visible:ring-ring flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2"
                    >
                        <Avatar size="sm">
                            {photo ? <AvatarImage src={photo} alt="" /> : null}
                            <AvatarFallback>{initials(user?.name ?? "?")}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                            <p className="truncate text-xs font-medium">{user?.name}</p>
                            <p className="text-muted-foreground truncate text-[0.625rem]">
                                {user ? roleLabels[user.role] : ""}
                            </p>
                        </div>
                    </button>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Sair"
                        className="hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/20 group-data-[collapsible=icon]:hidden"
                        onClick={async () => (await logout()) && navigate({ to: "/login" })}
                    >
                        <LogOutIcon />
                    </Button>
                </div>
            </SidebarFooter>
            {changing ? <PasswordDialog onClose={() => setChanging(false)} /> : null}
        </Sidebar>
    )
}
