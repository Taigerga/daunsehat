import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { createReadStream } from "node:fs";
import { ApiConsumes, ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { FileInterceptor } from "@nestjs/platform-express";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { AuthUser } from "../../common/types.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { MAX_IMAGE_BYTES } from "../../storage/image.util.js";
import { AnalysesService } from "./analyses.service.js";
import { FeedbackDto } from "./dto/feedback.dto.js";
import { ListAnalysesQueryDto } from "./dto/list-analyses-query.dto.js";

@ApiTags("analyses")
@ApiCookieAuth("ds_access")
@Controller("analyses")
@UseGuards(JwtAuthGuard)
export class AnalysesController {
  constructor(private readonly analyses: AnalysesService) {}

  @Post()
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Unggah daun dan jalankan analisis model" })
  @UseInterceptors(FileInterceptor("image", { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  create(@CurrentUser() user: AuthUser, @UploadedFile() file?: Express.Multer.File) {
    if (!file?.buffer?.length) {
      throw new AppException(400, "VALIDATION_ERROR", "Berkas gambar wajib diunggah.");
    }

    return this.analyses.create(user.id, {
      buffer: file.buffer,
      originalname: file.originalname,
      mimetype: file.mimetype,
    });
  }

  @Get()
  @ApiOperation({ summary: "Riwayat analisis milik pengguna" })
  list(@CurrentUser() user: AuthUser, @Query() query: ListAnalysesQueryDto) {
    return this.analyses.list(user.id, query);
  }

  @Get(":id")
  @ApiOperation({ summary: "Detail analisis" })
  detail(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.analyses.getById(id, user);
  }

  @Get(":id/image")
  @Header("Cache-Control", "private, max-age=3600")
  @ApiOperation({ summary: "Gambar daun yang diunggah" })
  async image(@CurrentUser() user: AuthUser, @Param("id") id: string): Promise<StreamableFile> {
    const file = await this.analyses.getImage(id, user, "image");
    return new StreamableFile(createReadStream(file.absolutePath), { type: file.contentType });
  }

  @Get(":id/heatmap")
  @Header("Cache-Control", "private, max-age=3600")
  @ApiOperation({ summary: "Visualisasi Grad-CAM (PNG)" })
  async heatmap(@CurrentUser() user: AuthUser, @Param("id") id: string): Promise<StreamableFile> {
    const file = await this.analyses.getImage(id, user, "heatmap");
    return new StreamableFile(createReadStream(file.absolutePath), { type: file.contentType });
  }

  @Post(":id/feedback")
  @HttpCode(200)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: "Kirim koreksi atau konfirmasi hasil analisis" })
  feedback(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: FeedbackDto,
  ) {
    return this.analyses.setFeedback(id, user, dto);
  }

  @Delete(":id")
  @HttpCode(204)
  @ApiOperation({ summary: "Hapus analisis dan berkasnya" })
  async remove(@CurrentUser() user: AuthUser, @Param("id") id: string): Promise<void> {
    await this.analyses.remove(id, user);
  }
}
