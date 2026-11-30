import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser } from "../../common/types.js";
import type { Role } from "../../generated/prisma/enums.js";
import { ROLES_KEY } from "./roles.decorator.js";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    const user = request.user;

    if (!user) {
      throw new AppException(401, "UNAUTHORIZED", "Anda perlu masuk terlebih dahulu.");
    }

    if (!requiredRoles.includes(user.role)) {
      throw new AppException(
        403,
        "FORBIDDEN",
        "Anda tidak memiliki akses ke halaman atau aksi ini.",
      );
    }

    return true;
  }
}
