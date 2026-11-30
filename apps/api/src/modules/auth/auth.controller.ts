import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import type { AuthUser } from "../../common/types.js";
import { AuthService } from "./auth.service.js";
import {
  clearAuthCookies,
  REFRESH_COOKIE,
  setAuthCookies,
} from "./cookie.util.js";
import { LoginDto } from "./dto/login.dto.js";
import { RegisterDto } from "./dto/register.dto.js";
import { JwtAuthGuard } from "./jwt-auth.guard.js";

// Dibaca saat modul dimuat agar test e2e bisa melonggarkan batas.
const REGISTER_LIMIT = Number(process.env.AUTH_REGISTER_LIMIT ?? 5);
const LOGIN_LIMIT = Number(process.env.AUTH_LOGIN_LIMIT ?? 5);
const REFRESH_LIMIT = Number(process.env.AUTH_REFRESH_LIMIT ?? 30);

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post("register")
  @Throttle({ default: { limit: REGISTER_LIMIT, ttl: 60_000 } })
  @ApiOperation({ summary: "Daftar akun baru (role selalu USER)" })
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) response: Response,
    @Headers("user-agent") userAgent?: string,
  ) {
    const { user, tokens } = await this.auth.register(dto, userAgent);
    setAuthCookies(response, tokens);
    return { user };
  }

  @Post("login")
  @HttpCode(200)
  @Throttle({ default: { limit: LOGIN_LIMIT, ttl: 60_000 } })
  @ApiOperation({ summary: "Masuk dan terima cookie akses + refresh" })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
    @Headers("user-agent") userAgent?: string,
  ) {
    const { user, tokens } = await this.auth.login(dto, userAgent);
    setAuthCookies(response, tokens);
    return { user };
  }

  @Post("refresh")
  @HttpCode(200)
  @Throttle({ default: { limit: REFRESH_LIMIT, ttl: 60_000 } })
  @ApiOperation({ summary: "Rotasi refresh token dan terbitkan access token baru" })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
    @Headers("user-agent") userAgent?: string,
  ) {
    const rawToken = request.cookies?.[REFRESH_COOKIE] as string | undefined;
    const { user, tokens } = await this.auth.refresh(rawToken, userAgent);
    setAuthCookies(response, tokens);
    return { user };
  }

  @Post("logout")
  @HttpCode(204)
  @ApiOperation({ summary: "Cabut refresh token aktif dan hapus cookie" })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const rawToken = request.cookies?.[REFRESH_COOKIE] as string | undefined;
    await this.auth.logout(rawToken);
    clearAuthCookies(response);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiCookieAuth("ds_access")
  @ApiOperation({ summary: "Profil user yang sedang masuk" })
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }
}
