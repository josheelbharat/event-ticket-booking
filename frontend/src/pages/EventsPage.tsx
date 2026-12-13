import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import BookDialog from '../components/BookDialog';
import TicketCard from '../components/TicketCard';
import { Empty, Field, Loading, Notice, buttonPrimary, buttonQuiet, inputClass } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { plural } from '../lib/format';
import { bookingBlockReason } from '../lib/rules';
import { EMPTY_FILTERS, EventFilters, buildSearchQuery } from '../lib/search';
import { BookingReceipt, CATEGORY_LABELS, EVENT_CATEGORIES, EventItem } from '../types';

export default function EventsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<EventFilters>(EMPTY_FILTERS);
  const [activeQuery, setActiveQuery] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [lastBooking, setLastBooking] = useState<{ tickets: number; name: string } | null>(null);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    setError('');
    try {
      setEvents(await api<EventItem[]>(query ? `/api/events/search?${query}` : '/api/events'));
      setActiveQuery(query);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load('');
  }, [load]);

  const update = (key: keyof EventFilters) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters((current) => ({ ...current, [key]: e.target.value }));

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    void load(buildSearchQuery(filters));
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    void load('');
  }

  function handleBooked(booking: BookingReceipt, event: EventItem) {
    setSelected(null);
    setLastBooking({ tickets: booking.tickets, name: event.name });
    void load(activeQuery);
  }

  const summary = loading
    ? 'Finding events…'
    : `${events.length} ${plural(events.length, 'event')} ${activeQuery ? 'match your search' : 'coming up'}`;

  return (
    <section>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">What’s on</h1>
      <p className="mt-1 text-muted">{summary}</p>

      <form onSubmit={handleSearch} className="mt-6 rounded-2xl bg-card p-4" role="search">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            aria-label="Event name"
            placeholder="Search by event name"
            value={filters.name}
            onChange={update('name')}
            className={`${inputClass} sm:flex-1`}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((open) => !open)}
              aria-expanded={showFilters}
              aria-controls="more-filters"
              className={`${buttonQuiet} flex-1 sm:flex-none`}
            >
              {showFilters ? 'Fewer filters' : 'More filters'}
            </button>
            <button type="submit" className={`${buttonPrimary} flex-1 sm:flex-none`}>
              Search
            </button>
          </div>
        </div>

        {showFilters && (
          <div id="more-filters" className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Venue">
              <input value={filters.venue} onChange={update('venue')} placeholder="Any venue" className={inputClass} />
            </Field>
            <Field label="Category">
              <select value={filters.category} onChange={update('category')} className={inputClass}>
                <option value="">Any category</option>
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category]}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="From">
                <input type="date" value={filters.from} onChange={update('from')} className={inputClass} />
              </Field>
              <Field label="To">
                <input type="date" value={filters.to} onChange={update('to')} className={inputClass} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Min price (₹)">
                <input type="number" min={0} inputMode="numeric" value={filters.minPrice} onChange={update('minPrice')} className={inputClass} />
              </Field>
              <Field label="Max price (₹)">
                <input type="number" min={0} inputMode="numeric" value={filters.maxPrice} onChange={update('maxPrice')} className={inputClass} />
              </Field>
            </div>
            <div className="flex items-end">
              <button type="button" onClick={clearFilters} className={buttonQuiet}>
                Clear filters
              </button>
            </div>
          </div>
        )}
      </form>

      <div className="mt-6 flex flex-col gap-4">
        {lastBooking && (
          <Notice tone="success">
            Booked {lastBooking.tickets} {plural(lastBooking.tickets, 'ticket')} for {lastBooking.name}.
            {' '}
            <Link to="/bookings" className="font-semibold underline">
              View my bookings
            </Link>
          </Notice>
        )}
        {error && <Notice tone="error">{error}</Notice>}

        {loading ? (
          <Loading label="Loading events…" />
        ) : error ? null : events.length === 0 ? (
          activeQuery ? (
            <Empty
              title="No events match these filters"
              body="Try fewer filters or a wider date range."
              action={
                <button type="button" onClick={clearFilters} className={buttonQuiet}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <Empty
              title="No upcoming events yet"
              body={user?.role === 'admin' ? 'Add one from the Admin page.' : 'Check back soon.'}
            />
          )
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {events.map((event) => {
              const blocked = bookingBlockReason(event);
              return (
                <TicketCard
                  key={event.id}
                  event={event}
                  action={
                    <button type="button" onClick={() => setSelected(event)} disabled={blocked !== null} className={buttonPrimary}>
                      {blocked ?? 'Book'}
                    </button>
                  }
                />
              );
            })}
          </div>
        )}
      </div>

      <BookDialog event={selected} onClose={() => setSelected(null)} onBooked={handleBooked} />
    </section>
  );
}
