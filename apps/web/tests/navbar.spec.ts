import { expect, test } from "@playwright/test"

test("header terlihat di beranda", async ({ page }) => {
  await page.goto("/")

  await expect(page.getByRole("banner")).toBeVisible()
  await expect(page.getByRole("link", { name: "DaunSehat" })).toBeVisible()
})

test("tautan Tanaman memindah ke rute tanaman", async ({ page }) => {
  await page.goto("/")

  await page.getByRole("link", { name: "Tanaman" }).first().click()

  await expect(page).toHaveURL(/\/tanaman$/)
})

test("tombol tema mengubah kelas pada html", async ({ page }) => {
  await page.goto("/")
  const root = page.locator("html")
  const before = await root.getAttribute("class")

  await page.getByRole("button", { name: "Ubah tema" }).click()

  await expect.poll(() => root.getAttribute("class")).not.toBe(before)
  expect(await root.getAttribute("class")).toMatch(/dark|light/)
})

test.describe("pada viewport 390px", () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test("tombol menu membuka sheet navigasi", async ({ page }) => {
    await page.goto("/")
    const menuButton = page.getByRole("button", { name: "Buka menu" })

    await expect(menuButton).toBeVisible()
    await menuButton.click()

    await expect(page.getByRole("dialog")).toBeVisible()
  })
})
