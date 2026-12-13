export interface EventFilters {
  name: string;
  venue: string;
  category: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

const PLAIN_FILTERS = ['name', 'venue', 'category', 'minPrice', 'maxPrice'] as const;

/** Date inputs give "YYYY-MM-DD"; this turns it into a local date. */
function localDay(day: string, hours: number, minutes: number, seconds: number, ms: number): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, hours, minutes, seconds, ms);
}

/** Builds the query string for GET /api/events/search, leaving out empty filters. */
export function buildSearchQuery(filters: EventFilters): string {
  const params = new URLSearchParams();

  for (const key of PLAIN_FILTERS) {
    const value = filters[key].trim();
    if (value) params.set(key, value);
  }
  // A date range should include the whole of both days.
  if (filters.from) params.set('from', localDay(filters.from, 0, 0, 0, 0).toISOString());
  if (filters.to) params.set('to', localDay(filters.to, 23, 59, 59, 999).toISOString());

  return params.toString();
}
