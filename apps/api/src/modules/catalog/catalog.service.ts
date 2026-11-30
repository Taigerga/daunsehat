import { Injectable } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception.js";
import type { PaginationMeta } from "../../common/types.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { Severity } from "../../generated/prisma/enums.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import type { ListDiseasesQueryDto } from "./dto/list-diseases-query.dto.js";
import type { ListPlantsQueryDto } from "./dto/list-plants-query.dto.js";

export type PlantRef = {
  id: string;
  slug: string;
  nameId: string;
  nameEn: string;
};

export type DiseaseSummary = {
  id: string;
  classIndex: number;
  className: string;
  nameId: string;
  isHealthy: boolean;
  severity: Severity;
  plant: PlantRef;
};

export type DiseaseDetail = DiseaseSummary & {
  description: string;
  symptoms: string;
  causes: string;
  prevention: string;
  treatment: string;
};

export type PlantSummary = PlantRef & {
  description: string;
  diseaseCount: number;
  hasDisease: boolean;
};

export type PlantDetail = PlantSummary & { diseases: DiseaseDetail[] };

export type Paginated<T> = { items: T[]; meta: PaginationMeta };

const PLANT_REF_SELECT = {
  id: true,
  slug: true,
  nameId: true,
  nameEn: true,
} as const;

const DISEASE_SUMMARY_SELECT = {
  id: true,
  classIndex: true,
  className: true,
  nameId: true,
  isHealthy: true,
  severity: true,
  plant: { select: PLANT_REF_SELECT },
} as const;

const DISEASE_DETAIL_SELECT = {
  ...DISEASE_SUMMARY_SELECT,
  description: true,
  symptoms: true,
  causes: true,
  prevention: true,
  treatment: true,
} as const;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listPlants(query: ListPlantsQueryDto): Promise<Paginated<PlantSummary>> {
    const where: Prisma.PlantWhereInput = {};

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { nameId: { contains: search } },
        { nameEn: { contains: search } },
        { slug: { contains: search } },
      ];
    }

    if (query.hasDisease === true) {
      where.diseases = { some: { isHealthy: false } };
    } else if (query.hasDisease === false) {
      where.diseases = { none: { isHealthy: false } };
    }

    const [total, plants] = await this.prisma.$transaction([
      this.prisma.plant.count({ where }),
      this.prisma.plant.findMany({
        where,
        orderBy: { nameId: "asc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: {
          ...PLANT_REF_SELECT,
          description: true,
          diseases: { select: { isHealthy: true } },
        },
      }),
    ]);

    const items = plants.map((plant) => {
      const diseaseCount = plant.diseases.filter((disease) => !disease.isHealthy).length;
      return {
        id: plant.id,
        slug: plant.slug,
        nameId: plant.nameId,
        nameEn: plant.nameEn,
        description: plant.description,
        diseaseCount,
        hasDisease: diseaseCount > 0,
      };
    });

    return { items, meta: this.meta(query.page, query.limit, total) };
  }

  async getPlantBySlug(slug: string): Promise<PlantDetail> {
    const plant = await this.prisma.plant.findUnique({
      where: { slug },
      select: {
        ...PLANT_REF_SELECT,
        description: true,
        diseases: {
          orderBy: { classIndex: "asc" },
          select: DISEASE_DETAIL_SELECT,
        },
      },
    });

    if (!plant) {
      throw new AppException(404, "NOT_FOUND", "Tanaman tidak ditemukan.");
    }

    const diseases = plant.diseases.map((disease) => this.toDiseaseDetail(disease));
    const diseaseCount = diseases.filter((disease) => !disease.isHealthy).length;

    return {
      id: plant.id,
      slug: plant.slug,
      nameId: plant.nameId,
      nameEn: plant.nameEn,
      description: plant.description,
      diseaseCount,
      hasDisease: diseaseCount > 0,
      diseases,
    };
  }

  async listDiseases(query: ListDiseasesQueryDto): Promise<Paginated<DiseaseDetail>> {
    const where: Prisma.DiseaseWhereInput = {};
    if (query.plantId) {
      where.plantId = query.plantId;
    }
    if (query.healthy !== undefined) {
      where.isHealthy = query.healthy;
    }

    const [total, diseases] = await this.prisma.$transaction([
      this.prisma.disease.count({ where }),
      this.prisma.disease.findMany({
        where,
        orderBy: [{ plantId: "asc" }, { classIndex: "asc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        select: DISEASE_DETAIL_SELECT,
      }),
    ]);

    return {
      items: diseases.map((disease) => this.toDiseaseDetail(disease)),
      meta: this.meta(query.page, query.limit, total),
    };
  }

  async getDiseaseById(id: string): Promise<DiseaseDetail> {
    const disease = await this.prisma.disease.findUnique({
      where: { id },
      select: DISEASE_DETAIL_SELECT,
    });

    if (!disease) {
      throw new AppException(404, "NOT_FOUND", "Penyakit tidak ditemukan.");
    }

    return this.toDiseaseDetail(disease);
  }

  private toDiseaseDetail(disease: {
    id: string;
    classIndex: number;
    className: string;
    nameId: string;
    isHealthy: boolean;
    severity: Severity;
    plant: PlantRef;
    description: string;
    symptoms: string;
    causes: string;
    prevention: string;
    treatment: string;
  }): DiseaseDetail {
    return {
      id: disease.id,
      classIndex: disease.classIndex,
      className: disease.className,
      nameId: disease.nameId,
      isHealthy: disease.isHealthy,
      severity: disease.severity,
      plant: disease.plant,
      description: disease.description,
      symptoms: disease.symptoms,
      causes: disease.causes,
      prevention: disease.prevention,
      treatment: disease.treatment,
    };
  }

  private meta(page: number, limit: number, total: number): PaginationMeta {
    return {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
