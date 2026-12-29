import type { NextFunction, Request, Response } from 'express';
import { createValidationError, type ApiErrorDetail } from '../utils/errors';

export type ValidationResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; details: ApiErrorDetail[] };

export type FieldValidator<T = unknown> = (
  value: unknown,
) => ValidationResult<T>;

export interface RequestValidationSchema {
  body?: FieldValidator;
  query?: FieldValidator;
  params?: FieldValidator;
}

export function validateRequest(schema: RequestValidationSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: ApiErrorDetail[] = [];
    const validated: NonNullable<Request['validated']> = {
      ...(req.validated ?? {}),
    };

    if (schema.params) {
      const result = schema.params(req.params);
      if (!result.success) {
        details.push(...result.details);
      } else {
        validated.params = result.data;
      }
    }

    if (schema.query) {
      const result = schema.query(req.query);
      if (!result.success) {
        details.push(...result.details);
      } else {
        validated.query = result.data;
      }
    }

    if (schema.body) {
      const result = schema.body(req.body);
      if (!result.success) {
        details.push(...result.details);
      } else {
        validated.body = result.data;
      }
    }

    if (details.length > 0) {
      next(createValidationError('The request could not be processed.', details));
      return;
    }

    // Store validated values on req.validated instead of overwriting req.query
    // or req.params (req.query is a read-only getter in Express 5).
    req.validated = validated;
    next();
  };
}
