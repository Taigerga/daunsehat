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

export class ListDiseasesQueryDto extends PaginationDto {
  @IsOptional()
  @IsString({ message: "plantId tidak valid." })
  @MaxLength(40)
  plantId?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: "healthy harus true atau false." })
  healthy?: boolean;
}
