// turns errors into json
import type { NextFunction, Request, Response } from 'express';

export class AppError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(
  error: Error & { status?: number },
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const status = error.status || 500;
  const message = status === 500 ? 'Something went wrong on the server' : error.message;

  if (status === 500) {
    console.error(error);
  }

  res.status(status).json({ error: message });
}
