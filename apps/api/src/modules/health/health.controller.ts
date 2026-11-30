import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../../prisma/prisma.service.js";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: "Status API dan koneksi database" })
  async check(): Promise<{ status: "ok" | "degraded"; db: "up" | "down" }> {
    let db: "up" | "down" = "up";
    try {
      await this.prisma.$queryRawUnsafe("SELECT 1");
    } catch {
      db = "down";
    }

    return { status: db === "up" ? "ok" : "degraded", db };
  }
}
