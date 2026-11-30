import { IsString, MaxLength, MinLength } from "class-validator";

export class ChangePasswordDto {
  @IsString({ message: "Password lama wajib diisi." })
  @MinLength(1, { message: "Password lama wajib diisi." })
  @MaxLength(128)
  currentPassword!: string;

  @IsString({ message: "Password baru wajib diisi." })
  @MinLength(8, { message: "Password baru minimal 8 karakter." })
  @MaxLength(128, { message: "Password baru maksimal 128 karakter." })
  newPassword!: string;
}
