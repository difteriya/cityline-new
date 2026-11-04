import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { DomainError } from '../domain/model.js';
import type { PagePosition } from '../domain/ports.js';
const payload = z.object({ scope: z.string(), id: z.string().uuid(), createdAt: z.string().datetime() }).strict();
export class Pagination {
  constructor(private readonly secret: string) {}
  private sign(value: string) { return createHmac('sha256', this.secret).update(`cms-admin-pagination-v1:${value}`).digest('base64url'); }
  decode(cursor: string | undefined, scope: string): PagePosition | undefined {
    if (!cursor) return undefined;
    try {
      const [body, signature, ...rest] = cursor.split('.');
      if (!body || !signature || rest.length) throw new Error();
      const expected = Buffer.from(this.sign(body)); const received = Buffer.from(signature);
      if (expected.length !== received.length || !timingSafeEqual(expected, received)) throw new Error();
      const parsed = payload.parse(JSON.parse(Buffer.from(body, 'base64url').toString()));
      if (parsed.scope !== scope) throw new Error();
      return { id: parsed.id, createdAt: parsed.createdAt };
    } catch { throw new DomainError(422, 'INVALID_CURSOR', 'Invalid cursor for this request'); }
  }
  page<T extends { id: string; createdAt: Date }>(rows: T[], limit: number, scope: string) {
    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit); const last = items.at(-1);
    let nextCursor: string | null = null;
    if (hasMore && last) {
      const body = Buffer.from(JSON.stringify({ scope, id: last.id, createdAt: last.createdAt.toISOString() })).toString('base64url');
      nextCursor = `${body}.${this.sign(body)}`;
    }
    return { items, page: { nextCursor, hasMore } };
  }
}

