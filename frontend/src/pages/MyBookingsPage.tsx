import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, Loading, Notice, buttonDanger, buttonPrimary } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { formatDateTime, formatPrice, plural } from '../lib/format';
import { canCancel } from '../lib/rules';
import { Booking } from '../types';

function StatusBadge({ status }: { status: Booking['status'] }) {
  const style = status === 'confirmed' ? 'bg-success/10 text-success' : 'bg-line text-muted';
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
    </span>
  );
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    api<Booking[]>('/api/bookings/me')
      .then(setBookings)
      .catch((err) => setError(messageOf(err)))
      .finally(() => setLoading(false));
  }, []);

  async function handleCancel(booking: Booking) {
    const eventName = booking.event?.name ?? 'this event';
    if (!window.confirm(`Cancel ${booking.tickets} ${plural(booking.tickets, 'ticket')} for ${eventName}?`)) return;

    setCancellingId(booking.id);
    setError('');
    try {
      const updated = await api<Booking>(`/api/bookings/${booking.id}/cancel`, { method: 'POST' });
      setBookings((list) => list.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">My bookings</h1>
      <p className="mt-1 text-muted">You can cancel a booking any time before its event starts.</p>

      <div className="mt-6 flex flex-col gap-4">
        {error && <Notice tone="error">{error}</Notice>}

        {loading ? (
          <Loading label="Loading your bookings…" />
        ) : bookings.length === 0 && !error ? (
          <Empty
            title="No bookings yet"
            body="Tickets you book will show up here."
            action={
              <Link to="/" className={buttonPrimary}>
                Browse events
              </Link>
            }
          />
        ) : (
          bookings.map((booking) => (
            <article
              key={booking.id}
              className={`flex flex-col gap-4 rounded-2xl bg-card p-5 sm:flex-row sm:items-center ${booking.status === 'cancelled' ? 'opacity-75' : ''}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{booking.event?.name ?? 'Event removed'}</h2>
                  <StatusBadge status={booking.status} />
                </div>
                <p className="text-muted">
                  {booking.event
                    ? `${booking.event.venue}, ${formatDateTime(booking.event.dateTime)}`
                    : 'The organiser deleted this event, so the booking was cancelled.'}
                </p>
                <p className="mt-2 text-sm tabular">
                  {booking.tickets} {plural(booking.tickets, 'ticket')} for {formatPrice(booking.totalPrice)}
                  <span className="text-muted">, booked {formatDateTime(booking.bookedAt)}</span>
                </p>
              </div>
              {canCancel(booking) && (
                <button
                  type="button"
                  onClick={() => handleCancel(booking)}
                  disabled={cancellingId === booking.id}
                  className={buttonDanger}
                >
                  {cancellingId === booking.id ? 'Cancelling…' : 'Cancel booking'}
                </button>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
