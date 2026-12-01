import { Controller, Param, Post, Res, UseGuards } from "@nestjs/common";
import { ApiCookieAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { Throttle } from "@nestjs/throttler";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import type { AuthUser } from "../../common/types.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { AiService } from "../ai/ai.service.js";
import { createSseWriter } from "../ai/sse.util.js";

@ApiTags("analyses")
@ApiCookieAuth("ds_access")
@Controller("analyses")
@UseGuards(JwtAuthGuard)
export class AnalysesExplainController {
  constructor(private readonly ai: AiService) {}

  @Post(":id/explain")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: "Penjelasan AI streaming untuk hasil analisis" })
  async explain(
    @Param("id") id: string,
    @CurrentUser() user: AuthUser,
    @Res() response: Response,
  ): Promise<void> {
    const writer = createSseWriter(response);

    try {
      await this.ai.explainAnalysis(id, user, (event) => writer.write(event));
      writer.close();
    } catch (error) {
      // Belum ada header yang terkirim: biarkan exception filter menulis JSON.
      writer.close();
      throw error;
    }
  }
}
