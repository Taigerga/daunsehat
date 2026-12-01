"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { updateProfileSchema, type UpdateProfileInput } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

import { apiClient, ApiError } from "@/lib/api-client"

export function ProfileForm({ defaultName }: { defaultName: string }) {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: defaultName },
  })

  async function onSubmit(values: UpdateProfileInput) {
    setFormError(null)
    try {
      await apiClient("/users/me", { method: "PATCH", body: JSON.stringify(values) })
      toast.success("Profil diperbarui.")
      router.refresh()
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : "Gagal memperbarui profil.")
    }
  }

  const nameError = form.formState.errors.name?.message
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <FieldGroup>
        <Field data-invalid={Boolean(nameError)}>
          <FieldLabel htmlFor="name">Nama</FieldLabel>
          <Input id="name" aria-invalid={Boolean(nameError)} {...form.register("name")} />
          <FieldError errors={nameError ? [{ message: nameError }] : formError ? [{ message: formError }] : undefined} />
        </Field>
      </FieldGroup>
      <Button type="submit" className="rounded-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Menyimpan..." : "Simpan profil"}
      </Button>
    </form>
  )
}
