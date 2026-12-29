# Implementation Plan — YES INTERNET Smart Travel Agency

> **Timeline:** 4 Weeks (20 working days) — realistic internship pacing with clear daily milestones and testable deliverables at the end of every phase.
> **Execution Rule:** Work strictly phase by phase. Verify each phase runs cleanly before starting the next.

---

## Phase 1: Foundation, Git Setup & Core Backend Skeleton (Week 1, Days 1–3)
**Goal:** Establish repository hygiene, environment config, Express server, MongoDB connection, and shared tooling.

- [ ] **1.1** Initialize Git repository (`git init`), create root `.gitignore` (node_modules, `.env`, dist, logs), and write initial `README.md`.
- [ ] **1.2** Scaffold `server/` (`package.json` with ESM, `express`, `mongoose`, `dotenv`, `cors`, `helmet`, `express-rate-limit`, `zod`, `bcryptjs`, `jsonwebtoken`, `morgan`).
- [ ] **1.3** Create `server/.env.example` documenting `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `DEFAULT_CURRENCY`, `LLM_PROVIDER`, `LLM_API_KEY`, `LLM_MODEL`.
- [ ] **1.4** Implement `config/env.js`, `config/db.js`, `utils/ApiError.js`, `utils/asyncHandler.js`, `middleware/errorHandler.js`, `middleware/validate.js`, `middleware/rateLimit.js`.
- [ ] **1.5** Create `app.js` and `server.js` with `GET /api/health` returning API status + MongoDB connection state.
- [ ] **1.6** Verify MongoDB v7 connectivity locally (or configure MongoDB Atlas URI) and confirm clean server startup.

*Refs: Req 10, Design §1–3*

---

## Phase 2: Database Models, Authentication, RBAC & Seed Data (Week 1, Days 4–5)
**Goal:** Implement all 7 Mongoose collections, secure authentication, RBAC middleware, and rich trilingual seed data.

- [ ] **2.1** Create shared `LocalizedText` sub-schema and `utils/localize.js` helper (`fr`/`en`/`ar` with fallback).
- [ ] **2.2** Create Mongoose models for all 7 mandatory collections:
  - `User`
  - `Destination`
  - `Offer`
  - `Booking`
  - `Payment`
  - `Conversation`
  - `Recommendation`
- [ ] **2.3** Implement `auth.service.js`, `auth.controller.js`, `middleware/auth.js` (`authenticate`, `optionalAuth`, `authorize(...roles)`), and `/api/auth` routes (`register`, `login`, `me`, `PATCH /me`).
- [ ] **2.4** Ensure registration strictly assigns `role: "client"` and excludes `passwordHash` from all responses.
- [ ] **2.5** Write idempotent `server/src/seeds/seed.js` populating:
  - 1 Admin, 2 Agents, 2 Clients (demo credentials documented in `README.md`)
  - 8–10 rich trilingual Destinations (e.g., Marrakech, Istanbul, Paris, Dubai, Bali, Cairo, Lisbon, Maldives)
  - 15–18 realistic trilingual Offers across categories, budgets, durations, and tags
  - Sample Bookings, Payments, 1 Conversation, and 1 Recommendation
- [ ] **2.6** Verify auth flows and RBAC guards (401 unauthenticated, 403 unauthorized role).

*Refs: Req 1, Req 2, Design §4*

---

## Phase 3: Catalog API, Frontend Setup, i18n/RTL & Public Website (Week 2, Days 1–3)
**Goal:** Launch the commercial-looking YES INTERNET public storefront in FR/EN/AR with real MongoDB catalog data.

- [ ] **3.1** Build backend `destinations` and `offers` controllers, Zod validators, and routes (search, filter, sort, pagination, CRUD for Agent/Admin).
- [ ] **3.2** Scaffold `client/` with React + Vite + Tailwind CSS + `react-router-dom` + `axios` + `lucide-react` + `i18next` / `react-i18next`.
- [ ] **3.3** Configure YES INTERNET design tokens, Google Fonts (`Plus Jakarta Sans`, `Inter`, `Cairo`), and `LanguageContext` toggling `<html lang>` and `dir="ltr" | "rtl"`.
- [ ] **3.4** Create complete `fr.json`, `en.json`, and `ar.json` translation dictionaries for navigation, home, catalog, auth, and common UI states.
- [ ] **3.5** Build `api/client.js` (JWT interceptor + 401 handling), `AuthContext`, `ProtectedRoute`, `Navbar`, `Footer`, and reusable UI primitives (`Button`, `Input`, `Badge`, `Modal`, `Spinner`, `EmptyState`).
- [ ] **3.6** Build public pages connected to real APIs:
  - `HomePage` (hero with search, featured destinations, popular offers, AI concierge CTA, trust bar)
  - `DestinationsPage` + destination filtering
  - `OffersPage` (filters, search, sorting, pagination)
  - `OfferDetailPage` (gallery, itinerary, inclusions/exclusions, live seat count, booking CTA)
  - `LoginPage` & `RegisterPage`
- [ ] **3.7** Verify responsive layout and RTL mirroring across all public pages.

*Refs: Req 1, Req 3, Req 9, Design §7*

---

## Phase 4: Booking Lifecycle, Simulated Payments & Client Dashboard (Week 2, Days 4–5)
**Goal:** Deliver end-to-end atomic booking creation, simulated payments, cancellations, and the client portal.

- [ ] **4.1** Implement `booking.service.js` with atomic conditional seat decrement on creation, server-side `totalPrice` calculation, unique `bookingRef`, valid state transition matrix, and idempotent seat restoration on cancellation.
- [ ] **4.2** Implement `payment.service.js` (`pending` creation, simulated card payment execution, offline confirmation, simulated refund).
- [ ] **4.3** Wire `/api/bookings` and `/api/payments` routes with strict ownership & role authorization.
- [ ] **4.4** Build shared `DashboardShell` layout (RTL-safe collapsible sidebar, role indicator, topbar).
- [ ] **4.5** Build Client Dashboard pages:
  - `ClientOverview` (upcoming trip, quick stats, AI shortcuts)
  - `MyBookings` (status badges, detail modal, cancel action with confirmation)
  - `MyPayments` (receipt summary, simulated pay button for pending bookings)
  - `ClientProfile` (edit details & persist `preferredLanguage` in MongoDB)
- [ ] **4.6** Verify seat counts decrement/restore accurately and cross-client access returns `403`.

*Refs: Req 4, Design §4.4–4.5 & §8*

---

## Phase 5: Agent & Admin Dashboards + MongoDB Analytics (Week 3, Days 1–2)
**Goal:** Provide full operational tooling for agents and platform governance/analytics for admins.

- [ ] **5.1** Implement `analytics.service.js` using MongoDB aggregation pipelines for `/api/agent/overview` and `/api/admin/analytics`.
- [ ] **5.2** Implement `/api/admin/users` (list, filter, create agent/admin, update role/status with self-demotion/self-deactivation safeguard) and `/api/admin/conversations`.
- [ ] **5.3** Build Agent Dashboard pages:
  - `AgentOverview` (KPI cards + upcoming departures)
  - `ManageDestinations` (create/edit/toggle trilingual destination modal)
  - `ManageOffers` (create/edit/toggle trilingual offer with pricing, seats, itinerary builder, tags)
  - `ManageBookings` (filter, confirm/complete/cancel, internal notes)
  - `ManagePayments` (confirm bank transfer/cash, simulate refund)
- [ ] **5.4** Build Admin Dashboard pages:
  - `AdminOverview` (charts using lightweight library e.g. `recharts`: revenue trend, booking status breakdown, users by role, top destinations, AI metrics)
  - `ManageUsers` (role management, create agent/admin, activate/deactivate)
  - `AuditAI` (inspect saved AI conversation grounding status & recommendation logs)

*Refs: Req 5, Req 6, Design §6*

---

## Phase 6: Deterministic Recommendation Engine + LLM Explanations (Week 3, Days 3–5)
**Goal:** Implement reproducible MongoDB-backed trip scoring with natural-language explanations and persistence.

- [ ] **6.1** Implement `services/llm/` provider adapter (`gemini.provider.js`, `openai.provider.js`, factory in `index.js`) with timeout handling and strict env-only keys.
- [ ] **6.2** Implement pure `services/recommendation/scorer.js` (hard eligibility filters, 5 weighted criteria summing to 100%, deterministic tie-breaking, optional relaxed alternatives).
- [ ] **6.3** Implement `services/recommendation/explainer.js` (calls LLM strictly with scored DB facts in `fr`/`en`/`ar`; deterministic localized template fallback when LLM is unavailable).
- [ ] **6.4** Implement `/api/recommendations` endpoints (`POST /`, `GET /my`, `GET /:id`) persisting every run to the `recommendations` collection.
- [ ] **6.5** Build frontend Smart Recommender page (`/recommendations`) with interactive criteria form (budget slider, destination/region, duration, travelers, preference chips, departure month), score breakdown visualization, natural-language explanation card, and one-click link to offer booking.
- [ ] **6.6** Add `MyRecommendations` history page in Client Dashboard.

*Refs: Req 8, Design §5.2*

---

## Phase 7: Grounded Multilingual AI Chatbot (Week 4, Days 1–2)
**Goal:** Deliver a safe, grounded AI travel concierge in FR/EN/AR backed by MongoDB and saving full conversations.

- [ ] **7.1** Implement `services/chatbot/retriever.js` to extract travel intent/keywords (budget, destination, days, tags, category) and query live MongoDB `offers` and `destinations`.
- [ ] **7.2** Implement `services/chatbot/prompts.js` with strict zero-hallucination system prompts in `fr`, `en`, and `ar`.
- [ ] **7.3** Implement `services/chatbot/index.js` orchestrating retrieval → prompt construction → LLM call → safe fallback → MongoDB persistence (`conversations`) → DB-hydrated `referencedOffers`.
- [ ] **7.4** Wire `/api/chatbot` routes with rate limiting, max message length validation, guest `sessionId` support, and authenticated thread history CRUD.
- [ ] **7.5** Build floating `ChatWidget` drawer (RTL-aware positioning, quick prompt chips in active language, typing indicator, inline verified `OfferMiniCard` results with real price/seats, conversation history switcher for logged-in users).
- [ ] **7.6** Verify chatbot behavior both WITH a live LLM API key and WITHOUT a key (graceful DB-backed fallback), in French, English, and Arabic.

*Refs: Req 7, Design §5.1*

---

## Phase 8: Testing, Hardening, QA & Internship Presentation Prep (Week 4, Days 3–5)
**Goal:** Ensure production-grade reliability, passing tests, polished UX, and complete documentation.

- [ ] **8.1** Write automated unit & integration tests:
  - Deterministic recommendation scorer (weights, sorting, tie-break, zero-match, relaxed alternatives)
  - Auth & RBAC (registration cannot escalate role, 401/403 guards)
  - Booking seat safety (atomic decrement, oversell prevention, double-restore guard on cancel)
  - AI fallback behavior when `LLM_API_KEY` is missing
- [ ] **8.2** Complete security & hygiene audit (helmet, CORS, no committed secrets, rate limits, clean error responses, no leftover `console.log` noise).
- [ ] **8.3** Perform full cross-device responsive & RTL QA pass (`fr`, `en`, `ar` × mobile/tablet/desktop) across public site, client/agent/admin dashboards, chatbot, and recommender.
- [ ] **8.4** Finalize `README.md` with setup instructions, `.env` guide, demo account credentials, architecture overview, API summary, and screenshots/demo script for internship defense.
- [ ] **8.5** Final clean `git` status verification and tagged milestone commit (`v1.0.0-internship`).

*Refs: Req 9, Req 10, Design §8*

---

## Post-Internship Stretch Backlog (Out of Scope for Month 1)
- [ ] Real Stripe / CMI payment gateway integration via `payment.service.js` adapter.
- [ ] Transactional emails (booking confirmation, receipt, cancellation) via Nodemailer / Resend.
- [ ] Cloud image upload (Cloudinary / S3) for agent offer management.
- [ ] Refresh token rotation + `httpOnly` cookie auth migration.
- [ ] Live FX multi-currency conversion (EUR / MAD / USD).
- [ ] Automated CI workflow (GitHub Actions running tests + Vite build).
