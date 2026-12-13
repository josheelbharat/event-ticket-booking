import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, buildSearchQuery } from './search';

describe('buildSearchQuery', () => {
  it('is empty when no filters are set', () => {
    expect(buildSearchQuery(EMPTY_FILTERS)).toBe('');
  });

  it('includes only the filters that are filled in, trimmed', () => {
    const query = buildSearchQuery({ ...EMPTY_FILTERS, name: '  rock ', category: 'concert', venue: '   ' });

    expect(query).toBe('name=rock&category=concert');
  });

  it('keeps price filters', () => {
    const params = new URLSearchParams(buildSearchQuery({ ...EMPTY_FILTERS, minPrice: '500', maxPrice: '2000' }));

    expect(params.get('minPrice')).toBe('500');
    expect(params.get('maxPrice')).toBe('2000');
  });

  it('sends "from" as the start of that day and "to" as the end of it, in local time', () => {
    const params = new URLSearchParams(buildSearchQuery({ ...EMPTY_FILTERS, from: '2026-12-20', to: '2026-12-31' }));

    expect(params.get('from')).toBe(new Date(2026, 11, 20, 0, 0, 0, 0).toISOString());
    expect(params.get('to')).toBe(new Date(2026, 11, 31, 23, 59, 59, 999).toISOString());
  });
});
