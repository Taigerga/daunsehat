import { CallHandler, ExecutionContext, Injectable, NestInterceptor, StreamableFile } from "@nestjs/common";
import type { Response } from "express";
import { map, Observable } from "rxjs";
import type { Paginated } from "../types.js";

type SuccessEnvelope<T> = {
  success: true;
  data: T;
  meta?: Paginated<unknown>["meta"];
};

function isPaginated<T>(value: unknown): value is Paginated<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    Array.isArray((value as Paginated<T>).items) &&
    typeof (value as Paginated<T>).meta === "object"
  );
}

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, SuccessEnvelope<T> | T | undefined>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<SuccessEnvelope<T> | T | undefined> {
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        if (response.headersSent || data === undefined || data instanceof StreamableFile) {
          return data;
        }
        if (isPaginated<T>(data)) {
          return { success: true as const, data: data.items as unknown as T, meta: data.meta };
        }
        return { success: true as const, data };
      }),
    );
  }
}
