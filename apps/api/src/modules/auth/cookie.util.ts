import type { CookieOptions, Response } from "express";

export const ACCESS_COOKIE = "ds_access";
export const REFRESH_COOKIE = "ds_refresh";

const isProduction = process.env.NODE_ENV === "production";

const BASE_OPTIONS: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
};

export const accessCookieOptions: CookieOptions = {
  ...BASE_OPTIONS,
  path: "/",
  maxAge: 15 * 60 * 1000,
};

// Refresh cookie hanya dikirim ke endpoint auth, bukan ke seluruh API.
export const refreshCookieOptions: CookieOptions = {
  ...BASE_OPTIONS,
  path: "/api/v1/auth",
  maxAge: 30 * 24 * 60 * 60 * 1000,
};

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

export function setAuthCookies(response: Response, tokens: TokenPair): void {
  response.cookie(ACCESS_COOKIE, tokens.accessToken, accessCookieOptions);
  response.cookie(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions);
}

export function clearAuthCookies(response: Response): void {
  response.clearCookie(ACCESS_COOKIE, { ...accessCookieOptions, maxAge: undefined });
  response.clearCookie(REFRESH_COOKIE, { ...refreshCookieOptions, maxAge: undefined });
}
