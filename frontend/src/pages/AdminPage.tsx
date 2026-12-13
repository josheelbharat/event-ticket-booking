import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import EventForm from '../components/EventForm';
import { Empty, Loading, Notice, buttonDanger, buttonQuiet, inputInline } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { formatDateTime, formatPrice, plural } from '../lib/format';
import { EventItem } from '../types';

export default function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState<Record<string, string>>({});
  const formPanel = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      setEvents(await api<EventItem[]>('/api/events'));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function report(message: string) {
    setError('');
    setNotice(message);
    void load();
  }

  function handleSaved(saved: EventItem, wasEditing: boolean) {
    setEditing(null);
    report(wasEditing ? `Saved changes to ${saved.name}.` : `Added ${saved.name}.`);
  }

  function startEditing(event: EventItem) {
    setEditing(event);
    setNotice('');
    formPanel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleDelete(event: EventItem) {
    if (!window.confirm(`Delete ${event.name}? Any bookings for it will be cancelled.`)) return;
    try {
      await api(`/api/events/${event.id}`, { method: 'DELETE' });
      if (editing?.id === event.id) setEditing(null);
      report(`Deleted ${event.name}.`);
    } catch (err) {
      setError(messageOf(err));
    }
  }

  async function handleAddSeats(e: FormEvent, event: EventItem) {
    e.preventDefault();
    const seats = Number(seatsToAdd[event.id]);
    try {
      const updated = await api<EventItem>(`/api/events/${event.id}/add-seats`, { method: 'POST', body: { seats } });
      setSeatsToAdd((current) => ({ ...current, [event.id]: '' }));
      report(`Added ${seats} ${plural(seats, 'seat')} to ${event.name}. It now has ${updated.seatsAvailable}.`);
    } catch (err) {
      setError(messageOf(err));
    }
  }

  return (
    <section>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Manage events</h1>
      <p className="mt-1 text-muted">Add, edit or delete events, and add seats to them.</p>

      <div className="mt-6 flex flex-col gap-3">
        {notice && <Notice tone="success">{notice}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,26rem)_1fr] lg:items-start">
        <div ref={formPanel} className="scroll-mt-24 rounded-2xl bg-card p-5 lg:sticky lg:top-24">
          <h2 className="text-xl font-semibold">{editing ? `Edit ${editing.name}` : 'Add an event'}</h2>
          <EventForm
            key={editing?.id ?? 'new'}
            initial={editing}
            onSaved={handleSaved}
            onCancel={editing ? () => setEditing(null) : undefined}
          />
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Upcoming events</h2>
          {loading ? (
            <Loading label="Loading events…" />
          ) : events.length === 0 ? (
            <Empty title="No upcoming events" body="Events you add will be listed here." />
          ) : (
            events.map((event) => (
              <article key={event.id} className="rounded-2xl bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold">{event.name}</h3>
                    <p className="text-sm text-muted">
                      {event.eventCode}, {event.venue}, {formatDateTime(event.dateTime)}
                    </p>
                    <p className="text-sm tabular">
                      {formatPrice(event.ticketPrice)} per ticket, {event.seatsAvailable} {plural(event.seatsAvailable, 'seat')} left
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => startEditing(event)} className={buttonQuiet}>
                      Edit
                    </button>
                    <button type="button" onClick={() => handleDelete(event)} className={buttonDanger}>
                      Delete
                    </button>
                  </div>
                </div>
                <form onSubmit={(e) => handleAddSeats(e, event)} className="mt-3 flex items-center gap-2">
                  <input
                    type="number"
                    required
                    min={1}
                    step={1}
                    placeholder="Seats"
                    aria-label={`Seats to add to ${event.name}`}
                    value={seatsToAdd[event.id] ?? ''}
                    onChange={(e) => setSeatsToAdd((current) => ({ ...current, [event.id]: e.target.value }))}
                    className={`${inputInline} w-28 py-1.5`}
                  />
                  <button type="submit" className={buttonQuiet}>
                    Add seats
                  </button>
                </form>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
