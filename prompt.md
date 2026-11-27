# Build an Interactive Ticket Reservation & System Demonstration Platform

Build a visually polished, fully interactive frontend for my existing **High-Traffic Ticket Reservation System**.

The frontend is not just a ticket-booking website. It should demonstrate the engineering capabilities of the backend, especially concurrency control, idempotency, Redis caching, reservation expiration, and system observability.

## 1. Technology Stack

- React + Vite
- JavaScript (ES Modules, no TypeScript)
- Tailwind CSS v4
- React Router
- Axios
- Recharts
- Lucide React
- Framer Motion for subtle animations

Backend: Existing Node.js + Express API.

Do not modify the backend architecture or replace existing APIs.

## 2. Visual Direction

Create a premium, modern dark SaaS dashboard.

Design references:
- Linear
- Vercel
- Stripe Dashboard
- Modern fintech interfaces

Visual style:
- Graphite / near-black background
- Charcoal surfaces and subtle borders
- Electric blue primary accent
- Emerald success indicators
- Muted red error indicators
- Clean typography
- Subtle gradients and restrained glass effects
- Smooth transitions and micro-interactions
- Responsive desktop and mobile layouts

Avoid generic templates, excessive gradients, oversized cards, and unnecessary decoration.

The interface should look like a real production SaaS application.

## 3. Application Layout

Create a persistent sidebar with:

1. Overview
2. Events
3. My Reservations
4. System Playground
5. System Monitor

Include:
- Application logo and name: TicketFlow
- API connection indicator
- User profile / demo user selector
- Sidebar collapse functionality
- Responsive mobile navigation

## 4. Overview Dashboard

Build an operational dashboard showing:

- Total events
- Available seats
- Held seats
- Sold seats
- Active reservations
- API health
- PostgreSQL connection status
- Redis connection status

Include:
- Reservation activity chart
- Seat inventory distribution chart
- Recent activity feed
- Quick actions to browse events and open the playground

Fetch real data from the backend wherever possible. Never present mock values as live production metrics.

## 5. Events Page

Display events in polished cards.

Each event card should include:
- Event name
- Venue
- Event date
- Availability summary
- View seats action

Use the existing APIs:

GET /api/events
GET /api/events/:id
GET /api/events/:id/seats

Provide loading skeletons, empty states, and error states.

## 6. Interactive Seat Selection

This is one of the most important features.

Build a visually appealing interactive seat map.

Requirements:
- Display seats in rows and columns.
- Differentiate AVAILABLE, HELD, and SOLD seats.
- Use distinct colors and a legend.
- Allow selecting multiple available seats if supported by the backend API.
- Show selected seat details and total price.
- Display a booking summary.
- Prevent selecting unavailable seats.
- Refresh availability after reservation operations.
- Show clear conflict notifications if another request reserves a seat first.

Clicking a seat should visually update its selection state.

The seat map must be interactive, not a static illustration.

Use the actual event-seat data returned by the backend.

## 7. Reservation Management

Implement reservation creation using:

POST /api/reservations

Generate an Idempotency-Key for each new logical reservation operation.

Display:
- Reservation ID
- Event and seat information
- Reservation status
- Expiration countdown
- Confirmation action
- Cancellation action

Use:

POST /api/reservations/:id/confirm

POST /api/reservations/:id/cancel

Implement a live countdown for PENDING reservations.

When a reservation expires, update the interface accordingly.

Handle 409 conflicts, 400 validation errors, and unexpected API failures gracefully.

## 8. System Playground — Main Showcase Feature

This page should demonstrate the actual backend engineering mechanisms interactively.

Create four interactive modules.

### A. Concurrency Simulator

Allow users to:
- Select an event seat.
- Set the number of concurrent requests (1–100).
- Launch concurrent reservation attempts.
- Observe successful and rejected requests.
- View HTTP status codes.
- Display execution duration.
- Show the final reservation count.

Visualize the outcome:

- 201: Reservation created
- 409: Seat unavailable / conflict
- 429: Rate limited
- 500: Server error

Display a live result summary and a request activity table.

All requests must hit the real backend.

Use a unique idempotency key for each independent logical request. Use a shared key only when explicitly testing idempotent retries.

### B. Idempotency Playground

Allow users to:
- Enter an idempotency key.
- Select a seat.
- Submit the request.
- Replay the exact same request.
- Reuse the same key with a different seat.

Show:
- Original reservation ID
- Replay response
- Conflict response
- HTTP status
- Request history

Demonstrate that retries do not create duplicate reservations.

### C. Cache Playground

Allow users to:
- Fetch seat availability.
- Observe cache hit/miss information when exposed by the backend.
- Clear the Redis cache only if a safe backend operation exists.
- Trigger multiple concurrent reads.
- Compare cold-cache and warm-cache response latency.

Do not invent cache status if the backend does not expose it.

### D. Reservation Lifecycle

Create an interactive state visualization:

AVAILABLE → HELD → CONFIRMED → SOLD

Also demonstrate:

HELD → EXPIRED → AVAILABLE

Allow users to perform the actual reservation, confirmation, and cancellation operations through the backend.

## 9. System Monitor

Build a monitoring dashboard.

Include:
- API availability
- PostgreSQL readiness
- Redis readiness
- HTTP request rate
- HTTP latency
- HTTP error rate
- Reservation success count
- Reservation conflict count
- Idempotent replay count

Use:

GET /health/live
GET /health/ready
GET /metrics

Parse Prometheus metrics when available.

Use Recharts for time-series visualizations where appropriate.

Add manual refresh and configurable polling intervals.

Clearly distinguish live metrics from unavailable metrics.

## 10. API Integration

Create a centralized Axios instance in:

src/services/api.js

Use environment configuration:

VITE_API_URL=http://localhost:3000

All API calls should go through reusable service functions.

Handle:
- Loading states
- API failures
- Network errors
- Request cancellation where appropriate
- 409 conflicts
- 429 rate limiting

Do not hardcode seeded database IDs.

Provide a demo user selector or a configurable demo user ID.

## 11. UX Requirements

Every interactive element must work.

Include:
- Toast notifications
- Confirmation dialogs
- Loading indicators
- Skeleton screens
- Empty states
- Error states
- Responsive layouts
- Accessible controls
- Keyboard navigation for seat selection
- Clear status badges

Use optimistic UI updates only when they can be safely reconciled with backend responses.

Never assume a reservation succeeded before the backend confirms it.

## 12. Code Architecture

Organize the frontend into reusable components:

src/
├── components/
│   ├── layout/
│   ├── dashboard/
│   ├── events/
│   ├── seats/
│   ├── reservations/
│   ├── playground/
│   ├── monitoring/
│   └── ui/
├── pages/
├── services/
├── hooks/
├── context/
├── utils/
├── App.jsx
└── main.jsx

Keep API logic separate from presentation components.

Use reusable hooks for API requests and reservation state.

## 13. Important Engineering Constraints

- Do not modify the existing backend.
- Do not invent API endpoints.
- Do not use mock data as if it were real.
- Do not simulate successful reservations locally.
- Do not bypass backend concurrency control.
- Do not assume the backend supports multi-seat atomic reservations.
- Do not expose database credentials.
- Do not build unnecessary authentication or payment systems.
- Do not introduce TypeScript.

If an API capability is missing, clearly identify it and build the interface around the capabilities that actually exist.

## 14. Final Deliverable

Build a complete, responsive, visually polished frontend that connects to the existing backend.

Prioritize these features:

1. Interactive seat selection
2. Reservation lifecycle
3. Concurrency simulator
4. Idempotency playground
5. System monitoring

The most important demonstration should be opening two browser sessions, attempting to reserve the same seat, and observing one successful reservation and one conflict.

The final result should feel like a professional SaaS product and serve as an interactive demonstration of a real distributed-system-inspired backend.