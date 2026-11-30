import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { describe, expect, it } from "vitest";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser } from "../../common/types.js";
import { Roles } from "./roles.decorator.js";
import { RolesGuard } from "./roles.guard.js";

class AdminOnlyController {
  @Roles("ADMIN")
  adminOnly(): void {}
}

class PublicController {
  open(): void {}
}

function contextFor(controller: object, handler: string, user?: AuthUser): ExecutionContext {
  return {
    getHandler: () => (controller as Record<string, unknown>)[handler],
    getClass: () => controller.constructor,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe("RolesGuard", () => {
  const guard = new RolesGuard(new Reflector());

  it("mengizinkan route tanpa metadata role", () => {
    const context = contextFor(PublicController.prototype, "open");
    expect(guard.canActivate(context)).toBe(true);
  });

  it("mengizinkan admin pada route @Roles('ADMIN')", () => {
    const context = contextFor(AdminOnlyController.prototype, "adminOnly", {
      id: "u1",
      email: "admin@daunsehat.test",
      role: "ADMIN",
    });
    expect(guard.canActivate(context)).toBe(true);
  });

  it("menolak user biasa dengan 403 FORBIDDEN", () => {
    const context = contextFor(AdminOnlyController.prototype, "adminOnly", {
      id: "u2",
      email: "user@daunsehat.test",
      role: "USER",
    });

    expect(() => guard.canActivate(context)).toThrowError(AppException);
    try {
      guard.canActivate(context);
    } catch (error) {
      expect((error as AppException).code).toBe("FORBIDDEN");
    }
  });
});
