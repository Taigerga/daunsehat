import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, Max, Min } from "class-validator";

export type FeedbackValue = "CORRECT" | "WRONG";

export class FeedbackDto {
  @IsIn(["CORRECT", "WRONG"], { message: "Feedback harus CORRECT atau WRONG." })
  feedback!: FeedbackValue;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "feedbackClassIndex harus bilangan bulat." })
  @Min(0, { message: "feedbackClassIndex minimal 0." })
  @Max(37, { message: "feedbackClassIndex maksimal 37." })
  feedbackClassIndex?: number;
}
