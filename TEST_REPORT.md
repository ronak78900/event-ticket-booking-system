# Test Report — Event Ticket Booking System

## Summary

- **Backend Test Suite**: `30 passed, 0 failed` (`pytest 9.2.0` on Python `3.13.1`)
- **Backend Code Coverage**: `98%` (`507` statements, `10` missed)
- **Frontend Test Suite**: `8 passed, 0 failed` (`vitest 5.1.2` + React Testing Library)
- **Frontend Production Build**: `vite build` succeeded (`1587` modules transformed)

## Backend Test Execution (`pytest --cov=app --cov-report=term-missing`)

```text
============================= test session starts =============================
platform win32 -- Python 3.13.1, pytest-9.2.0, pluggy-1.7.0
rootdir: backend
configfile: pytest.ini
plugins: anyio-4.16.0, cov-7.1.0
collecting ... collected 30 items

backend/tests/test_auth.py::test_register_user_succeeds_and_returns_token PASSED [  3%]
backend/tests/test_auth.py::test_register_duplicate_email_is_rejected PASSED [  6%]
backend/tests/test_auth.py::test_register_invalid_payload_returns_422 PASSED [ 10%]
backend/tests/test_auth.py::test_register_admin_with_valid_secret PASSED [ 13%]
backend/tests/test_auth.py::test_register_admin_with_invalid_secret_is_forbidden PASSED [ 16%]
backend/tests/test_auth.py::test_login_succeeds_with_valid_credentials PASSED [ 20%]
backend/tests/test_auth.py::test_login_fails_with_wrong_password PASSED  [ 23%]
backend/tests/test_auth.py::test_login_fails_for_unknown_email PASSED    [ 26%]
backend/tests/test_auth.py::test_protected_endpoint_requires_valid_jwt PASSED [ 30%]
backend/tests/test_bookings.py::test_book_tickets_creates_record_and_decrements_seats PASSED [ 33%]
backend/tests/test_bookings.py::test_booking_total_price_snapshots_price_at_booking_time PASSED [ 36%]
backend/tests/test_bookings.py::test_booking_invalid_ticket_counts_do_not_change_seats PASSED [ 40%]
backend/tests/test_bookings.py::test_cannot_book_past_event PASSED       [ 43%]
backend/tests/test_bookings.py::test_my_bookings_only_returns_logged_in_users_bookings PASSED [ 46%]
backend/tests/test_bookings.py::test_cancel_booking_restores_seats_and_cannot_cancel_twice PASSED [ 50%]
backend/tests/test_bookings.py::test_other_user_cannot_cancel_someone_elses_booking PASSED [ 53%]
backend/tests/test_bookings.py::test_cannot_cancel_booking_after_event_has_started PASSED [ 56%]
backend/tests/test_bookings.py::test_deleting_event_cascades_cleanly_without_server_error PASSED [ 60%]
backend/tests/test_bookings.py::test_concurrent_bookings_cannot_oversell_available_seats PASSED [ 63%]
backend/tests/test_edge_cases_and_seed.py::test_health_check_and_missing_resource_errors PASSED [ 66%]
backend/tests/test_edge_cases_and_seed.py::test_demo_seeding_creates_default_admin_user_and_events_idempotently PASSED [ 70%]
backend/tests/test_events.py::test_admin_can_create_event PASSED         [ 73%]
backend/tests/test_events.py::test_regular_user_cannot_create_update_delete_or_add_seats PASSED [ 76%]
backend/tests/test_events.py::test_events_endpoints_require_authentication PASSED [ 80%]
backend/tests/test_events.py::test_duplicate_event_code_rejected_on_create PASSED [ 83%]
backend/tests/test_events.py::test_list_upcoming_events_excludes_past_events_and_sorts_chronologically PASSED [ 86%]
backend/tests/test_events.py::test_admin_can_update_event_and_duplicate_code_is_rejected PASSED [ 90%]
backend/tests/test_events.py::test_admin_can_delete_event PASSED         [ 93%]
backend/tests/test_events.py::test_admin_can_add_seats_and_rejects_invalid_counts PASSED [ 96%]
backend/tests/test_events.py::test_search_events_by_name_venue_category_date_and_price PASSED [100%]

=============================== tests coverage ================================
Name                                      Stmts   Miss  Cover   Missing
-----------------------------------------------------------------------
backend\app\__init__.py                       0      0   100%
backend\app\config.py                        11      0   100%
backend\app\database.py                      27      0   100%
backend\app\main.py                          32      0   100%
backend\app\models.py                        42      1    98%   20
backend\app\routers\__init__.py               0      0   100%
backend\app\routers\auth.py                  18      1    94%   43
backend\app\routers\bookings.py              16      0   100%
backend\app\routers\events.py                37      0   100%
backend\app\schemas.py                      100      3    97%   11, 93, 100
backend\app\security.py                      42      2    95%   84, 92
backend\app\seed.py                          16      0   100%
backend\app\services\__init__.py              0      0   100%
backend\app\services\auth_service.py         34      0   100%
backend\app\services\booking_service.py      44      1    98%   105
backend\app\services\event_service.py        88      2    98%   20, 133
-----------------------------------------------------------------------
TOTAL                                       507     10    98%
======================= 30 passed, 1 warning in 23.49s ========================
```

## Frontend Component Tests (`npm --prefix frontend test`)

```text
 RUN  v5.1.2 C:/Users/ronak/project/Event ticket booking/frontend

 ✓ src/components/__tests__/AppComponents.test.jsx (8 tests) 628ms

 Test Files  1 passed (1)
      Tests  8 passed (8)
   Duration  2.76s
```

## Frontend Build Verification (`npm --prefix frontend run build`)

```text
vite v6.4.6 building for production...
transforming...
✓ 1587 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.82 kB │ gzip:  0.47 kB
dist/assets/index-bY00mdel.css   26.24 kB │ gzip:  5.28 kB
dist/assets/index-B0nkhkQO.js   198.42 kB │ gzip: 57.79 kB
✓ built in 5.60s
```
