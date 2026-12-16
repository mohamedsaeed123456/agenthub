import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { ValidationError } from '../shared/errors.js';

type Part = 'body' | 'params' | 'query';
type Schemas = Partial<Record<Part, z.ZodType>>;

/** Parsed values land in res.locals; controllers never read raw input. */
export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        throw new ValidationError(
          result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        );
      }
      res.locals[part] = result.data;
    }
    next();
  };
}
