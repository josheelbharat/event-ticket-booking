import { ReactNode } from 'react';
import { dayOfMonth, formatDateTime, formatPrice, monthShort } from '../lib/format';
import { bookingBlockReason } from '../lib/rules';
import { CATEGORY_LABELS, EventCategory, EventItem } from '../types';

const STUB_COLOUR: Record<EventCategory, string> = {
  concert: 'bg-concert',
  conference: 'bg-conference',
  sports: 'bg-sports',
  theatre: 'bg-theatre',
  other: 'bg-other',
};

/** An event drawn as a ticket: details on the left, a tear-off stub with the date on the right. */
export default function TicketCard({ event, action }: { event: EventItem; action?: ReactNode }) {
  const seatsLabel = bookingBlockReason(event) ?? `${event.seatsAvailable} left`;

  return (
    <article className="flex min-h-48 rounded-2xl bg-card">
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-5">
        <h2 className="text-xl font-semibold leading-snug text-balance">{event.name}</h2>
        <p className="text-muted">{event.venue}</p>
        <p className="text-muted">{formatDateTime(event.dateTime)}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <p className="tabular">
            <span className="text-lg font-semibold">{formatPrice(event.ticketPrice)}</span>{' '}
            <span className="text-sm text-muted">per ticket</span>
          </p>
          {action}
        </div>
      </div>
      <div
        className={`ticket-stub flex w-24 shrink-0 flex-col items-center justify-center rounded-r-2xl border-l-2 border-dashed border-paper px-2 py-4 text-center text-white sm:w-28 ${STUB_COLOUR[event.category]}`}
      >
        <span className="text-xs font-medium opacity-90">{CATEGORY_LABELS[event.category]}</span>
        <span className="mt-1 text-4xl font-bold leading-none tabular">{dayOfMonth(event.dateTime)}</span>
        <span className="text-sm font-medium">{monthShort(event.dateTime)}</span>
        <span className="mt-3 rounded-full bg-white/20 px-2 py-0.5 text-xs font-semibold">{seatsLabel}</span>
      </div>
    </article>
  );
}
