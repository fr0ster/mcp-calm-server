/**
 * Token-economy helpers. LLM context is expensive — every list tool
 * should cap result size, trim unrequested fields, and expose the
 * count so the LLM can decide whether to paginate.
 */

export const DEFAULT_LIST_LIMIT = 20;
export const MAX_LIST_LIMIT = 200;

/**
 * Clamp a user-provided limit to sane bounds for LLM list-tool
 * responses. `undefined` → `DEFAULT_LIST_LIMIT`; non-positive → 1;
 * over `MAX_LIST_LIMIT` → capped.
 */
export function clampListLimit(limit: number | undefined): number {
  if (limit === undefined) return DEFAULT_LIST_LIMIT;
  if (!Number.isFinite(limit) || limit < 1) return 1;
  if (limit > MAX_LIST_LIMIT) return MAX_LIST_LIMIT;
  return Math.floor(limit);
}

/**
 * Shape of a compact list-tool response — items + count hint. Keeping
 * OData metadata (`@odata.context`, nextLink) out of the LLM's view.
 */
export interface IListResponse<T> {
  items: T[];
  /** Total count if the caller requested `$count=true`; otherwise undefined. */
  count?: number;
  /** Index of the next page (for follow-up calls). */
  nextOffset?: number;
}

/**
 * What a Cloud ALM list endpoint answers with: an OData collection, or —
 * on several live-tenant endpoints — a bare JSON array.
 */
export type CalmListPayload<T> =
  | T[]
  | {
      value?: T[];
      /** OData v4 count annotation. */
      '@odata.count'?: number;
      /** The short form live Cloud ALM services send instead. */
      '@count'?: number;
    };

export interface IToListResponseOptions<T> {
  limit: number;
  offset: number;
  /** Bare-array payloads only: include `count` (the matching total). */
  withCount?: boolean;
  /** Bare-array payloads only: row filter applied before paging. */
  where?: (row: T) => boolean;
  /** Bare-array payloads only: keep just these fields on each item. */
  fields?: readonly string[];
}

function pickFields<T>(row: T, fields: readonly string[]): T {
  if (!row || typeof row !== 'object') return row;
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f in (row as Record<string, unknown>)) {
      out[f] = (row as Record<string, unknown>)[f];
    }
  }
  return out as T;
}

/**
 * Normalize a list payload into the flat shape we return to the LLM.
 *
 * - OData collection: the server already applied `$filter`, `$select`,
 *   `$top`, `$skip` and `$count`; `count` comes from `@odata.count` or
 *   the `@count` live tenants send.
 * - Bare array: live Cloud ALM returns these from `/projects`,
 *   `/programs`, timeboxes, team members and the Tasks service's lists,
 *   and those endpoints ignore every OData query option — the array is
 *   the full, unfiltered set. Filtering (`where`), paging, field
 *   selection (`fields`) and the count are applied here instead.
 */
export function toListResponse<T>(
  collection: CalmListPayload<T> | null | undefined,
  opts: IToListResponseOptions<T>,
): IListResponse<T> {
  if (Array.isArray(collection)) {
    const rows = opts.where ? collection.filter(opts.where) : collection;
    const end = opts.offset + opts.limit;
    const page = rows.slice(opts.offset, end);
    const fields = opts.fields;
    return {
      items: fields ? page.map((r) => pickFields(r, fields)) : page,
      count: opts.withCount ? rows.length : undefined,
      nextOffset: end < rows.length ? end : undefined,
    };
  }
  const items = collection?.value ?? [];
  const count = collection?.['@odata.count'] ?? collection?.['@count'];
  const nextOffset =
    items.length === opts.limit ? opts.offset + opts.limit : undefined;
  return { items, count, nextOffset };
}
