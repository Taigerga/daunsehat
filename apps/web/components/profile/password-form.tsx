"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { changePasswordSchema, type ChangePasswordInput } from "@workspace/shared"
import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { apiClient, ApiError } from "@/lib/api-client"

export function PasswordForm() {
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  })

  async function onSubmit(values: ChangePasswordInput) {
    setFormError(null)
    try {
      await apiClient("/users/me/password", { method: "PATCH", body: JSON.stringify(values) })
      toast.success("Password diperbarui.")
      form.reset()
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Gagal memperbarui password.")
    }
  }

  const currentError = form.formState.errors.currentPassword?.message
  const newError = form.formState.errors.newPassword?.message

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      {formError ? (
        <Alert variant="destructive"><AlertDescription>{formError}</AlertDescription></Alert>
      ) : null}
      <FieldGroup>
        <Field data-invalid={Boolean(currentError)}>
          <FieldLabel htmlFor="currentPassword">Password saat ini</FieldLabel>
          <Input id="currentPassword" type="password" aria-invalid={Boolean(currentError)} {...form.register("currentPassword")} />
          <FieldError errors={currentError ? [{ message: currentError }] : undefined} />
        </Field>
        <Field data-invalid={Boolean(newError)}>
          <FieldLabel htmlFor="newPassword">Password baru</FieldLabel>
          <Input id="newPassword" type="password" aria-invalid={Boolean(newError)} {...form.register("newPassword")} />
          <FieldError errors={newError ? [{ message: newError }] : undefined} />
        </Field>
      </FieldGroup>
      <Button type="submit" className="rounded-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Menyimpan..." : "Ubah password"}
      </Button>
    </form>
  )
}
