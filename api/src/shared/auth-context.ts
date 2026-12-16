import type { PlatformRole } from '../contracts/index.js';
import type { Response } from 'express';
import { UnauthorizedError } from './errors.js';

export interface AuthContext {
  userId: string;
  sessionId: string;
  platformRole: PlatformRole;
}

declare global {
  // Express only allows extending Locals through its namespace.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Locals {
      requestId?: string;
      auth?: AuthContext;
      body?: unknown;
      params?: unknown;
      query?: unknown;
    }
  }
}

export function getAuth(res: Response): AuthContext {
  if (!res.locals.auth) throw new UnauthorizedError();
  return res.locals.auth;
}
