"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import { loginSchema, type LoginInput } from "@workspace/shared"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { apiClient, ApiError } from "@/lib/api-client"

type AuthUser = { role: "USER" | "ADMIN" }

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = searchParams.get("next")
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  async function onSubmit(values: LoginInput) {
    setFormError(null)
    try {
      const user = await apiClient<AuthUser>("/auth/login", {
        method: "POST",
        body: JSON.stringify(values),
      })
      const fallback = user.role === "ADMIN" ? "/admin" : "/dashboard"
      const target = next && next.startsWith("/") ? next : fallback
      router.push(target)
      router.refresh()
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message)
      } else {
        setFormError("Terjadi kesalahan. Coba lagi.")
      }
    }
  }

  const emailError = form.formState.errors.email?.message
  const passwordError = form.formState.errors.password?.message

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {formError ? (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      <FieldGroup>
        <Field data-invalid={Boolean(emailError)}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(emailError)}
            {...form.register("email")}
          />
          <FieldError errors={emailError ? [{ message: emailError }] : undefined} />
        </Field>

        <Field data-invalid={Boolean(passwordError)}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={Boolean(passwordError)}
            {...form.register("password")}
          />
          <FieldError errors={passwordError ? [{ message: passwordError }] : undefined} />
        </Field>
      </FieldGroup>

      <Button type="submit" className="w-full rounded-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Memproses..." : "Masuk"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-medium text-primary underline-offset-4 hover:underline">
          Daftar
        </Link>
      </p>
    </form>
  )
}
