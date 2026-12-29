# Requirements Specification — YES INTERNET Smart Travel Agency

## 1. Introduction

**YES INTERNET – Smart Travel Agency** is a full-stack commercial travel agency management platform built as a realistic **one-month internship project (4 weeks / 20 working days)**. The platform enables visitors to explore multilingual travel destinations and offers, clients to book trips and track simulated payments, agents to manage offers and bookings, administrators to govern users and analytics, and all users to benefit from a **grounded multilingual AI Chatbot** and a **deterministic travel Recommendation System** backed by real MongoDB data.

## 2. Glossary

- **Platform**: The YES INTERNET web application (React/Vite frontend + Node/Express REST API + MongoDB database).
- **Visitor**: An unauthenticated user browsing the public site and interacting with non-private discovery features.
- **Client**: An authenticated user with role `client` who books trips, views payments, uses personalized AI features, and tracks conversations/recommendations.
- **Agent**: An authenticated user with role `agent` who manages destinations, offers, client bookings, and simulated payment confirmations.
- **Admin**: An authenticated user with role `admin` who has full governance over users, roles, catalog, bookings, payments, AI logs, and platform analytics.
- **Localized Field**: A MongoDB embedded object `{ fr: string, en: string, ar: string }` storing content in French, English, and Arabic.
- **Grounded Response**: An AI chatbot or recommendation explanation derived strictly from verified MongoDB documents retrieved immediately prior to calling the LLM.
- **Deterministic Recommendation**: A reproducible scoring calculation executed in Node.js against real MongoDB `offers` (no LLM involvement in ranking or pricing).
- **Simulated Payment**: A realistic internal payment lifecycle (`pending`, `paid`, `failed`, `refunded`) recorded in MongoDB without charging real bank cards during the internship.

## 3. Scope Boundaries (One-Month Internship)

### In Scope (MVP)
- Public website (home, destinations, offers, offer details, about/contact info).
- JWT + bcrypt authentication with RBAC (`client`, `agent`, `admin`).
- Full French (`fr`), English (`en`), and Arabic (`ar` with RTL layout) interface and content support.
- Real MongoDB database with Mongoose across all 7 collections: `users`, `destinations`, `offers`, `bookings`, `payments`, `conversations`, `recommendations`.
- Client, Agent, and Admin role-scoped dashboards.
- Concurrency-safe booking creation and cancellation with live seat tracking.
- Simulated payment recording, agent confirmation, and printable/viewable booking summary.
- Deterministic recommendation engine with LLM natural-language explanations and template fallback.
- Grounded multilingual AI chatbot saving conversations in MongoDB, with LLM provider abstraction and safe DB-only fallback.
- Seed script with rich, realistic trilingual sample data (`fr`, `en`, `ar`).
- Core automated tests for auth/RBAC, booking seat safety, recommendation scoring, and AI grounding fallback.

### Out of Scope (Post-Internship Stretch)
- Live credit card processing (Stripe / CMI / PayPal production integration).
- Real email/SMS/WhatsApp transactional notifications (SMTP/Twilio).
- Cloud object storage uploads (S3/Cloudinary) — MVP uses validated image URLs (with optional local static upload support if needed later).
- Real-time WebSocket notifications or live agent-client chat handoff.
- External GDS / airline / hotel inventory APIs (Amadeus, Booking.com).
- Multi-currency live FX conversion API (MVP uses a single configurable default currency via env var).
- Refresh-token rotation / OAuth2 social login.

---

## 4. Functional Requirements

### Requirement 1: Multilingual Support (FR / EN / AR) & RTL Layout
**User Story:** As any user, I want to use the entire application in French, English, or Arabic (with proper right-to-left layout for Arabic) so that I can browse, book, and chat comfortably in my language.

**Acceptance Criteria:**
1. **WHEN** a user selects French (`fr`), English (`en`), or Arabic (`ar`), **THE SYSTEM SHALL** update all UI labels, navigation, forms, dashboard widgets, validation messages, and localized catalog content to that language.
2. **WHEN** Arabic (`ar`) is active, **THE SYSTEM SHALL** set `<html lang="ar" dir="rtl">`, load an Arabic-friendly font (e.g., Cairo or Tajawal), and mirror spacing, borders, icons, drawers, and text alignment using Tailwind logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`).
3. **WHEN** French (`fr`) or English (`en`) is active, **THE SYSTEM SHALL** set `dir="ltr"` and render Latin typography cleanly.
4. **WHEN** an authenticated user changes language, **THE SYSTEM SHALL** persist `preferredLanguage` in the `users` collection in MongoDB; for anonymous visitors, **THE SYSTEM SHALL** store only the UI locale preference in browser storage (no business data in `localStorage`).
5. **WHERE** catalog content (`destinations`, `offers`) is stored in MongoDB, **THE SYSTEM SHALL** store multilingual text as `{ fr, en, ar }` objects and fall back gracefully (`requested` → `fr` → `en`) if a translation is missing.

### Requirement 2: Authentication & Role-Based Access Control (RBAC)
**User Story:** As a user, I want to register and log in securely and only access features authorized for my role (`client`, `agent`, `admin`).

**Acceptance Criteria:**
1. **WHEN** a visitor submits the registration form with valid name, email, and password, **THE SYSTEM SHALL** hash the password with `bcrypt` (cost factor ≥ 10), create a `users` document in MongoDB strictly with role `client` (ignoring any client-supplied role field), and return a signed JWT and safe user profile (excluding `passwordHash`).
2. **WHEN** a user logs in with valid credentials for an active account, **THE SYSTEM SHALL** verify the password using `bcrypt.compare` and issue a signed JWT containing user ID, role, and expiry configured via environment variable.
3. **IF** credentials are invalid or the account is inactive (`isActive: false`), **THEN THE SYSTEM SHALL** return HTTP `401` or `403` with a clear non-enumerating error message.
4. **WHEN** a request targets a protected endpoint without a valid JWT, **THE SYSTEM SHALL** return HTTP `401`.
5. **WHEN** an authenticated user requests an endpoint or dashboard route outside their allowed role(s), **THE SYSTEM SHALL** return HTTP `403` on the backend and redirect/block access on the frontend.
6. **THE SYSTEM SHALL** ensure only `admin` users can create `agent`/`admin` accounts, modify user roles, or deactivate accounts.
7. **THE SYSTEM SHALL** apply rate limiting to authentication endpoints (`/api/auth/login`, `/api/auth/register`).

### Requirement 3: Public Website & Catalog Discovery
**User Story:** As a visitor, I want to explore YES INTERNET's brand, destinations, and travel offers with rich filtering so I can find the right trip.

**Acceptance Criteria:**
1. **WHEN** a visitor opens the home page, **THE SYSTEM SHALL** display a commercial-grade YES INTERNET landing page featuring: hero section with search widget, featured destinations, curated/popular offers from MongoDB, AI Travel Assistant & Smart Recommender call-to-action, agency trust indicators, and a structured footer.
2. **WHEN** a visitor browses `/offers`, **THE SYSTEM SHALL** query MongoDB for active, published offers with support for keyword search, destination filter, category/tag filter, price range (`minPrice`, `maxPrice`), duration range (`minDays`, `maxDays`), departure date filter, sorting (price, duration, popularity/newest), and pagination.
3. **WHEN** a visitor opens `/destinations`, **THE SYSTEM SHALL** display active destinations with country, region, highlights, best travel season, and linked offer counts from MongoDB.
4. **WHEN** a visitor opens `/offers/:id`, **THE SYSTEM SHALL** display full localized details (gallery, itinerary, inclusions, exclusions, price per traveler, departure/return dates, remaining `availableSeats`), a booking action, and a contextual "Ask AI about this trip" entry point.
5. **IF** an offer has `availableSeats === 0` or is inactive, **THEN THE SYSTEM SHALL** clearly indicate unavailability and disable new booking submission.

### Requirement 4: Booking Lifecycle & Simulated Payments (Client Dashboard)
**User Story:** As a client, I want to book an available offer, record a simulated payment, track booking statuses, and cancel eligible bookings while seeing live seat availability.

**Acceptance Criteria:**
1. **WHEN** a client submits a booking for an active offer with `travelers` (≥ 1) and valid contact details, **THE SYSTEM SHALL** atomically verify and decrement `availableSeats` in MongoDB (`availableSeats >= travelers`) so concurrent requests cannot oversell seats.
2. **WHEN** a booking is created, **THE SYSTEM SHALL** compute `totalPrice` strictly on the server from the database `offer.pricePerPerson * travelers` (never trusting client-submitted prices), generate a unique `bookingRef` (e.g., `YES-2026-XXXX`), save status `pending`, and create an initial `pending` record in `payments`.
3. **WHEN** a client initiates the simulated payment action on a `pending` booking, **THE SYSTEM SHALL** update the payment record to `paid` (with `provider: "simulated"`, unique transaction reference, and timestamp) and transition the booking to `confirmed` (or allow agent confirmation when payment method is `agency_cash` / `bank_transfer`).
4. **WHEN** a client cancels a `pending` or eligible `confirmed` booking (before departure), **THE SYSTEM SHALL** transition the booking status to `cancelled`, atomically restore `travelers` back to `offer.availableSeats`, and mark any associated `paid` simulated payment as `refunded` (or `cancelled` if `pending`).
5. **WHEN** a client accesses the Client Dashboard, **THE SYSTEM SHALL** display only that client's own bookings, payments, recommendation history, saved AI conversations, and profile/language settings.
6. **THE SYSTEM SHALL** prevent one client from viewing, modifying, or cancelling another client's bookings, payments, conversations, or recommendations (HTTP `403`).

### Requirement 5: Agent Dashboard & Operations
**User Story:** As an agent, I want to manage travel destinations, offers, client bookings, and payment statuses so I can run day-to-day travel agency operations.

**Acceptance Criteria:**
1. **WHEN** an agent accesses the Agent Dashboard, **THE SYSTEM SHALL** display operational KPIs derived from MongoDB (pending bookings, confirmed bookings, upcoming departures, active offers, total remaining seats, confirmed revenue).
2. **WHEN** an agent creates, updates, or toggles active status on destinations or offers, **THE SYSTEM SHALL** validate all trilingual fields, pricing (> 0), capacity (≥ 1), and dates (`returnDate > departureDate`) before persisting to MongoDB.
3. **WHEN** an agent updates a booking status (`pending` → `confirmed`, `confirmed` → `completed`, or `pending`/`confirmed` → `cancelled`), **THE SYSTEM SHALL** enforce valid state transitions, restore seats atomically on cancellation, record `handledBy` agent ID, and support internal agent notes.
4. **WHEN** an agent views payments, **THE SYSTEM SHALL** allow filtering by status/method and confirming offline simulated payments (`agency_cash`, `bank_transfer`) or triggering simulated refunds.
5. **THE SYSTEM SHALL** restrict agents from modifying user roles, creating admins/agents, or deleting admin accounts.

### Requirement 6: Admin Dashboard & Platform Governance
**User Story:** As an admin, I want complete visibility and control over users, catalog, bookings, payments, AI usage, and business analytics.

**Acceptance Criteria:**
1. **WHEN** an admin accesses the Admin Dashboard, **THE SYSTEM SHALL** display MongoDB aggregation analytics: total users by role, booking counts by status, confirmed revenue over time, top destinations/offers by bookings, total AI conversations, and total recommendations generated.
2. **WHEN** an admin manages users, **THE SYSTEM SHALL** allow searching/filtering by role or status, creating new `agent` or `admin` users, updating roles, and activating/deactivating accounts (preventing an admin from deactivating or demoting their own last active admin account).
3. **THE SYSTEM SHALL** grant admins full CRUD permissions over destinations and offers, oversight of all bookings and payments, and read-only inspection of AI conversation logs and recommendation records (for quality monitoring and anti-hallucination audits).

### Requirement 7: Grounded Multilingual AI Chatbot
**User Story:** As a visitor or client, I want to ask travel questions in French, English, or Arabic and receive helpful answers based strictly on YES INTERNET's real offers, prices, and availability.

**Acceptance Criteria:**
1. **WHEN** a user sends a chat message in `fr`, `en`, or `ar`, **THE SYSTEM SHALL** detect/respect the active language and respond in the same language.
2. **WHEN** answering any question mentioning trips, destinations, budgets, dates, prices, or availability, **THE SYSTEM SHALL** query real MongoDB `offers` and `destinations` first and inject only those verified documents (ID, localized title, destination, price, currency, duration, departureDate, availableSeats, tags) into the LLM context.
3. **THE SYSTEM SHALL** instruct the LLM never to invent offers, prices, discounts, or seat availability, and to clearly state when no matching offer exists in the database.
4. **WHEN** returning an assistant message, **THE SYSTEM SHALL** attach structured `referencedOffers` metadata hydrated directly from MongoDB so the frontend renders verified Offer Cards (never relying on LLM prose for authoritative prices/seats).
5. **WHEN** a user sends a message, **THE SYSTEM SHALL** persist the user message, assistant reply, language, referenced offer IDs, provider metadata, and timestamp in the `conversations` collection in MongoDB (linked to `userId` for authenticated users or a server-issued `sessionId` for guests).
6. **THE SYSTEM SHALL** route all LLM calls strictly through the backend using environment variables (`LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`), never exposing API keys to the frontend.
7. **IF** the external LLM API key is missing, rate-limited, times out, or fails, **THEN THE SYSTEM SHALL** degrade gracefully by returning a helpful localized fallback message paired with the matching real MongoDB offer cards rather than crashing.
8. **THE SYSTEM SHALL** enforce per-IP / per-user rate limiting and maximum message length on the chat endpoint to protect API quotas.

### Requirement 8: Deterministic Recommendation System + LLM Explanation
**User Story:** As a visitor or client, I want personalized trip recommendations based on my budget, destination, duration, travelers count, and preferences, with a clear natural-language explanation.

**Acceptance Criteria:**
1. **WHEN** a user submits recommendation criteria (`budget`, `destinationId` or region/query, `durationDays`, `travelers`, `preferences[]`, optional `departureMonth`/`dates`, `language`), **THE SYSTEM SHALL** validate inputs on the backend and filter MongoDB `offers` strictly to active offers with `availableSeats >= travelers`.
2. **THE SYSTEM SHALL** run a **pure, deterministic scoring algorithm** producing a normalized score (`0–100`) and transparent `scoreBreakdown` (`budgetScore`, `destinationScore`, `durationScore`, `preferenceScore`, `dateScore`) for each candidate offer, sorted deterministically by total score descending then price ascending then `_id`.
3. **THE SYSTEM SHALL** persist the request criteria, top ranked offers (with offer ID, score, score breakdown, snapshot price/seats), natural-language explanation, language, and timestamp in the `recommendations` collection in MongoDB.
4. **WHEN** generating the natural-language explanation, **THE SYSTEM SHALL** pass only the deterministically selected MongoDB offers, exact prices, durations, seat counts, and score breakdowns to the LLM and instruct it to explain why these trips fit in the user's selected language without altering numbers or inventing trips.
5. **IF** the LLM is unavailable or unconfigured, **THEN THE SYSTEM SHALL** generate a clean deterministic template explanation in `fr`, `en`, or `ar` derived from the `scoreBreakdown` so recommendations always succeed.
6. **WHEN** no active offers match the hard filters (e.g., too many travelers or strict budget), **THE SYSTEM SHALL** clearly inform the user and optionally surface closest relaxed alternatives labeled as "exceeds budget / alternative".

### Requirement 9: Brand Identity, UI/UX & Responsiveness
**User Story:** As a user on mobile, tablet, or desktop, I want a cohesive, modern, commercial travel agency interface representing YES INTERNET.

**Acceptance Criteria:**
1. **THE SYSTEM SHALL** maintain a consistent YES INTERNET visual identity across public pages, dashboards, and AI interfaces (unified color palette, typography, logo mark, spacing, and button/card language).
2. **THE SYSTEM SHALL** render cleanly across mobile (`375px+`), tablet (`768px+`), and desktop (`1280px+`) viewports in both LTR and RTL modes without horizontal overflow.
3. **THE SYSTEM SHALL** provide clear loading states (skeletons/spinners), empty states, toast notifications, and actionable error messages for all asynchronous actions.

---

## 5. Non-Functional Requirements

- **Security:** Helmet headers, strict CORS allowlist, `bcrypt` password hashing, JWT signature verification, Zod request validation on all mutating endpoints, safe MongoDB query construction (no raw `$where` or unvalidated object injection), secrets stored solely in `.env` (gitignored).
- **Performance:** Paginated list endpoints (`limit` capped), Mongoose indexes on frequent query paths, minimal projection for public endpoints (excluding `passwordHash`, internal notes).
- **Reliability:** Graceful startup check for MongoDB connection, `/api/health` endpoint reporting API + DB readiness, graceful degradation for external LLM outages, concurrency-safe seat updates using atomic conditional `findOneAndUpdate`.
- **Maintainability:** Modular layered backend (`routes` → `controllers` → `services` → `models`), modular feature-based React frontend, reusable i18n keys, `.env.example` documentation, and comprehensive `README.md`.
- **Testability:** Pure deterministic recommendation scorer and booking state machine testable via unit tests; critical API flows testable via Supertest integration tests.
