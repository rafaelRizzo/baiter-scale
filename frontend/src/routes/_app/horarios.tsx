// Horários de atendimento por tipo de dia.
import { createFileRoute } from "@tanstack/react-router"
import { HoursForm } from "@/components/Settings/hours-form"
import { SettingsPage } from "@/components/Settings/settings-list"
import { useSettings } from "@/hooks/use-data"
import { requireAdmin } from "@/lib/require-admin"

export const Route = createFileRoute("/_app/horarios")({ beforeLoad: requireAdmin, component: HoursPage })

function HoursPage() {
    const { data: settings } = useSettings()

    return (
        <SettingsPage title="Horários" description="Quando há atendimento">
            {settings ? <HoursForm hours={settings.hours} /> : null}
        </SettingsPage>
    )
}
