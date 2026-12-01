import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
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
import { createSseWriter } from "../ai/sse.util.js";
import { MAX_IMAGE_BYTES } from "../../storage/image.util.js";
import { ConversationsService } from "./conversations.service.js";
import { CreateConversationDto } from "./dto/create-conversation.dto.js";
import { SendMessageDto } from "./dto/send-message.dto.js";
import { UpdateConversationDto } from "./dto/update-conversation.dto.js";

@ApiTags("conversations")
@ApiCookieAuth("ds_access")
@Controller("conversations")
@UseGuards(JwtAuthGuard)
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Post()
  @ApiOperation({ summary: "Buat percakapan baru" })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateConversationDto) {
    return this.conversations.create(user, dto);
  }

  @Get()
  @ApiOperation({ summary: "Daftar percakapan pengguna" })
  list(@CurrentUser() user: AuthUser) {
    return this.conversations.list(user);
  }

  @Get(":id")
  @ApiOperation({ summary: "Detail percakapan dan pesannya" })
  detail(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.conversations.getById(id, user);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Ganti judul percakapan" })
  rename(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: UpdateConversationDto,
  ) {
    return this.conversations.update(id, user, dto);
  }

  @Delete(":id")
  @HttpCode(204)
  @ApiOperation({ summary: "Hapus percakapan dan pesannya" })
  async remove(@CurrentUser() user: AuthUser, @Param("id") id: string): Promise<void> {
    await this.conversations.remove(id, user);
  }

  @Post(":id/messages")
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ summary: "Kirim pesan chat dengan opsional gambar daun (SSE)" })
  @UseInterceptors(FileInterceptor("image", { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  async sendMessage(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body() dto: SendMessageDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Res() response: Response,
  ): Promise<void> {
    const abort = new AbortController();
    const onAbort = (): void => abort.abort();
    response.on("close", onAbort);
    const writer = createSseWriter(response);

    try {
      await this.conversations.sendMessage(
        id,
        user,
        {
          content: dto.content,
          image: file?.buffer?.length
            ? {
                buffer: file.buffer,
                originalname: file.originalname,
                mimetype: file.mimetype,
              }
            : undefined,
        },
        (event) => writer.write(event),
        abort.signal,
      );
      writer.close();
    } catch (error) {
      // Belum ada header SSE yang dikirim: exception filter menjawab JSON.
      writer.close();
      response.off("close", onAbort);
      throw error;
    } finally {
      response.off("close", onAbort);
    }
  }
}
