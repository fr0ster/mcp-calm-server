import {
  clampListLimit,
  DEFAULT_LIST_LIMIT,
  MAX_LIST_LIMIT,
  toListResponse,
} from '../../../utils/tokenEconomy';

describe('clampListLimit', () => {
  test('undefined → default', () => {
    expect(clampListLimit(undefined)).toBe(DEFAULT_LIST_LIMIT);
  });
  test('zero / negative → 1', () => {
    expect(clampListLimit(0)).toBe(1);
    expect(clampListLimit(-5)).toBe(1);
  });
  test('over max → MAX_LIST_LIMIT', () => {
    expect(clampListLimit(1_000_000)).toBe(MAX_LIST_LIMIT);
  });
  test('fractional → floored', () => {
    expect(clampListLimit(10.9)).toBe(10);
  });
  test('normal → passthrough', () => {
    expect(clampListLimit(50)).toBe(50);
  });
});

describe('toListResponse', () => {
  test('exposes count from @odata.count', () => {
    const r = toListResponse(
      { value: [{ a: 1 }], '@odata.count': 42 },
      { limit: 20, offset: 0 },
    );
    expect(r).toEqual({ items: [{ a: 1 }], count: 42, nextOffset: undefined });
  });
  test('nextOffset when page is full', () => {
    const items = Array.from({ length: 5 }, (_, i) => ({ i }));
    const r = toListResponse({ value: items }, { limit: 5, offset: 10 });
    expect(r.nextOffset).toBe(15);
  });
  test('missing value array → empty items', () => {
    const r = toListResponse(
      { value: undefined as never },
      { limit: 5, offset: 0 },
    );
    expect(r.items).toEqual([]);
  });
});

describe('toListResponse — live-tenant payload shapes', () => {
  const rows = Array.from({ length: 7 }, (_, i) => ({
    id: `r${i}`,
    status: i % 2 === 0 ? 'OPEN' : 'DONE',
    extra: i,
  }));

  test('reads the @count annotation live tenants send', () => {
    const r = toListResponse(
      { value: [{ a: 1 }], '@count': 9 },
      {
        limit: 20,
        offset: 0,
      },
    );
    expect(r.count).toBe(9);
  });

  test('bare array: pages locally, nextOffset while rows remain', () => {
    const r = toListResponse(rows, { limit: 3, offset: 3 });
    expect(r.items.map((x) => x.id)).toEqual(['r3', 'r4', 'r5']);
    expect(r.nextOffset).toBe(6);
    expect(r.count).toBeUndefined();
    const last = toListResponse(rows, { limit: 3, offset: 6 });
    expect(last.items.map((x) => x.id)).toEqual(['r6']);
    expect(last.nextOffset).toBeUndefined();
  });

  test('bare array: where filters before paging; withCount gives the matching total', () => {
    const r = toListResponse(rows, {
      limit: 2,
      offset: 0,
      withCount: true,
      where: (x) => x.status === 'OPEN',
    });
    expect(r.items.map((x) => x.id)).toEqual(['r0', 'r2']);
    expect(r.count).toBe(4);
    expect(r.nextOffset).toBe(2);
  });

  test('bare array: fields keeps only the requested keys', () => {
    const r = toListResponse(rows, { limit: 1, offset: 0, fields: ['id'] });
    expect(r.items).toEqual([{ id: 'r0' }]);
  });

  test('null / undefined payload → empty items', () => {
    expect(toListResponse(undefined, { limit: 5, offset: 0 }).items).toEqual(
      [],
    );
  });
});
