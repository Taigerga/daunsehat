import { Transform } from "class-transformer";
import { IsBoolean, IsOptional, IsString, MaxLength } from "class-validator";
import { PaginationDto } from "../../../common/dto/pagination.dto.js";

const toBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }
  if (value === true || value === "true") {
    return true;
  }
  if (value === false || value === "false") {
    return false;
  }
  return value;
};

export class ListPlantsQueryDto extends PaginationDto {
  @IsOptional()
  @IsString({ message: "Pencarian harus berupa teks." })
  @MaxLength(80, { message: "Pencarian maksimal 80 karakter." })
  search?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: "hasDisease harus true atau false." })
  hasDisease?: boolean;
}
