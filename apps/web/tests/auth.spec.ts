import { expect, test } from "@playwright/test"

test.describe("auth", () => {
  test("form masuk memvalidasi input", async ({ page }) => {
    await page.goto("/masuk")

    await page.getByRole("button", { name: /^masuk$/i }).click()

    await expect(page.getByText(/format email tidak valid/i)).toBeVisible()
    await expect(page.getByText(/password wajib diisi/i)).toBeVisible()
  })

  test("form daftar memvalidasi password pendek", async ({ page }) => {
    await page.goto("/daftar")

    await page.getByLabel(/nama/i).fill("A")
    await page.getByLabel(/^email/i).fill("user@example.com")
    await page.getByLabel(/^password/i).fill("pendek")
    await page.getByRole("button", { name: /^daftar$/i }).click()

    await expect(page.getByText(/nama minimal 2 karakter/i)).toBeVisible()
    await expect(page.getByText(/password minimal 8 karakter/i)).toBeVisible()
  })

  test("login salah menampilkan pesan error", async ({ page }) => {
    await page.route("**/api/v1/auth/login", async (route) => {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          success: false,
          error: { code: "INVALID_CREDENTIALS", message: "Email atau password salah." },
        }),
      })
    })

    await page.goto("/masuk")
    await page.getByLabel(/^email/i).fill("user@example.com")
    await page.getByLabel(/^password/i).fill("passwordsalah")
    await page.getByRole("button", { name: /^masuk$/i }).click()

    await expect(page.getByRole("alert").filter({ hasText: /email atau password salah/i })).toBeVisible()
  })

  test("akses /dashboard anonim diarahkan ke masuk", async ({ page }) => {
    await page.goto("/dashboard")
    await expect(page).toHaveURL(/\/masuk\?next=%2Fdashboard/)
  })

  test("login sukses mengarahkan user ke dashboard", async ({ page }) => {
    await page.route("**/api/v1/auth/login", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: { id: "u1", name: "User", email: "user@example.com", role: "USER" },
        }),
      })
    })

    await page.goto("/masuk")
    await page.getByLabel(/^email/i).fill("user@example.com")
    await page.getByLabel(/^password/i).fill("password123")
    await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
    await page.getByRole("button", { name: /^masuk$/i }).click()

    await expect(page).toHaveURL(/\/dashboard/)
  })
})
