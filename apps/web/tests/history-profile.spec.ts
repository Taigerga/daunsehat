import { expect, test } from "@playwright/test"

const analysis = {
  id: "a1",
  imageUrl: "/uploads/img.jpg",
  heatmapUrl: "/uploads/heat.jpg",
  predictedClassIndex: 30,
  probability: 0.97,
  abstained: false,
  top3: [{ classIndex: 30, className: "Tomato___Late_blight", probability: 0.97 }],
  modelVersion: "v1",
  latencyMs: 123,
  aiExplanation: null,
  feedback: null,
  feedbackClassIndex: null,
  createdAt: new Date().toISOString(),
  disease: {
    id: "d30",
    classIndex: 30,
    className: "Tomato___Late_blight",
    nameId: "Hawar Daun Akhir Tomat (Late Blight)",
    isHealthy: false,
    severity: "HIGH",
    plant: { id: "p-tomat", slug: "tomat", nameId: "Tomat", nameEn: "Tomato" },
    description: "desc",
    symptoms: "s",
    causes: "c",
    prevention: "p",
    treatment: "t",
  },
}

test.describe("riwayat dan profil", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
  })

  test("riwayat menampilkan daftar dan detail", async ({ page }) => {
    await page.route("**/api/v1/analyses?**", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: [analysis], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } }) })
    })
    await page.route("**/api/v1/analyses/a1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: analysis }) })
    })

    await page.goto("/dashboard/riwayat")
    await expect(page.getByRole("heading", { name: /riwayat/i })).toBeVisible()
    await expect(page.getByText(/hawar daun akhir tomat/i)).toBeVisible()
    await page.getByRole("link", { name: /lihat detail/i }).click()
    await expect(page).toHaveURL(/\/dashboard\/riwayat\/a1/)
    await expect(page.getByText(/hawar daun akhir tomat/i)).toBeVisible()
  })

  test("hapus riwayat meminta konfirmasi", async ({ page }) => {
    let deleted = false
    await page.route("**/api/v1/analyses?**", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: deleted ? [] : [analysis], meta: { page: 1, limit: 20, total: deleted ? 0 : 1, totalPages: deleted ? 0 : 1 } }) })
    })
    await page.route("**/api/v1/analyses/a1", async (route) => {
      if (route.request().method() === "DELETE") {
        deleted = true
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { ok: true } }) })
        return
      }
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: analysis }) })
    })

    await page.goto("/dashboard/riwayat")
    await page.getByRole("button", { name: /hapus/i }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.getByRole("button", { name: /konfirmasi hapus/i }).click()
    await expect(page.getByText(/belum ada analisis/i)).toBeVisible()
  })

  test("profil dapat ubah nama dan menampilkan error password salah", async ({ page }) => {
    await page.route("**/api/v1/users/me", async (route) => {
      if (route.request().method() === "PATCH") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { id: "user-1", name: "Nama Baru", email: "user@daunsehat.test", role: "USER" } }) })
        return
      }
      await route.continue()
    })
    await page.route("**/api/v1/users/me/password", async (route) => {
      await route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ success: false, error: { code: "INVALID_PASSWORD", message: "Password saat ini salah." } }) })
    })

    await page.goto("/dashboard/profil")
    await page.getByLabel(/^nama/i).fill("Nama Baru")
    await page.getByRole("button", { name: /simpan profil/i }).click()
    await expect(page.getByText(/profil diperbarui/i).first()).toBeVisible()

    await page.getByLabel(/password saat ini/i).fill("salah")
    await page.getByLabel(/password baru/i).fill("passwordbaru123")
    await page.getByRole("button", { name: /ubah password/i }).click()
    await expect(page.getByText(/password saat ini salah/i)).toBeVisible()
  })

  test("hapus akun butuh ketik HAPUS lalu redirect", async ({ page }) => {
    await page.route("**/api/v1/users/me", async (route) => {
      if (route.request().method() === "DELETE") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { ok: true } }) })
        return
      }
      await route.continue()
    })

    await page.goto("/dashboard/profil")
    await page.getByRole("button", { name: /hapus akun/i }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const confirm = page.getByRole("button", { name: /konfirmasi hapus akun/i })
    await expect(confirm).toBeDisabled()
    await page.getByLabel(/ketik hapus/i).fill("HAPUS")
    await expect(confirm).toBeEnabled()
    await confirm.click()
    await expect(page).toHaveURL(/\/$/)
  })
})
