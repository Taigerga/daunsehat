import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiConsumes, ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import type { AuthUser } from "../../common/types.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { Roles } from "../auth/roles.decorator.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { AdminService } from "./admin.service.js";

@ApiTags("admin")
@ApiCookieAuth("ds_access")
@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get("stats")
  @ApiOperation({ summary: "Statistik dashboard admin" })
  stats() {
    return this.admin.stats();
  }

  @Get("users")
  @ApiOperation({ summary: "Daftar pengguna" })
  listUsers(@Query("page") page?: string, @Query("limit") limit?: string) {
    return this.admin.listUsers(Number(page ?? 1), Number(limit ?? 20));
  }

  @Patch("users/:id")
  @ApiOperation({ summary: "Ubah role/status pengguna" })
  patchUser(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: { role?: "USER" | "ADMIN"; isActive?: boolean },
  ) {
    return this.admin.patchUser(user.id, id, body);
  }

  @Get("users/:id/activity")
  @ApiOperation({ summary: "Aktivitas pengguna" })
  userActivity(@Param("id") id: string) {
    return this.admin.userActivity(id);
  }

  @Get("analyses")
  @ApiOperation({ summary: "Daftar analisis (admin)" })
  listAnalyses(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("needsReview") needsReview?: string,
  ) {
    const nr = needsReview === undefined ? undefined : needsReview === "true";
    return this.admin.listAnalyses(Number(page ?? 1), Number(limit ?? 20), nr);
  }

  @Patch("analyses/:id/review")
  @ApiOperation({ summary: "Tandai analisis perlu/tidak perlu review" })
  reviewAnalysis(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: { needsReview: boolean },
  ) {
    return this.admin.reviewAnalysis(user.id, id, Boolean(body?.needsReview));
  }

  @Get("analyses/export")
  @ApiOperation({ summary: "Export analisis CSV" })
  async exportAnalyses(@Res() res: Response) {
    const csv = await this.admin.exportAnalysesCsv();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="analyses.csv"');
    res.send(csv);
  }

  @Get("models")
  @ApiOperation({ summary: "Daftar versi model" })
  listModels() {
    return this.admin.listModels();
  }

  @Post("models")
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 300 * 1024 * 1024 } }))
  @ApiOperation({ summary: "Upload versi model baru" })
  uploadModel(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: { classNames?: string; note?: string },
  ) {
    return this.admin.uploadModel(user.id, file, body?.classNames, body?.note);
  }

  @Post("models/:id/activate")
  @ApiOperation({ summary: "Aktifkan versi model" })
  activateModel(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.admin.activateModel(user.id, id);
  }

  @Put("diseases/:id")
  @ApiOperation({ summary: "Perbarui knowledge disease" })
  updateDisease(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.admin.updateDisease(user.id, id, body);
  }

  @Get("ai-settings")
  @ApiOperation({ summary: "Ambil pengaturan AI" })
  getAiSettings() {
    return this.admin.getAiSettings();
  }

  @Put("ai-settings")
  @ApiOperation({ summary: "Perbarui pengaturan AI" })
  updateAiSettings(
    @CurrentUser() user: AuthUser,
    @Body() body: { model?: string; systemPrompt?: string; maxTokens?: number; dailyQuota?: number; analysisDailyQuota?: number },
  ) {
    return this.admin.updateAiSettings(user.id, body);
  }

  @Get("audit-logs")
  @ApiOperation({ summary: "Daftar audit log" })
  listAuditLogs(@Query("page") page?: string, @Query("limit") limit?: string) {
    return this.admin.listAuditLogs(Number(page ?? 1), Number(limit ?? 20));
  }

  @Get("health")
  @ApiOperation({ summary: "Status kesehatan sistem" })
  health() {
    return this.admin.health();
  }
}
