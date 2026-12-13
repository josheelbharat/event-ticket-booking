import { ChangeEvent, FormEvent, useState } from 'react';
import { api, messageOf } from '../lib/api';
import { toDateTimeInput } from '../lib/format';
import { CATEGORY_LABELS, EVENT_CATEGORIES, EventItem } from '../types';
import { Field, Notice, buttonPrimary, buttonQuiet, inputClass } from './ui';

type FormState = Record<'eventCode' | 'name' | 'venue' | 'category' | 'dateTime' | 'ticketPrice' | 'seatsAvailable', string>;

function toFormState(event: EventItem | null): FormState {
  if (!event) {
    return { eventCode: '', name: '', venue: '', category: 'concert', dateTime: '', ticketPrice: '', seatsAvailable: '' };
  }
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toDateTimeInput(event.dateTime),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

interface Props {
  /** The event being edited, or null to add a new one. */
  initial: EventItem | null;
  onSaved: (event: EventItem, wasEditing: boolean) => void;
  onCancel?: () => void;
}

export default function EventForm({ initial, onSaved, onCancel }: Props) {
  const [form, setForm] = useState<FormState>(() => toFormState(initial));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key: keyof FormState) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((current) => ({ ...current, [key]: e.target.value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const body = {
      eventCode: form.eventCode,
      name: form.name,
      venue: form.venue,
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };
    try {
      const saved = initial
        ? await api<EventItem>(`/api/events/${initial.id}`, { method: 'PUT', body })
        : await api<EventItem>('/api/events', { method: 'POST', body });
      if (!initial) setForm(toFormState(null));
      onSaved(saved, initial !== null);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2">
      <Field label="Event code">
        <input required minLength={2} maxLength={20} value={form.eventCode} onChange={set('eventCode')} placeholder="ROCK-2027" className={`${inputClass} uppercase`} />
      </Field>
      <Field label="Category">
        <select value={form.category} onChange={set('category')} className={inputClass}>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_LABELS[category]}
            </option>
          ))}
        </select>
      </Field>
      <div className="sm:col-span-2">
        <Field label="Name">
          <input required minLength={2} value={form.name} onChange={set('name')} className={inputClass} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Venue">
          <input required minLength={2} value={form.venue} onChange={set('venue')} className={inputClass} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Date and time">
          <input type="datetime-local" required value={form.dateTime} onChange={set('dateTime')} className={inputClass} />
        </Field>
      </div>
      <Field label="Ticket price (₹)">
        <input type="number" required min={0} step="0.01" value={form.ticketPrice} onChange={set('ticketPrice')} className={inputClass} />
      </Field>
      <Field label="Seats available">
        <input type="number" required min={0} step={1} value={form.seatsAvailable} onChange={set('seatsAvailable')} className={inputClass} />
      </Field>

      {error && (
        <div className="sm:col-span-2">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" disabled={saving} className={buttonPrimary}>
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Add event'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className={buttonQuiet}>
            Stop editing
          </button>
        )}
      </div>
    </form>
  );
}
