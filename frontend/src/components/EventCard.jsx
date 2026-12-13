import { Calendar, Edit3, MapPin, PlusCircle, Ticket, Trash2, Users } from 'lucide-react';
import {
  formatCurrency,
  formatEventDate,
  getCategoryStyle,
  isEventStarted,
} from '../utils/formatters';

export default function EventCard({
  event,
  isAdmin,
  onBook,
  onEdit,
  onAddSeats,
  onDelete,
}) {
  const style = getCategoryStyle(event.category);
  const started = isEventStarted(event.date_time);
  const soldOut = event.seats_available <= 0;
  const bookDisabled = started || soldOut;

  let seatStatusText = `${event.seats_available} seats left`;
  let seatBadgeClass = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  if (soldOut) {
    seatStatusText = 'Sold Out';
    seatBadgeClass = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  } else if (event.seats_available <= 20) {
    seatBadgeClass = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }

  return (
    <article className="group relative flex flex-col rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 overflow-hidden shadow-lg shadow-black/20 transition-all duration-200 hover:-translate-y-0.5">
      {/* Top Accent Strip */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${style.accent}`} />

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${style.badge}`}
          >
            {event.category}
          </span>
          <span className="text-[11px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded-md border border-slate-800">
            {event.event_code}
          </span>
        </div>

        <h3 className="text-lg font-bold text-white leading-snug group-hover:text-indigo-300 transition">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-xs sm:text-sm text-slate-300">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{formatEventDate(event.date_time)}</span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Ticket Price
            </div>
            <div className="text-xl font-extrabold text-white">
              {formatCurrency(event.ticket_price)}
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${seatBadgeClass}`}
          >
            <Users className="w-3.5 h-3.5" />
            {seatStatusText}
          </span>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            disabled={bookDisabled}
            onClick={() => onBook(event)}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-md shadow-indigo-600/20 transition"
          >
            <Ticket className="w-4 h-4" />
            {started
              ? 'Event Already Started'
              : soldOut
                ? 'Sold Out'
                : 'Book Tickets'}
          </button>

          {isAdmin && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-400" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => onAddSeats(event)}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-medium text-slate-300 transition"
              >
                <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                Seats
              </button>
              <button
                type="button"
                onClick={() => onDelete(event)}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-950 hover:bg-rose-950/60 border border-slate-800 hover:border-rose-500/40 text-xs font-medium text-rose-300 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
