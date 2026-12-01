import type { ApiResponse } from "@workspace/shared"

export class ApiError extends Error {
  code: string
  status: number
  details?: unknown

  constructor(params: { code: string; message: string; status: number; details?: unknown }) {
    super(params.message)
    this.name = "ApiError"
    this.code = params.code
    this.status = params.status
    this.details = params.details
  }
}

function getApiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
}

let refreshPromise: Promise<boolean> | null = null

async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        })
        return response.ok
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
  }
  return refreshPromise
}

export async function apiClient<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = path.startsWith("http") ? path : `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`

  const headers = new Headers(init.headers)
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData
  if (!isFormData && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  const doFetch = () =>
    fetch(url, {
      ...init,
      headers,
      credentials: "include",
    })

  let response = await doFetch()

  if (response.status === 401 && !path.includes("/auth/refresh") && !path.includes("/auth/login")) {
    const refreshed = await refreshSession()
    if (refreshed) {
      response = await doFetch()
    }
  }

  const contentType = response.headers.get("content-type") ?? ""
  const isJson = contentType.includes("application/json")
  const body = isJson ? ((await response.json()) as ApiResponse<T>) : null

  if (!response.ok) {
    const error = body && !body.success ? body.error : null
    throw new ApiError({
      code: error?.code ?? "REQUEST_FAILED",
      message: error?.message ?? "Permintaan gagal.",
      status: response.status,
      details: error?.details,
    })
  }

  if (!body) {
    return undefined as T
  }

  if (!body.success) {
    throw new ApiError({
      code: body.error.code,
      message: body.error.message,
      status: response.status,
      details: body.error.details,
    })
  }

  return body.data
}
