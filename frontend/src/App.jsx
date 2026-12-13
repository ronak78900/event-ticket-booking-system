import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, CheckCircle2, ShieldAlert, Sparkles, Ticket } from 'lucide-react';
import { authApi, bookingsApi, eventsApi } from './api/client';
import AddSeatsModal from './components/AddSeatsModal';
import AuthView from './components/AuthView';
import BookModal from './components/BookModal';
import EventCard from './components/EventCard';
import EventFilters from './components/EventFilters';
import EventFormModal from './components/EventFormModal';
import MyBookingsView from './components/MyBookingsView';
import Navbar from './components/Navbar';

const TOKEN_STORAGE_KEY = 'eventhub_jwt_token';

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
  include_past: false,
};

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || '');
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(Boolean(token));

  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);

  const [bookingEvent, setBookingEvent] = useState(null);
  const [eventFormTarget, setEventFormTarget] = useState(undefined);
  const [addSeatsTarget, setAddSeatsTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setUser(null);
    setEvents([]);
    setBookings([]);
    setActiveTab('events');
  }, []);

  const loadEvents = useCallback(
    async (activeFilters = filters, authToken = token) => {
      if (!authToken) return;
      setLoadingEvents(true);
      try {
        const hasSearchCriteria =
          activeFilters.name ||
          activeFilters.venue ||
          activeFilters.category ||
          activeFilters.start_date ||
          activeFilters.end_date ||
          activeFilters.min_price !== '' ||
          activeFilters.max_price !== '';

        const data = hasSearchCriteria
          ? await eventsApi.search(authToken, activeFilters)
          : await eventsApi.list(authToken, Boolean(activeFilters.include_past));
        setEvents(data);
      } catch (err) {
        if (err.status === 401) {
          handleLogout();
        } else {
          showToast(err.message, 'error');
        }
      } finally {
        setLoadingEvents(false);
      }
    },
    [filters, token, handleLogout, showToast]
  );

  const loadBookings = useCallback(
    async (authToken = token) => {
      if (!authToken) return;
      setLoadingBookings(true);
      try {
        const data = await bookingsApi.myBookings(authToken);
        setBookings(data);
      } catch (err) {
        if (err.status === 401) {
          handleLogout();
        } else {
          showToast(err.message, 'error');
        }
      } finally {
        setLoadingBookings(false);
      }
    },
    [token, handleLogout, showToast]
  );

  useEffect(() => {
    if (!token) {
      setInitializing(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const me = await authApi.me(token);
        if (!cancelled) {
          setUser(me);
          await Promise.all([loadEvents(EMPTY_FILTERS, token), loadBookings(token)]);
        }
      } catch {
        if (!cancelled) {
          handleLogout();
        }
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAuthSuccess = (authData) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, authData.access_token);
    setToken(authData.access_token);
    setUser(authData.user);
    showToast(`Welcome back, ${authData.user.name}!`);
  };

  const handleBookConfirm = async (eventId, tickets) => {
    await eventsApi.book(token, eventId, tickets);
    setBookingEvent(null);
    showToast(`Successfully booked ${tickets} ticket${tickets > 1 ? 's' : ''}!`);
    await Promise.all([loadEvents(filters), loadBookings()]);
  };

  const handleSaveEvent = async (payload, eventId) => {
    if (eventId) {
      await eventsApi.update(token, eventId, payload);
      showToast('Event updated successfully.');
    } else {
      await eventsApi.create(token, payload);
      showToast('New event created successfully.');
    }
    setEventFormTarget(undefined);
    await loadEvents(filters);
  };

  const handleAddSeatsConfirm = async (eventId, seats) => {
    await eventsApi.addSeats(token, eventId, seats);
    setAddSeatsTarget(null);
    showToast(`Added ${seats} seats to event inventory.`);
    await loadEvents(filters);
  };

  const handleDeleteEvent = async (event) => {
    if (!window.confirm(`Delete "${event.name}" (${event.event_code})?`)) {
      return;
    }
    try {
      await eventsApi.remove(token, event.id);
      showToast(`Deleted "${event.name}".`);
      await Promise.all([loadEvents(filters), loadBookings()]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancelBooking = async (booking) => {
    if (!window.confirm(`Cancel booking #${booking.id} for "${booking.event.name}"?`)) {
      return;
    }
    setCancellingId(booking.id);
    try {
      await bookingsApi.cancel(token, booking.id);
      showToast('Booking cancelled and seats restored.');
      await Promise.all([loadBookings(), loadEvents(filters)]);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const handleResetFilters = () => {
    setFilters(EMPTY_FILTERS);
    loadEvents(EMPTY_FILTERS);
  };

  const stats = useMemo(() => {
    const totalSeats = events.reduce((sum, ev) => sum + (ev.seats_available || 0), 0);
    const activeBookings = bookings.filter((b) => b.status === 'confirmed').length;
    return {
      upcomingCount: events.length,
      totalSeats,
      activeBookings,
    };
  }, [events, bookings]);

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Loading EventHub...
      </div>
    );
  }

  if (!user || !token) {
    return <AuthView onAuthSuccess={handleAuthSuccess} authApi={authApi} />;
  }

  const isAdmin = user.role === 'admin';

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCreateEvent={() => setEventFormTarget(null)}
        onLogout={handleLogout}
        bookingsCount={stats.activeBookings}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border shadow-2xl text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {toast.type === 'error' ? (
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Dashboard Stats Banner */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Events Listed</div>
              <div className="text-2xl font-extrabold text-white">
                {stats.upcomingCount}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
              <Ticket className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Seats Available</div>
              <div className="text-2xl font-extrabold text-white">
                {stats.totalSeats}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/75 border border-slate-800 p-4 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <CalendarCheck2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-xs text-slate-400">Your Confirmed Bookings</div>
              <div className="text-2xl font-extrabold text-white">
                {stats.activeBookings}
              </div>
            </div>
          </div>
        </section>

        {activeTab === 'events' ? (
          <>
            <EventFilters
              filters={filters}
              onChange={setFilters}
              onSearch={() => loadEvents(filters)}
              onReset={handleResetFilters}
              loading={loadingEvents}
            />

            {loadingEvents ? (
              <div className="py-16 text-center text-slate-400 text-sm">
                Loading events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-12 text-center space-y-3">
                <h2 className="text-lg font-bold text-white">No matching events</h2>
                <p className="text-sm text-slate-400">
                  Try adjusting your search criteria or reset filters to view all
                  upcoming events.
                </p>
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {events.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    isAdmin={isAdmin}
                    onBook={setBookingEvent}
                    onEdit={(target) => setEventFormTarget(target)}
                    onAddSeats={setAddSeatsTarget}
                    onDelete={handleDeleteEvent}
                  />
                ))}
              </section>
            )}
          </>
        ) : (
          <MyBookingsView
            bookings={bookings}
            loading={loadingBookings}
            cancellingId={cancellingId}
            onCancelBooking={handleCancelBooking}
            onExploreEvents={() => setActiveTab('events')}
          />
        )}
      </main>

      {bookingEvent && (
        <BookModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}

      {eventFormTarget !== undefined && (
        <EventFormModal
          initialEvent={eventFormTarget}
          onClose={() => setEventFormTarget(undefined)}
          onSave={handleSaveEvent}
        />
      )}

      {addSeatsTarget && (
        <AddSeatsModal
          event={addSeatsTarget}
          onClose={() => setAddSeatsTarget(null)}
          onConfirm={handleAddSeatsConfirm}
        />
      )}
    </div>
  );
}
