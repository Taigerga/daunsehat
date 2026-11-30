import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80, "Nama maksimal 80 karakter"),
  email: z.email("Format email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter").max(128),
});

export const loginSchema = z.object({
  email: z.email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter").max(128),
});

export const feedbackSchema = z.object({
  feedback: z.enum(["CORRECT", "WRONG"]),
  feedbackClassIndex: z.number().int().min(0).max(37).optional(),
});

export const createConversationSchema = z.object({
  title: z.string().trim().max(120).optional(),
  analysisId: z.string().min(1).optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().max(4000, "Pesan maksimal 4000 karakter").optional(),
});

export const resetPasswordSchema = z.object({
  email: z.email("Format email tidak valid"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type FeedbackInput = z.infer<typeof feedbackSchema>;
export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
