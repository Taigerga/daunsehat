import { expect, test } from "@playwright/test"

const conv = { id: "c1", title: "Percakapan baru", analysisId: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }

test.describe("chat", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().addCookies([{ name: "ds_access", value: "test-token", domain: "127.0.0.1", path: "/" }])
  })

  test("kirim teks menampilkan bubble user dan delta asisten", async ({ page }) => {
    await page.route("**/api/v1/conversations?**", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: [conv], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } }) })
    })
    await page.route("**/api/v1/conversations/c1", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { ...conv, messages: [] } }) })
        return
      }
      await route.continue()
    })
    await page.route("**/api/v1/conversations/c1/messages", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "text/event-stream",
          body:
            `event: meta\ndata: {"conversationId":"c1","assistantMessageId":"m2"}\n\n` +
            `event: delta\ndata: {"text":"Halo "}\n\n` +
            `event: delta\ndata: {"text":"dunia"}\n\n` +
            `event: done\ndata: {"text":"Halo dunia"}\n\n`,
        })
        return
      }
      await route.continue()
    })

    await page.goto("/dashboard/chat/c1")
    await page.getByPlaceholder(/tulis pesan/i).fill("Hai")
    await page.getByRole("button", { name: /kirim/i }).click()

    await expect(page.getByText("Hai")).toBeVisible()
    await expect(page.getByText(/halo dunia/i)).toBeVisible()
  })

  test("daftar percakapan menampilkan empty state dan bisa buat baru", async ({ page }) => {
    let created = false
    await page.route("**/api/v1/conversations?**", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: created ? [conv] : [], meta: { page: 1, limit: 20, total: created ? 1 : 0, totalPages: created ? 1 : 0 } }) })
    })
    await page.route("**/api/v1/conversations", async (route) => {
      if (route.request().method() === "POST") {
        created = true
        await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ success: true, data: conv }) })
        return
      }
      await route.continue()
    })
    await page.route("**/api/v1/conversations/c1", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: { ...conv, messages: [] } }) })
    })

    await page.goto("/dashboard/chat")
    await expect(page.getByText(/belum ada percakapan/i)).toBeVisible()
    await page.getByRole("button", { name: /percakapan baru/i }).click()
    await expect(page).toHaveURL(/\/dashboard\/chat\/c1/)
  })
})
