import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module.js";
import { configureApp } from "./bootstrap.js";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  configureApp(app);

  const swaggerConfig = new DocumentBuilder()
    .setTitle("DaunSehat API")
    .setDescription(
      "REST API DaunSehat. Autentikasi memakai cookie httpOnly `ds_access` dan `ds_refresh`.",
    )
    .setVersion("1.0")
    .addCookieAuth("ds_access")
    .build();
  SwaggerModule.setup("api/docs", app, SwaggerModule.createDocument(app, swaggerConfig));

  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  Logger.log(`DaunSehat API berjalan di http://localhost:${port}/api/v1`, "Bootstrap");
}

void bootstrap();
