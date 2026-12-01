import { expect, test } from "@playwright/test"

test.describe("dashboard", () => {
  test("user melihat menu dashboard tanpa menu admin", async ({ page }) => {
    await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
    await page.goto("/dashboard")

    await expect(page.getByRole("heading", { name: /ringkasan/i })).toBeVisible()
    await expect(page.locator('[data-nav-item="Ringkasan"]')).toBeVisible()
    await expect(page.locator('[data-nav-item="Analisis baru"]')).toBeVisible()
    await expect(page.locator('[data-nav-item="Riwayat"]')).toBeVisible()
    await expect(page.locator('[data-nav-item="Chat"]')).toBeVisible()
    await expect(page.locator('[data-nav-item="Profil"]')).toBeVisible()
    await expect(page.locator('[data-nav-item="Ringkasan admin"]')).toHaveCount(0)
  })

  test("ringkasan menampilkan empty state saat belum ada analisis", async ({ page }) => {
    await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
    await page.goto("/dashboard")

    await expect(page.getByText(/belum ada analisis/i)).toBeVisible()
    await expect(page.getByRole("link", { name: /mulai analisis/i })).toBeVisible()
  })

  test("sidebar collapse tersimpan setelah reload", async ({ page }) => {
    await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
    await page.goto("/dashboard")

    const sidebar = page.locator("aside[data-collapsed]")
    await expect(sidebar).toHaveAttribute("data-collapsed", "false")
    await page.getByRole("button", { name: /tutup sidebar/i }).click()
    await expect(sidebar).toHaveAttribute("data-collapsed", "true")

    await page.reload()
    await expect(page.locator("aside[data-collapsed]")).toHaveAttribute("data-collapsed", "true")
  })

  test("admin dapat membuka dashboard dan admin memiliki menu admin", async ({ page }) => {
    await page.context().addCookies([{ name: "ds_access", value: "admin-token", domain: "127.0.0.1", path: "/" }])
    await page.goto("/dashboard")
    await expect(page.getByRole("heading", { name: /ringkasan/i })).toBeVisible()

    await page.goto("/admin")
    await expect(page.locator('[data-nav-item="Ringkasan admin"]')).toBeVisible()
    await expect(page.locator('[data-nav-item="Pengguna"]')).toBeVisible()
  })

  test("user yang membuka admin diarahkan ke dashboard dengan pesan akses ditolak", async ({ page }) => {
    await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
    await page.goto("/admin")

    await expect(page).toHaveURL(/\/dashboard/)
    await expect(page.getByText(/akses ditolak/i).first()).toBeVisible()
  })
})
