import { expect, test, type Page } from "@playwright/test"

const mockAnalysis = {
  id: "a1",
  imageUrl: "/uploads/img.jpg",
  heatmapUrl: "/uploads/heat.jpg",
  predictedClassIndex: 30,
  probability: 0.97,
  abstained: false,
  top3: [
    { classIndex: 30, className: "Tomato___Late_blight", probability: 0.97 },
    { classIndex: 29, className: "Tomato___Early_blight", probability: 0.02 },
    { classIndex: 37, className: "Tomato___healthy", probability: 0.01 },
  ],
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
    description: "Penyakit serius pada tomat.",
    symptoms: "Bercak basah.",
    causes: "Phytophthora infestans.",
    prevention: "Sirkulasi udara.",
    treatment: "Fungisida.",
  },
}

async function login(page: Page) {
  await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
}

test.describe("analysis", () => {
  test("uploader menolak file besar dan tipe salah", async ({ page }) => {
    await login(page)
    await page.goto("/dashboard/analisis")

    const input = page.locator('input[type="file"]')
    await input.setInputFiles({
      name: "big.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.alloc(8 * 1024 * 1024 + 1),
    })
    await expect(page.getByRole("alert").filter({ hasText: /maksimal 8 mb/i })).toBeVisible()

    await input.setInputFiles({
      name: "note.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hello"),
    })
    await expect(page.getByRole("alert").filter({ hasText: /jpg, png, atau webp/i })).toBeVisible()
  })

  test("hasil abstain menampilkan tidak yakin dan menyembunyikan kepastian knowledge", async ({ page }) => {
    await login(page)
    await page.route("**/api/v1/analyses", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: { ...mockAnalysis, abstained: true, probability: 0.42, disease: { ...mockAnalysis.disease, nameId: "Hawar Daun Akhir Tomat (Late Blight)" } },
          }),
        })
        return
      }
      await route.continue()
    })

    await page.goto("/dashboard/analisis")
    await page.locator('input[type="file"]').setInputFiles({ name: "leaf.jpg", mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) })
    await page.getByRole("button", { name: /analisis/i }).click()

    await expect(page.getByText(/tidak yakin/i).first()).toBeVisible()
    await expect(page.getByText(/ambil foto ulang/i)).toBeVisible()
    await expect(page.getByText(/bukan kepastian/i)).toHaveCount(0)
  })

  test("explain SSE menampilkan delta dan mengaktifkan lanjut chat", async ({ page }) => {
    await login(page)
    await page.route("**/api/v1/analyses", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ success: true, data: mockAnalysis }) })
        return
      }
      await route.continue()
    })
    await page.route("**/api/v1/analyses/a1/explain", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: `event: meta\ndata: {"analysisId":"a1"}\n\n` +
          `event: delta\ndata: {"text":"Hasil menunjukkan "}\n\n` +
          `event: delta\ndata: {"text":"hawar daun."}\n\n` +
          `event: done\ndata: {"text":"Hasil menunjukkan hawar daun."}\n\n`,
      })
    })
    await page.route("**/api/v1/conversations", async (route) => {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: { id: "c1", title: "Chat", analysisId: "a1", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } }),
      })
    })

    await page.goto("/dashboard/analisis")
    await page.locator('input[type="file"]').setInputFiles({ name: "leaf.jpg", mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) })
    await page.getByRole("button", { name: /^analisis$/i }).click()
    await expect(page.getByText(/hawar daun akhir tomat/i)).toBeVisible()

    await page.getByRole("button", { name: /jelaskan lebih lanjut/i }).click()
    await expect(page.getByText(/hasil menunjukkan hawar daun/i)).toBeVisible()
    await page.getByRole("button", { name: /lanjutkan di chat/i }).click()
    await expect(page).toHaveURL(/\/dashboard\/chat\/c1/)
  })

  test("explain error menampilkan pesan ramah dan hasil tetap tampil", async ({ page }) => {
    await login(page)
    await page.route("**/api/v1/analyses", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ success: true, data: mockAnalysis }) })
        return
      }
      await route.continue()
    })
    await page.route("**/api/v1/analyses/a1/explain", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: `event: error\ndata: {"code":"AI_UNAVAILABLE","message":"Layanan AI sedang tidak tersedia."}\n\n`,
      })
    })

    await page.goto("/dashboard/analisis")
    await page.locator('input[type="file"]').setInputFiles({ name: "leaf.jpg", mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) })
    await page.getByRole("button", { name: /^analisis$/i }).click()
    await page.getByRole("button", { name: /jelaskan lebih lanjut/i }).click()

    await expect(page.getByRole("alert").filter({ hasText: /tidak tersedia|coba lagi/i }).first()).toBeVisible()
    await expect(page.getByText(/hawar daun akhir tomat/i)).toBeVisible()
  })

  test("feedback salah membuka dialog dan submit sukses", async ({ page }) => {
    await login(page)
    await page.route("**/api/v1/analyses", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ success: true, data: mockAnalysis }) })
        return
      }
      await route.continue()
    })
    await page.route("**/api/v1/diseases?**", async (route) => {
      const items = Array.from({ length: 38 }, (_, i) => ({
        id: `d${i}`,
        classIndex: i,
        className: `Class_${i}`,
        nameId: `Penyakit ${i}`,
        isHealthy: i === 37,
        severity: "LOW",
        plant: { id: "p1", slug: "tomat", nameId: "Tomat", nameEn: "Tomato" },
      }))
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: items, meta: { page: 1, limit: 50, total: 38, totalPages: 1 } }) })
    })
    await page.route("**/api/v1/analyses/a1/feedback", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { ok: true } }) })
    })

    await page.goto("/dashboard/analisis")
    await page.locator('input[type="file"]').setInputFiles({ name: "leaf.jpg", mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) })
    await page.getByRole("button", { name: /^analisis$/i }).click()
    await page.getByRole("button", { name: /salah/i }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.getByRole("option")).toHaveCount(38)
    await page.getByRole("option").nth(1).click()
    await page.getByRole("button", { name: /kirim feedback/i }).click()
    await expect(page.getByText(/terima kasih|feedback/i).first()).toBeVisible()
  })
})
