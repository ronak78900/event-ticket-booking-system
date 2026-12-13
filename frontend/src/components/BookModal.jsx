import { useState } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import { formatCurrency, formatEventDate } from '../utils/formatters';

export default function BookModal({ event, onClose, onConfirm }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const maxSeats = event.seats_available;
  const totalPrice = (Number(event.ticket_price) * Number(tickets || 0)).toFixed(2);

  const handleCountChange = (nextValue) => {
    const parsed = parseInt(nextValue, 10);
    if (Number.isNaN(parsed)) {
      setTickets('');
      return;
    }
    setTickets(Math.max(1, Math.min(maxSeats, parsed)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const count = Number(tickets);
    if (!Number.isInteger(count) || count < 1 || count > maxSeats) {
      setError(`Please select between 1 and ${maxSeats} tickets.`);
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm(event.id, count);
    } catch (err) {
      setError(err.message || 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Ticket className="w-5 h-5 text-indigo-400" />
            <span>Book Tickets</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-1">
            <div className="text-xs font-mono text-indigo-300">{event.event_code}</div>
            <h3 className="text-base font-bold text-white">{event.name}</h3>
            <p className="text-xs text-slate-400">
              {event.venue} • {formatEventDate(event.date_time)}
            </p>
            <p className="text-xs text-emerald-400 pt-1">
              {maxSeats} seats currently available
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Number of Tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleCountChange((Number(tickets) || 1) - 1)}
                disabled={Number(tickets) <= 1}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={1}
                max={maxSeats}
                step={1}
                value={tickets}
                onChange={(e) => handleCountChange(e.target.value)}
                className="w-full text-center py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold text-base focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => handleCountChange((Number(tickets) || 1) + 1)}
                disabled={Number(tickets) >= maxSeats}
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-indigo-500/10 border border-indigo-500/25">
            <span className="text-sm text-slate-300">Total Price</span>
            <span className="text-xl font-extrabold text-white">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-sm font-medium text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
