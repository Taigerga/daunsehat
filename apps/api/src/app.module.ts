import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { validateEnv } from "./config/env.validation.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { AiModule } from "./modules/ai/ai.module.js";
import { AdminModule } from "./modules/admin/admin.module.js";
import { AnalysesModule } from "./modules/analyses/analyses.module.js";
import { CatalogModule } from "./modules/catalog/catalog.module.js";
import { ConversationsModule } from "./modules/conversations/conversations.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { UsersModule } from "./modules/users/users.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ["../../.env", ".env"],
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: 60_000,
          limit: Number(config.get<string>("RATE_LIMIT_PER_MINUTE") ?? 60),
        },
      ],
    }),
    PrismaModule,
    AuthModule,
    AiModule,
    AnalysesModule,
    CatalogModule,
    ConversationsModule,
    UsersModule,
    AdminModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
