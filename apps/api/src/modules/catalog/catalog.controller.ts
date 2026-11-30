import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CatalogService } from "./catalog.service.js";
import { ListDiseasesQueryDto } from "./dto/list-diseases-query.dto.js";
import { ListPlantsQueryDto } from "./dto/list-plants-query.dto.js";

@ApiTags("catalog")
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get("plants")
  @ApiOperation({ summary: "Daftar tanaman (publik), bisa dicari dan difilter" })
  listPlants(@Query() query: ListPlantsQueryDto) {
    return this.catalog.listPlants(query);
  }

  @Get("plants/:slug")
  @ApiOperation({ summary: "Detail tanaman beserta seluruh penyakitnya" })
  getPlant(@Param("slug") slug: string) {
    return this.catalog.getPlantBySlug(slug);
  }

  @Get("diseases")
  @ApiOperation({ summary: "Daftar penyakit (publik) dengan filter tanaman/healthy" })
  listDiseases(@Query() query: ListDiseasesQueryDto) {
    return this.catalog.listDiseases(query);
  }

  @Get("diseases/:id")
  @ApiOperation({ summary: "Detail penyakit" })
  getDisease(@Param("id") id: string) {
    return this.catalog.getDiseaseById(id);
  }
}
