import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import {
  formatCurrency,
  formatEventDate,
  isEventStarted,
} from '../utils/formatters';

export default function MyBookingsView({
  bookings,
  loading,
  cancellingId,
  onCancelBooking,
  onExploreEvents,
}) {
  if (loading) {
    return (
      <div className="py-16 text-center text-slate-400 text-sm">
        Loading your bookings...
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-12 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
          <Ticket className="w-6 h-6 text-indigo-400" />
        </div>
        <h2 className="text-xl font-bold text-white">No bookings yet</h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          You haven&apos;t reserved tickets for any upcoming events yet. Explore the
          event catalog to book your first seats.
        </p>
        <button
          type="button"
          onClick={onExploreEvents}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-600/20"
        >
          Browse Upcoming Events
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">My Bookings</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Manage your confirmed reservations and cancellations before event start.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {bookings.map((booking) => {
          const isCancelled = booking.status === 'cancelled';
          const started = isEventStarted(booking.event.date_time);
          const canCancel = !isCancelled && !started;

          return (
            <div
              key={booking.id}
              className="rounded-2xl bg-slate-900/85 border border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      isCancelled
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {isCancelled ? (
                      <XCircle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span className="capitalize">{booking.status}</span>
                  </span>

                  <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {booking.event.event_code}
                  </span>
                  <span className="text-xs text-slate-500">
                    Booking #{booking.id}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white">
                  {booking.event.name}
                </h3>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {booking.event.venue}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Event: {formatEventDate(booking.event.date_time)}
                  </span>
                  <span className="text-slate-400">
                    Booked on {formatEventDate(booking.booked_at)}
                  </span>
                </div>
              </div>

              <div className="flex sm:flex-row flex-col items-start sm:items-center gap-4 md:text-right border-t md:border-t-0 border-slate-800 pt-3 md:pt-0">
                <div>
                  <div className="text-xs text-slate-400">
                    {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                  </div>
                  <div className="text-xl font-extrabold text-white">
                    {formatCurrency(booking.total_price)}
                  </div>
                </div>

                {canCancel ? (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => onCancelBooking(booking)}
                    className="px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-semibold transition disabled:opacity-50"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800">
                    {isCancelled ? 'Cancelled' : 'Event Started'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
