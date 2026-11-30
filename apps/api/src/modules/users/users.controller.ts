import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Patch,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import type { AuthUser } from "../../common/types.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { clearAuthCookies } from "../auth/cookie.util.js";
import { ChangePasswordDto } from "./dto/change-password.dto.js";
import { UpdateProfileDto } from "./dto/update-profile.dto.js";
import { UsersService } from "./users.service.js";

@ApiTags("users")
@ApiCookieAuth("ds_access")
@Controller("users")
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Patch("me")
  @ApiOperation({ summary: "Perbarui nama profil" })
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(user.id, dto);
  }

  @Patch("me/password")
  @HttpCode(200)
  @ApiOperation({ summary: "Ganti password dan cabut semua sesi" })
  async changePassword(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.users.changePassword(user.id, dto);
    clearAuthCookies(response);
    return { message: "Password berhasil diperbarui. Silakan masuk kembali." };
  }

  @Delete("me")
  @HttpCode(204)
  @ApiOperation({ summary: "Hapus akun beserta seluruh data dan berkasnya" })
  async deleteAccount(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.users.deleteAccount(user.id);
    clearAuthCookies(response);
  }
}
