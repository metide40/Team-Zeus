export {};

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      validated?: {
        params?: unknown;
        query?: unknown;
        body?: unknown;
      };
    }
  }
}
