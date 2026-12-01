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

export class ListAnalysesQueryDto extends PaginationDto {
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: "abstained harus true atau false." })
  abstained?: boolean;

  @IsOptional()
  @IsString({ message: "className harus berupa teks." })
  @MaxLength(191)
  className?: string;
}
