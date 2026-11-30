import { Transform } from "class-transformer";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";

export class LoginDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: "Format email tidak valid." })
  @MaxLength(191)
  email!: string;

  @IsString({ message: "Password wajib diisi." })
  @MinLength(1, { message: "Password wajib diisi." })
  @MaxLength(128)
  password!: string;
}
