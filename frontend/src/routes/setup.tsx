// Primeiro acesso: cria o super admin em um banco novo. Pede o código definido no servidor.
import { zodResolver } from "@hookform/resolvers/zod"
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { FormTextField } from "@/components/form/form-text-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { setupQueryOptions, useAuth } from "@/hooks/use-auth"

export const Route = createFileRoute("/setup")({
    beforeLoad: async ({ context }) => {
        if (!(await context.queryClient.fetchQuery(setupQueryOptions))) throw redirect({ to: "/login" })
    },
    component: SetupPage,
})

const schema = z
    .object({
        code: z.string().min(1, "Informe o código").max(128),
        name: z.string().trim().min(1, "Informe o nome").max(80),
        login: z
            .string()
            .trim()
            .toLowerCase()
            .regex(/^[a-z0-9._-]{3,60}$/, "De 3 a 60 letras sem acento, números, ponto ou traço"),
        password: z.string().min(8, "Mínimo de 8 caracteres").max(128),
        confirmation: z.string().max(128),
    })
    .refine((v) => v.password === v.confirmation, { path: ["confirmation"], message: "As senhas não conferem" })

function SetupPage() {
    const { setup } = useAuth()
    const navigate = useNavigate()
    const form = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: { code: "", name: "", login: "", password: "", confirmation: "" },
    })

    return (
        <main className="flex min-h-svh items-center justify-center p-6">
            <form
                noValidate
                className="bg-card w-full max-w-sm rounded-2xl border p-8"
                onSubmit={form.handleSubmit(async ({ confirmation: _, ...values }) => {
                    if (await setup(values)) await navigate({ to: "/" })
                })}
            >
                <FieldGroup>
                    <div className="flex flex-col items-center gap-2 text-center">
                        <img src="/logo.svg" alt="" className="size-12" />
                        <h1 className="text-2xl font-semibold">Primeiro acesso</h1>
                        <p className="text-muted-foreground text-sm">Crie o super admin</p>
                    </div>
                    <FormTextField control={form.control} name="code" label="Código de instalação" type="password" />
                    <FormTextField control={form.control} name="name" maxLength={80} label="Nome" autoComplete="name" />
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
                        autoComplete="new-password"
                    />
                    <FormTextField
                        control={form.control}
                        name="confirmation"
                        label="Repita a senha"
                        type="password"
                        autoComplete="new-password"
                    />
                    <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? "Criando..." : "Criar e entrar"}
                    </Button>
                </FieldGroup>
            </form>
        </main>
    )
}
