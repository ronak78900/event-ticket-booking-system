# EventHub — Event Ticket Booking System

A full-stack Event Ticket Booking System built following **Test-Driven Development (TDD)** and **SOLID** design principles. It provides a FastAPI + SQLite RESTful backend secured with JWT authentication and a modern React + Tailwind CSS single-page application (SPA).

---

## Features & Architecture

### System Architecture & Booking Lifecycle

```mermaid
flowchart LR
    UI["React + Tailwind SPA"] -->|HTTPS / Bearer JWT| API["FastAPI Routers"]
    API --> Auth["AuthService (bcrypt + PyJWT)"]
    API --> Events["EventService (CRUD + Search)"]
    API --> Bookings["BookingService (Atomic Seat Lock)"]
    Auth --> DB[("SQLite (SQLAlchemy 2.0)")]
    Events --> DB
    Bookings --> DB
```

```mermaid
sequenceDiagram
    participant U as User
    participant API as FastAPI + BookingService
    participant DB as SQLite (events & bookings)

    U->>API: POST /api/events/:id/book { tickets }
    API->>DB: Verify event is upcoming
    API->>DB: UPDATE events SET seats_available = seats_available - N WHERE seats_available >= N
    alt Seats sufficient (rowcount == 1)
        API->>DB: INSERT bookings (total_price snapshot, status="confirmed")
        API-->>U: 201 Created (BookingOut)
    else Insufficient seats (rowcount == 0)
        API-->>U: 400 Bad Request (seats unchanged)
    end
```

### Backend (`backend/`)
- **Framework**: FastAPI with clean router -> service -> ORM layering.
- **Database**: SQLite via SQLAlchemy 2.0 (`event_booking.db`, foreign-key enforcement enabled).
- **Authentication & RBAC**:
  - `bcrypt` password hashing and `PyJWT` (`HS256`) bearer tokens.
  - Role-based access control (`user` vs `admin`).
- **Business Rules Enforced**:
  - **Unique `event_code`**: Case-insensitive uniqueness across create and update operations (`HTTP 409`).
  - **Ticket Count Validation**: Whole integers `>= 1` and `<= seats_available` (`HTTP 422`/`400`), using atomic SQL updates so invalid requests or concurrent reservations never corrupt seat counts.
  - **No Past Events**: Events whose start time has passed cannot be booked and are excluded from the default upcoming events feed.
  - **Booking Price Snapshot**: Stores `total_price = ticket_price_at_booking * tickets`, `booked_at`, and `status` (`confirmed` / `cancelled`) independently of later event price edits.
  - **Cancellation Rules**: Only the booking owner can cancel (`HTTP 403` otherwise), only before the event starts, and only once (`HTTP 400` on repeat attempts), returning tickets atomically to `seats_available`.

### Frontend (`frontend/`)
- **Stack**: React 18, Vite, Tailwind CSS 3, Lucide Icons.
- **User Flows**:
  - Sign In & Create Account forms (plus quick-fill demo buttons).
  - Upcoming Events dashboard with live seat badges, category accents, and disabled booking states for sold-out or past events.
  - Multi-criteria Search & Filter bar (name, venue, category, date range, price range, include past toggle).
  - Interactive Ticket Booking modal with quantity stepper and live total price calculation.
  - **My Bookings** page displaying booking history, status pills, snapshot totals, and one-click cancellation.
  - **Admin Console UI** (for admin accounts): Add Event, Edit Event, Add Seats, and Delete Event actions.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user (or admin with `admin_secret`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT access token |
| `GET` | `/api/auth/me` | Protected | Get the currently authenticated user profile |
| `GET` | `/api/events` | Protected | List all upcoming events chronologically |
| `GET` | `/api/events/search` | Protected | Search by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price` |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Protected | View the logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel a booking owned by the user |

---

## Local Setup & Running Instructions

### Prerequisites
- Python 3.11+ (tested on Python 3.13.1)
- Node.js 20+ & npm (tested on Node 26.15.0 / npm 11.21.3)

### 1. Backend Setup & Run

```powershell
# From the repository root
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Start the FastAPI server (auto-creates SQLite DB and seeds demo accounts/events)
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

The API will be available at `http://127.0.0.1:8000` (interactive Swagger docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend Setup & Run

```powershell
# In a second terminal from the repository root
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser. The Vite dev server proxies `/api/*` requests directly to `http://127.0.0.1:8000`.

### Seeded Demo Credentials
When the SQLite database is created on first startup (`SEED_DEMO_DATA=true`, enabled by default), two accounts and six sample events are seeded:
- **Standard User**: `alex@eventhub.com` / `User@123`
- **Admin User**: `admin@eventhub.com` / `Admin@123`

---

## Running Tests & Test Report

Run the backend and frontend test suites from the repository root:

```powershell
# Backend unit & integration tests with coverage
backend\.venv\Scripts\python.exe -m pytest backend\tests --cov=app --cov-report=term-missing

# Frontend component tests (Vitest + React Testing Library)
npm --prefix frontend test
```

Latest verified results: **30 backend tests passed (98% coverage)** and **8 frontend component tests passed**. See [TEST_REPORT.md](TEST_REPORT.md) for the complete output and Vite production build report.

---

## Screenshots

### Login & Registration
![Login and Registration](screenshots/login%20page%20.png)

### Upcoming Events Dashboard & Filters
![Upcoming Events Dashboard](screenshots/main%20page%201.png)

### Event Cards, Sold-Out State & Admin Controls
![Event Cards and Admin Controls](screenshots/main%20page%202.png)

### Book Tickets Modal
![Book Tickets Modal](screenshots/booking%20page%201%20.png)

### My Bookings Page
![My Bookings](screenshots/booking%20page%20.png)

### Admin Update Event Modal
![Admin Update Event](screenshots/booking%20update.png)

---

## My AI Usage

- **AI Tools Used**: Antigravity (powered by Gemini).
- **How AI Was Used**:
  1. **Architecture & Planning**: Designed the layered FastAPI structure (`routers/`, `services/`, `models.py`, `schemas.py`, `security.py`) and planned the Red-Green-Refactor commit cadence.
  2. **Test-Driven Development (TDD)**: Generated failing pytest specifications (`test_auth.py`, `test_events.py`, `test_bookings.py`, `test_edge_cases_and_seed.py`) covering atomic seat updates, price snapshotting, and cancellation authorization before implementing each backend module, plus Vitest + React Testing Library component tests (`AppComponents.test.jsx`).
  3. **Frontend Implementation**: Scaffolded the React + Tailwind CSS SPA components (`AuthView`, `EventFilters`, `EventCard`, `BookModal`, `EventFormModal`, `AddSeatsModal`, `MyBookingsView`) and UTC date formatting helpers.
  4. **Verification & Documentation**: Ran automated test suites with coverage reporting, verified the Vite production build, and drafted documentation.
- **Reflection on Workflow Impact**:
  Pairing strict TDD Red-Green commits with AI acceleration kept every feature anchored to explicit acceptance criteria. Writing tests before implementation caught edge cases early—such as preventing `bool` or fractional floats in ticket counts (`StrictInt`), normalizing timezone-aware vs naive UTC timestamps in SQLite, and ensuring atomic SQL updates prevent seat overselling.

---

## Submission Notes

To create a Git bundle for submission after adding screenshots and exporting your raw chat history to `prompts/`:

```powershell
git add .
git commit -m "docs: add screenshots and exported AI prompt history"
git bundle create <your-full-name>.bundle --all
git bundle verify <your-full-name>.bundle
```
