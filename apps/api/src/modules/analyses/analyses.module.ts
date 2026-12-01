import { Module } from "@nestjs/common";
import { MlClientModule } from "../ml-client/ml-client.module.js";
import { StorageModule } from "../../storage/storage.module.js";
import { AnalysesController } from "./analyses.controller.js";
import { AnalysesService } from "./analyses.service.js";

@Module({
  imports: [StorageModule, MlClientModule],
  controllers: [AnalysesController],
  providers: [AnalysesService],
  exports: [AnalysesService],
})
export class AnalysesModule {}
