import { Transform } from "class-transformer";
import { IsEmail, IsString, Length, MaxLength, MinLength } from "class-validator";

export class RegisterDto {
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString({ message: "Nama wajib diisi." })
  @Length(2, 80, { message: "Nama harus 2–80 karakter." })
  name!: string;

  @Transform(({ value }) => (typeof value === "string" ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: "Format email tidak valid." })
  @MaxLength(191, { message: "Email maksimal 191 karakter." })
  email!: string;

  @IsString({ message: "Password wajib diisi." })
  @MinLength(8, { message: "Password minimal 8 karakter." })
  @MaxLength(128, { message: "Password maksimal 128 karakter." })
  password!: string;
}
