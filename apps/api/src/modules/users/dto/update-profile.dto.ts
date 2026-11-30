import { Transform } from "class-transformer";
import { IsString, Length } from "class-validator";

export class UpdateProfileDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString({ message: "Nama wajib diisi." })
  @Length(2, 80, { message: "Nama harus 2–80 karakter." })
  name!: string;
}
