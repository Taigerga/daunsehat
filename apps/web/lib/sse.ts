import { ApiError } from "./api-client"

type SseHandlers<TDone = unknown> = {
  onMeta?: (data: unknown) => void
  onDelta?: (text: string) => void
  onDone?: (data: TDone) => void
  onError?: (error: ApiError) => void
}

function getApiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1"
}

export async function postSse<TDone = unknown>(
  path: string,
  body: BodyInit | Record<string, unknown>,
  handlers: SseHandlers<TDone>,
  signal?: AbortSignal,
): Promise<void> {
  const url = path.startsWith("http") ? path : `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData
  const headers = new Headers()
  let payload: BodyInit

  if (isFormData) {
    payload = body
  } else if (typeof body === "string" || body instanceof Blob || body instanceof URLSearchParams) {
    payload = body
  } else {
    headers.set("Content-Type", "application/json")
    payload = JSON.stringify(body)
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: payload,
    credentials: "include",
    signal,
  })

  if (!response.ok) {
    let message = "Permintaan gagal."
    let code = "REQUEST_FAILED"
    try {
      const data = (await response.json()) as { error?: { code?: string; message?: string } }
      code = data.error?.code ?? code
      message = data.error?.message ?? message
    } catch {
      // ignore parse error
    }
    throw new ApiError({ code, message, status: response.status })
  }

  if (!response.body) {
    throw new ApiError({ code: "SSE_NO_BODY", message: "Respons streaming kosong.", status: response.status })
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let eventName = "message"
  let dataLines: string[] = []

  const flush = () => {
    if (dataLines.length === 0) return
    const raw = dataLines.join("\n")
    dataLines = []
    let parsed: unknown = raw
    try {
      parsed = JSON.parse(raw)
    } catch {
      // keep raw
    }

    if (eventName === "meta") handlers.onMeta?.(parsed)
    if (eventName === "delta") {
      const text = typeof parsed === "object" && parsed && "text" in parsed ? String((parsed as { text?: unknown }).text ?? "") : String(parsed)
      handlers.onDelta?.(text)
    }
    if (eventName === "done") handlers.onDone?.(parsed as TDone)
    if (eventName === "error") {
      const err = typeof parsed === "object" && parsed ? (parsed as { code?: string; message?: string }) : {}
      handlers.onError?.(new ApiError({ code: err.code ?? "SSE_ERROR", message: err.message ?? "Terjadi kesalahan streaming.", status: 200 }))
    }
    eventName = "message"
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n")

    let idx: number
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx)
      buffer = buffer.slice(idx + 1)

      if (line === "") {
        flush()
        continue
      }
      if (line.startsWith(":")) continue
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim()
        continue
      }
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart())
      }
    }
  }

  if (buffer.length > 0) {
    if (buffer.startsWith("data:")) dataLines.push(buffer.slice(5).trimStart())
  }
  flush()
}
