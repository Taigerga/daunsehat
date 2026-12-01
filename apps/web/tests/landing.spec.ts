import { expect, test } from "@playwright/test"

test("beranda memuat headline utama", async ({ page }) => {
  await page.goto("/")

  await expect(
    page.getByRole("heading", { level: 1, name: /deteksi penyakit daun/i }),
  ).toBeVisible()
})

test("CTA utama mengarah ke analisis dashboard", async ({ page }) => {
  await page.goto("/")

  const cta = page.getByRole("link", { name: "Coba Deteksi" })
  await expect(cta).toBeVisible()
  await expect(cta).toHaveAttribute("href", "/dashboard/analisis")
})

test("CTA katalog mengarah ke halaman tanaman", async ({ page }) => {
  await page.goto("/")

  const cta = page.getByRole("link", { name: "Lihat Tanaman" })
  await expect(cta).toBeVisible()
  await expect(cta).toHaveAttribute("href", "/tanaman")
})

test("catatan laboratorium tampil bersama statistik cakupan", async ({ page }) => {
  await page.goto("/")

  const stats = page.locator("[data-accuracy-stats]")
  await expect(stats).toContainText("38")
  await expect(stats).toContainText("14")
  await expect(stats).toContainText("hitungan detik")
  await expect(stats).toContainText(/laboratorium/i)
})

test("pemindai menampilkan contoh hasil yang diberi label ilustrasi", async ({ page }) => {
  await page.goto("/")

  const chip = page.locator("[data-scanner-result]")
  await expect(chip).toBeVisible()
  await expect(chip).toContainText(/ilustrasi/i)
  await expect(chip).toContainText(/Hawar daun/i)
})

test("animasi pemindai berjalan normal dan mati saat reduced motion", async ({ page }) => {
  await page.goto("/")
  const line = page.locator("[data-scan-line]")
  await expect(line).toBeVisible()
  const normalDuration = await line.evaluate(
    (element) => getComputedStyle(element).animationDuration,
  )
  expect(normalDuration).not.toBe("0s")

  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.reload()
  const reducedDuration = await line.evaluate(
    (element) => getComputedStyle(element).animationDuration,
  )
  expect(["0s", "0ms"]).toContain(reducedDuration)
})
