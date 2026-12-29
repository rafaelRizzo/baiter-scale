// Tela de entrada.
import { zodResolver } from "@hookform/resolvers/zod"
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router"
import { useReducedMotion } from "motion/react"
import { useForm } from "react-hook-form"
import { FormTextField } from "@/components/form/form-text-field"
import { Button } from "@/components/ui/button"
import { Dither } from "@/components/ui/dither"
import { FieldGroup } from "@/components/ui/field"
import { type LoginForm, loadSession, loginSchema, setupQueryOptions, useAuth } from "@/hooks/use-auth"

export const Route = createFileRoute("/login")({
    beforeLoad: async ({ context }) => {
        const user = await loadSession(context.queryClient).catch(() => null)
        if (user) throw redirect({ to: "/" })
        const needsSetup = await context.queryClient.fetchQuery(setupQueryOptions).catch(() => false)
        if (needsSetup) throw redirect({ to: "/setup" })
    },
    component: LoginPage,
})

function LoginPage() {
    const { login } = useAuth()
    const navigate = useNavigate()
    const reduce = useReducedMotion()
    const form = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { login: "", password: "" } })

    return (
        <main className="relative flex min-h-svh items-center justify-center overflow-hidden p-6">
            {/* a máscara abre um respiro no meio, onde fica o formulário */}
            <Dither
                pattern="aurora"
                dotSize={2}
                speed={reduce ? 0 : 1}
                className="[mask-image:radial-gradient(circle_at_center,transparent_20%,#000_80%)] text-emerald-600 dark:text-emerald-400"
            />
            <form
                noValidate
                className="bg-card relative w-full max-w-sm rounded-2xl border p-8"
                onSubmit={form.handleSubmit(async (values) => {
                    if (await login(values)) await navigate({ to: "/" })
                })}
            >
                <FieldGroup>
                    <div className="flex flex-col items-center gap-2 text-center">
                        <img src="/logo.svg" alt="" className="size-12" />
                        <h1 className="text-2xl font-semibold">BAITER scale</h1>
                        <p className="text-muted-foreground text-sm">Entre com o seu usuário</p>
                    </div>
                    <FormTextField
                        control={form.control}
                        name="login"
                        maxLength={60}
                        label="Usuário"
                        autoComplete="username"
                    />
                    <FormTextField
                        control={form.control}
                        name="password"
                        label="Senha"
                        type="password"
                        autoComplete="current-password"
                    />
                    <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Entrando..." : "Entrar"}
                    </Button>
                </FieldGroup>
            </form>
        </main>
    )
}
