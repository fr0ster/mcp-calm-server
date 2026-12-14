/**
 * Small helpers for building OData filter expressions safely from
 * user-provided strings.
 */

/**
 * Escape a string value for use inside OData single-quoted literals.
 * `don't` → `don''t`.
 */
export function escapeODataString(value: string): string {
  return value.replace(/'/g, "''");
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * OData literal for an id that is an `Edm.Guid` on live tenants.
 * A UUID goes unquoted (`projectId eq 3f2a…`): the single-quoted form
 * is an `Edm.String` and live tenants reject it with "The types
 * 'Edm.Guid' and 'Edm.String' are not compatible". Anything else stays a
 * quoted, escaped string literal, so non-UUID ids keep working as before.
 */
export function isODataGuid(value: string): boolean {
  return UUID_RE.test(value.trim());
}

export function odataGuidLiteral(value: string): string {
  const v = value.trim();
  return UUID_RE.test(v) ? v : `'${escapeODataString(value)}'`;
}

/**
 * Join multiple filter predicates with `and`. Undefined / empty
 * entries are skipped; if nothing is left, returns `undefined`.
 */
export function joinAndFilters(
  ...parts: (string | undefined)[]
): string | undefined {
  const kept = parts.filter((p): p is string => !!p && p.trim().length > 0);
  return kept.length === 0 ? undefined : kept.join(' and ');
}
