import { z } from 'zod';
import type { CursorPage } from '../contracts/api.js';
import { BadRequestError } from './errors.js';

export const cursorPaginationQuerySchema = z.object({
  cursor: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type CursorPaginationQuery = z.infer<typeof cursorPaginationQuerySchema>;

type CursorPayload = { c: string; i: string };

export function encodeCursor(createdAt: Date, id: string): string {
  const payload: CursorPayload = { c: createdAt.toISOString(), i: id };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string): CursorPayload {
  try {
    const parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as CursorPayload;
    if (!parsed?.c || !parsed?.i) throw new Error('bad cursor');
    if (Number.isNaN(Date.parse(parsed.c))) throw new Error('bad cursor');
    return parsed;
  } catch {
    throw new BadRequestError('Invalid cursor', 'BAD_CURSOR');
  }
}

/** Prisma `where` fragment for createdAt desc, id desc pagination. */
export function cursorWhere(cursor: string | undefined): Record<string, unknown> | undefined {
  if (!cursor) return undefined;
  const { c, i } = decodeCursor(cursor);
  const createdAt = new Date(c);
  return {
    OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: i } }],
  };
}

export function toCursorPage<TRow extends { createdAt: Date | string; id: string }, TItem>(
  rows: TRow[],
  limit: number,
  map: (row: TRow) => TItem,
): CursorPage<TItem> {
  const hasMore = rows.length > limit;
  const slice = hasMore ? rows.slice(0, limit) : rows;
  const last = slice[slice.length - 1];
  const createdAt = last
    ? last.createdAt instanceof Date
      ? last.createdAt
      : new Date(last.createdAt)
    : null;

  return {
    items: slice.map(map),
    nextCursor: hasMore && last && createdAt ? encodeCursor(createdAt, last.id) : null,
    hasMore,
  };
}
