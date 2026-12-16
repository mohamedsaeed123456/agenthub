import type { ApiErrorBody } from '../contracts/index.js';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '../generated/prisma/client.js';
import { AppError, ConflictError, NotFoundError } from '../shared/errors.js';
import type { Logger } from '../shared/logger.js';

export const notFound: RequestHandler = () => {
  throw new NotFoundError('Route');
};

function toAppError(error: unknown): AppError | null {
  if (error instanceof AppError) return error;

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    return new ConflictError('This record already exists');
  }

  // Errors raised by express.json().
  if (error instanceof Error && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      return new AppError(400, 'BAD_JSON', 'Request body is not valid JSON');
    }
    if (error.type === 'entity.too.large') {
      return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
    }
  }

  return null;
}

export function errorHandler(logger: Logger): ErrorRequestHandler {
  // Express recognises an error handler by its four parameters.
  return (error, _req, res, next) => {
    if (res.headersSent) return next(error);

    const known = toAppError(error);
    if (!known) logger.error({ err: error, requestId: res.locals.requestId }, 'Unhandled error');

    const body: ApiErrorBody = {
      error: {
        code: known?.code ?? 'INTERNAL_ERROR',
        message: known?.message ?? 'Something went wrong',
        ...(known?.details && { details: known.details }),
        requestId: res.locals.requestId,
      },
    };

    res.status(known?.status ?? 500).json(body);
  };
}
