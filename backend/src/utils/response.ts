import type { Response } from 'express';
import type { ApiErrorCode, ApiErrorDetail } from './errors';

export interface SuccessEnvelope<T, M = Record<string, unknown>> {
  data: T;
  meta?: M;
}

export interface ErrorEnvelope {
  error: {
    code: ApiErrorCode;
    message: string;
    details: ApiErrorDetail[];
  };
}

export function sendSuccess<T, M = Record<string, unknown>>(
  res: Response,
  statusCode: number,
  data: T,
  meta?: M,
): Response<SuccessEnvelope<T, M>> {
  const payload: SuccessEnvelope<T, M> =
    meta === undefined ? { data } : { data, meta };

  return res.status(statusCode).json(payload);
}

export function sendError(
  res: Response,
  statusCode: number,
  code: ApiErrorCode,
  message: string,
  details: ApiErrorDetail[] = [],
): Response<ErrorEnvelope> {
  return res.status(statusCode).json({
    error: {
      code,
      message,
      details,
    },
  });
}
