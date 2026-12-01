"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"

import { registerSchema, type RegisterInput } from "@workspace/shared"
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

export function RegisterForm() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  })

  async function onSubmit(values: RegisterInput) {
    setFormError(null)
    try {
      await apiClient("/auth/register", {
        method: "POST",
        body: JSON.stringify(values),
      })
      router.push("/dashboard")
      router.refresh()
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message)
      } else {
        setFormError("Terjadi kesalahan. Coba lagi.")
      }
    }
  }

  const nameError = form.formState.errors.name?.message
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
        <Field data-invalid={Boolean(nameError)}>
          <FieldLabel htmlFor="name">Nama</FieldLabel>
          <Input
            id="name"
            autoComplete="name"
            aria-invalid={Boolean(nameError)}
            {...form.register("name")}
          />
          <FieldError errors={nameError ? [{ message: nameError }] : undefined} />
        </Field>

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
            autoComplete="new-password"
            aria-invalid={Boolean(passwordError)}
            {...form.register("password")}
          />
          <FieldError errors={passwordError ? [{ message: passwordError }] : undefined} />
        </Field>
      </FieldGroup>

      <Button type="submit" className="w-full rounded-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Memproses..." : "Daftar"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-medium text-primary underline-offset-4 hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  )
}
