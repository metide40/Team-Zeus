import type { NextFunction, Request, Response } from 'express';
import { createNotFoundError } from '../utils/errors';

export function notFoundMiddleware(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(createNotFoundError());
}
