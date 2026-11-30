import { Type } from "class-transformer";
import { IsInt, IsOptional, Max, Min } from "class-validator";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

export class PaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "Page harus berupa bilangan bulat." })
  @Min(1, { message: "Page minimal 1." })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "Limit harus berupa bilangan bulat." })
  @Min(1, { message: "Limit minimal 1." })
  @Max(MAX_PAGE_SIZE, { message: `Limit maksimal ${MAX_PAGE_SIZE}.` })
  limit: number = DEFAULT_PAGE_SIZE;
}
