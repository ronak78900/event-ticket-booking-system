import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AuthView from '../AuthView';
import BookModal from '../BookModal';
import EventCard from '../EventCard';
import EventFilters from '../EventFilters';
import MyBookingsView from '../MyBookingsView';

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const sampleEvent = {
  id: 1,
  event_code: 'CON-2027-01',
  name: 'Aurora Synthwave World Tour',
  venue: 'Skyline Amphitheatre',
  category: 'concert',
  date_time: futureDate,
  ticket_price: 75,
  seats_available: 12,
};

describe('AuthView', () => {
  it('toggles between login and registration and handles demo quick-fill', async () => {
    const user = userEvent.setup();
    const mockAuthApi = {
      login: vi.fn().mockRejectedValue(new Error('Invalid email or password.')),
      register: vi.fn(),
    };

    render(<AuthView onAuthSuccess={vi.fn()} authApi={mockAuthApi} />);

    // Quick-fill Demo User populates login form and submits
    await user.click(screen.getByRole('button', { name: /Demo User/i }));
    await user.click(screen.getByRole('button', { name: /Sign In to EventHub/i }));

    expect(mockAuthApi.login).toHaveBeenCalledWith({
      email: 'alex@eventhub.com',
      password: 'User@123',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password.'
    );

    // Switch to Create Account tab
    await user.click(screen.getByRole('button', { name: /Create Account/i }));
    expect(screen.getByPlaceholderText('Alex Rivera')).toBeInTheDocument();
  });
});

describe('EventCard', () => {
  it('enables Book button for upcoming available events and hides admin actions for regular users', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(
      <EventCard
        event={sampleEvent}
        isAdmin={false}
        onBook={onBook}
        onEdit={vi.fn()}
        onAddSeats={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByText('Aurora Synthwave World Tour')).toBeInTheDocument();
    expect(screen.getByText('CON-2027-01')).toBeInTheDocument();
    expect(screen.getByText('$75.00')).toBeInTheDocument();
    expect(screen.getByText('12 seats left')).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /Book Tickets/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(sampleEvent);

    expect(screen.queryByRole('button', { name: /^Edit$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Delete$/i })).not.toBeInTheDocument();
  });

  it('disables Book button when event is sold out or already started', () => {
    const { rerender } = render(
      <EventCard
        event={{ ...sampleEvent, seats_available: 0 }}
        isAdmin={false}
        onBook={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /Sold Out/i })).toBeDisabled();

    rerender(
      <EventCard
        event={{ ...sampleEvent, date_time: pastDate }}
        isAdmin={false}
        onBook={vi.fn()}
      />
    );
    expect(
      screen.getByRole('button', { name: /Event Already Started/i })
    ).toBeDisabled();
  });

  it('renders Admin management actions when isAdmin is true', () => {
    render(
      <EventCard
        event={sampleEvent}
        isAdmin
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onAddSeats={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /Edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Delete/i })).toBeInTheDocument();
  });
});

describe('BookModal', () => {
  it('updates total price as ticket count changes and submits booking', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(<BookModal event={sampleEvent} onClose={vi.fn()} onConfirm={onConfirm} />);

    expect(screen.getByText('$75.00')).toBeInTheDocument();

    // Increment tickets to 2 via spinbutton input
    const input = screen.getByRole('spinbutton');
    await user.clear(input);
    await user.type(input, '2');

    expect(screen.getByText('$150.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Confirm Booking/i }));
    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(1, 2);
    });
  });
});

describe('MyBookingsView', () => {
  it('shows empty state when user has no bookings', () => {
    render(
      <MyBookingsView
        bookings={[]}
        loading={false}
        cancellingId={null}
        onCancelBooking={vi.fn()}
        onExploreEvents={vi.fn()}
      />
    );

    expect(screen.getByText(/No bookings yet/i)).toBeInTheDocument();
  });

  it('displays Cancel button only for confirmed upcoming bookings', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const bookings = [
      {
        id: 10,
        tickets: 2,
        total_price: 150,
        booked_at: futureDate,
        status: 'confirmed',
        event: sampleEvent,
      },
      {
        id: 11,
        tickets: 1,
        total_price: 75,
        booked_at: futureDate,
        status: 'cancelled',
        event: { ...sampleEvent, event_code: 'CON-2027-02', name: 'Jazz Night' },
      },
    ];

    render(
      <MyBookingsView
        bookings={bookings}
        loading={false}
        cancellingId={null}
        onCancelBooking={onCancel}
        onExploreEvents={vi.fn()}
      />
    );

    const cancelButtons = screen.getAllByRole('button', {
      name: /Cancel Booking/i,
    });
    expect(cancelButtons).toHaveLength(1);
    await user.click(cancelButtons[0]);
    expect(onCancel).toHaveBeenCalledWith(bookings[0]);
  });
});

describe('EventFilters', () => {
  it('calls onSearch when submitted and onReset when reset is clicked', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const onReset = vi.fn();

    render(
      <EventFilters
        filters={{
          name: '',
          venue: '',
          category: '',
          start_date: '',
          end_date: '',
          min_price: '',
          max_price: '',
          include_past: false,
        }}
        onChange={vi.fn()}
        onSearch={onSearch}
        onReset={onReset}
        loading={false}
      />
    );

    await user.click(screen.getByRole('button', { name: /Apply Filters/i }));
    expect(onSearch).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Reset/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
