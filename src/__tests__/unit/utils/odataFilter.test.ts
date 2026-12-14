import {
  escapeODataString,
  isODataGuid,
  joinAndFilters,
  odataGuidLiteral,
} from '../../../utils/odataFilter';

describe('escapeODataString', () => {
  test("doubles single quotes: don't → don''t", () => {
    expect(escapeODataString("don't")).toBe("don''t");
  });
  test('no quotes → unchanged', () => {
    expect(escapeODataString('plain')).toBe('plain');
  });
});

describe('joinAndFilters', () => {
  test('joins with " and "', () => {
    expect(joinAndFilters('a eq 1', 'b eq 2')).toBe('a eq 1 and b eq 2');
  });
  test('skips undefined / empty', () => {
    expect(joinAndFilters('a eq 1', undefined, '', '   ', 'b eq 2')).toBe(
      'a eq 1 and b eq 2',
    );
  });
  test('all empty → undefined', () => {
    expect(joinAndFilters(undefined, '')).toBeUndefined();
  });
});

describe('odataGuidLiteral', () => {
  test('UUID → unquoted Edm.Guid literal', () => {
    expect(odataGuidLiteral('3F2A9C1E-0B4D-4E8F-9A7B-1C2D3E4F5A6B')).toBe(
      '3F2A9C1E-0B4D-4E8F-9A7B-1C2D3E4F5A6B',
    );
  });
  test('non-UUID → quoted, escaped string literal', () => {
    expect(odataGuidLiteral('P1')).toBe("'P1'");
    expect(odataGuidLiteral("o'k")).toBe("'o''k'");
  });
});

describe('isODataGuid', () => {
  test('true for a UUID (any case, surrounding space ignored)', () => {
    expect(isODataGuid(' 3F2A9C1E-0B4D-4E8F-9A7B-1C2D3E4F5A6B ')).toBe(true);
  });
  test('false for other ids', () => {
    expect(isODataGuid('P1')).toBe(false);
  });
});
