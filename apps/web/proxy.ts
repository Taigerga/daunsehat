import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const ACCESS_COOKIE = "ds_access"

export function proxy(request: NextRequest) {
  const hasAccess = request.cookies.has(ACCESS_COOKIE)
  if (hasAccess) return NextResponse.next()

  const loginUrl = new URL("/masuk", request.url)
  loginUrl.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`)
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
}
