/* global process */
import http from "node:http"

const port = Number(process.env.MOCK_API_PORT ?? 4001) // eslint-disable-line turbo/no-undeclared-env-vars

function json(res, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "http://127.0.0.1:3000",
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "content-type,authorization",
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    ...extraHeaders,
  })
  res.end(payload)
}

function parseCookies(req) {
  const raw = req.headers.cookie ?? ""
  return Object.fromEntries(
    raw
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const idx = part.indexOf("=")
        return idx === -1 ? [part, ""] : [part.slice(0, idx), decodeURIComponent(part.slice(idx + 1))]
      }),
  )
}

function getUser(cookies) {
  const token = cookies.ds_access
  if (!token) return null
  if (token === "admin-token") {
    return { id: "admin-1", name: "Admin", email: "admin@daunsehat.test", role: "ADMIN" }
  }
  return { id: "user-1", name: "Pengguna", email: "user@daunsehat.test", role: "USER" }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`)
  const cookies = parseCookies(req)

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": "http://127.0.0.1:3000",
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "content-type,authorization",
      "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    })
    res.end()
    return
  }

  if (url.pathname === "/api/v1/auth/me") {
    const user = getUser(cookies)
    if (!user) return json(res, 401, { success: false, error: { code: "UNAUTHORIZED", message: "Sesi tidak valid." } })
    return json(res, 200, { success: true, data: user })
  }

  if (url.pathname === "/api/v1/analyses") {
    const user = getUser(cookies)
    if (!user) return json(res, 401, { success: false, error: { code: "UNAUTHORIZED", message: "Sesi tidak valid." } })
    return json(res, 200, {
      success: true,
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    })
  }

  if (url.pathname === "/api/v1/auth/refresh") {
    return json(res, 401, { success: false, error: { code: "UNAUTHORIZED", message: "Refresh token tidak valid." } })
  }

  return json(res, 404, { success: false, error: { code: "NOT_FOUND", message: "Not found" } })
})

server.listen(port, "127.0.0.1", () => {
  console.log(`mock-api listening on ${port}`)
})
