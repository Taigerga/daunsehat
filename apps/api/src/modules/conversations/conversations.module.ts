import { Module } from "@nestjs/common";
import { AiModule } from "../ai/ai.module.js";
import { AnalysesModule } from "../analyses/analyses.module.js";
import { ConversationsController } from "./conversations.controller.js";
import { ConversationsService } from "./conversations.service.js";

@Module({
  imports: [AiModule, AnalysesModule],
  controllers: [ConversationsController],
  providers: [ConversationsService],
  exports: [ConversationsService],
})
export class ConversationsModule {}
