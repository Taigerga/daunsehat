import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import OpenAI from "openai";
import { AnalysesExplainController } from "../analyses/analyses-explain.controller.js";
import { AiService } from "./ai.service.js";

@Module({
  controllers: [AnalysesExplainController],
  providers: [
    AiService,
    {
      provide: OpenAI,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new OpenAI({
          baseURL: config.get<string>("NINEROUTER_BASE_URL") ?? "http://localhost:20128/v1",
          apiKey: config.get<string>("NINEROUTER_API_KEY") ?? "local-placeholder",
          timeout: 30_000,
          maxRetries: 0,
        }),
    },
  ],
  exports: [AiService],
})
export class AiModule {}
