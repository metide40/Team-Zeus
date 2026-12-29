import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/response';

interface MaybePgError {
  code?: unknown;
  status?: unknown;
  type?: unknown;
}

function mapPgError(error: MaybePgError): AppError | null {
  if (typeof error.code !== 'string') {
    return null;
  }

  switch (error.code) {
    case '23505':
      return new AppError(409, 'CONFLICT', 'A conflicting record already exists.');
    case '23503':
      return new AppError(
        409,
        'CONFLICT',
        'The operation conflicts with existing related records.',
      );
    case '23514':
      return new AppError(
        400,
        'VALIDATION_ERROR',
        'The request violates a data integrity constraint.',
      );
    case '22P02':
      return new AppError(400, 'VALIDATION_ERROR', 'Invalid input format.');
    default:
      return null;
  }
}

function logUnexpectedError(req: Request, error: unknown): void {
  const errorName =
    error instanceof Error && error.name ? error.name : 'UnknownError';
  const entry = {
    level: 'error',
    event: 'UNHANDLED_API_ERROR',
    requestId: req.requestId ?? null,
    method: req.method ?? null,
    path: req.path ?? null,
    errorName,
  };

  console.error(JSON.stringify(entry));
}

export function errorMiddleware(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof AppError) {
    sendError(res, error.statusCode, error.code, error.message, error.details);
    return;
  }

  if (error && typeof error === 'object') {
    const maybeErr = error as MaybePgError;

    // Handle malformed JSON body parser errors from express.json()
    if (
      maybeErr.type === 'entity.parse.failed' ||
      (error instanceof SyntaxError && maybeErr.status === 400)
    ) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Malformed JSON request body.');
      return;
    }

    const mappedPgError = mapPgError(maybeErr);
    if (mappedPgError) {
      sendError(
        res,
        mappedPgError.statusCode,
        mappedPgError.code,
        mappedPgError.message,
        mappedPgError.details,
      );
      return;
    }
  }

  logUnexpectedError(req, error);
  sendError(
    res,
    500,
    'INTERNAL_ERROR',
    'An unexpected internal error occurred.',
  );
}
