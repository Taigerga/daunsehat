import { expect, test } from "@playwright/test"

test.describe("katalog tanaman", () => {
  test("/tanaman menampilkan 14 kartu tanaman", async ({ page }) => {
    await page.goto("/tanaman")

    await expect(page.getByRole("heading", { level: 1, name: /tanaman/i })).toBeVisible()
    await expect(page.locator("[data-plant-card]")).toHaveCount(14)
  })

  test("pencarian tomat menyisakan 1 tanaman", async ({ page }) => {
    await page.goto("/tanaman")

    await page.getByRole("searchbox", { name: /cari tanaman/i }).fill("tomat")

    await expect(page.locator("[data-plant-card]")).toHaveCount(1)
    await expect(page.locator("[data-plant-card]").first()).toContainText(/tomat/i)
  })

  test("filter hanya sehat menampilkan tanaman tanpa penyakit", async ({ page }) => {
    await page.goto("/tanaman")

    await page.getByRole("button", { name: /hanya sehat/i }).click()

    const cards = page.locator("[data-plant-card]")
    await expect(cards).toHaveCount(3)
    await expect(page.locator("[data-plant-card]", { hasText: /blueberry/i })).toHaveCount(1)
    await expect(page.locator("[data-plant-card]", { hasText: /raspberry|frambos/i })).toHaveCount(1)
    await expect(page.locator("[data-plant-card]", { hasText: /kedelai|soybean/i })).toHaveCount(1)
  })

  test("/tanaman/tomat memuat 10 kelas", async ({ page }) => {
    await page.goto("/tanaman/tomat")

    await expect(page.getByRole("heading", { level: 1, name: /tomat/i })).toBeVisible()
    await expect(page.locator("[data-disease-item]")).toHaveCount(10)
  })

  test("/tanaman/paprika memuat 2 kelas", async ({ page }) => {
    await page.goto("/tanaman/paprika")

    await expect(page.getByRole("heading", { level: 1, name: /paprika/i })).toBeVisible()
    await expect(page.locator("[data-disease-item]")).toHaveCount(2)
  })
})

test.describe("halaman publik", () => {
  test("/fitur dapat diakses", async ({ page }) => {
    await page.goto("/fitur")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  })

  test("/tentang dapat diakses", async ({ page }) => {
    await page.goto("/tentang")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  })

  test("/faq dapat diakses", async ({ page }) => {
    await page.goto("/faq")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  })
})