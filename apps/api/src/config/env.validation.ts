const REQUIRED_ENV = [
  "DATABASE_URL",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "WEB_ORIGIN",
  "ML_SERVICE_URL",
  "ML_INTERNAL_KEY",
] as const;

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const missing = REQUIRED_ENV.filter((key) => String(config[key] ?? "").trim().length === 0);
  if (missing.length > 0) {
    throw new Error(`Environment wajib belum diisi: ${missing.join(", ")}`);
  }

  const accessSecret = String(config.JWT_ACCESS_SECRET);
  const refreshSecret = String(config.JWT_REFRESH_SECRET);
  if (accessSecret.length < 32) {
    throw new Error("JWT_ACCESS_SECRET minimal 32 karakter.");
  }
  if (refreshSecret.length < 32) {
    throw new Error("JWT_REFRESH_SECRET minimal 32 karakter.");
  }
  if (accessSecret === refreshSecret) {
    throw new Error("JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET harus berbeda.");
  }

  return config;
}
