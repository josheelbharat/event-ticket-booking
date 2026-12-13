import { FormEvent, useEffect, useRef, useState } from 'react';
import { api, messageOf } from '../lib/api';
import { formatDateTime, formatPrice, plural } from '../lib/format';
import { clampTickets, totalPrice } from '../lib/rules';
import { BookingReceipt, EventItem } from '../types';
import { Notice, buttonPrimary, buttonQuiet } from './ui';

interface Props {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (booking: BookingReceipt, event: EventItem) => void;
}

const stepperClass =
  'grid size-10 place-items-center rounded-full border border-line text-xl font-semibold hover:border-ink disabled:opacity-40';

export default function BookDialog({ event, onClose, onBooked }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Opens the native dialog when an event is chosen and closes it when cleared.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (event && !dialog.open) {
      setTickets(1);
      setError('');
      dialog.showModal();
    }
    if (!event && dialog.open) dialog.close();
  }, [event]);

  const seatsLeft = event?.seatsAvailable ?? 1;
  const change = (value: number) => setTickets(clampTickets(value, seatsLeft));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event) return;
    setSubmitting(true);
    setError('');
    try {
      const booking = await api<BookingReceipt>(`/api/events/${event.id}/book`, { method: 'POST', body: { tickets } });
      onBooked(booking, event);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="book-title"
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl bg-card p-0 text-ink"
    >
      {event && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
          <div>
            <h2 id="book-title" className="text-2xl font-bold">
              Book tickets
            </h2>
            <p className="mt-1 text-muted">
              {event.name}, {formatDateTime(event.dateTime)}
            </p>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span id="ticket-count-label" className="font-medium">
              Tickets
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => change(tickets - 1)} disabled={tickets <= 1} aria-label="One fewer ticket" className={stepperClass}>
                −
              </button>
              <input
                type="number"
                min={1}
                max={seatsLeft}
                value={tickets}
                onChange={(e) => change(Number(e.target.value))}
                aria-labelledby="ticket-count-label"
                className="w-16 rounded-xl border border-line bg-card py-2 text-center text-lg font-semibold tabular"
              />
              <button type="button" onClick={() => change(tickets + 1)} disabled={tickets >= seatsLeft} aria-label="One more ticket" className={stepperClass}>
                +
              </button>
            </div>
          </div>
          <p className="-mt-2 text-sm text-muted">
            {seatsLeft} {plural(seatsLeft, 'seat')} left at {formatPrice(event.ticketPrice)} each
          </p>

          <div className="flex items-baseline justify-between border-t border-line pt-4">
            <span className="text-muted">Total</span>
            <span className="text-2xl font-bold tabular">{formatPrice(totalPrice(event.ticketPrice, tickets))}</span>
          </div>

          {error && <Notice tone="error">{error}</Notice>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => dialogRef.current?.close()} className={buttonQuiet}>
              Close
            </button>
            <button type="submit" disabled={submitting} className={buttonPrimary}>
              {submitting ? 'Booking…' : `Book ${tickets} ${plural(tickets, 'ticket')}`}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
