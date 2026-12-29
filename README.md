# YES INTERNET – Smart Travel Agency

A full-stack, multilingual (French / English / Arabic with RTL layout) travel agency management platform built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js), featuring role-based dashboards (**Admin**, **Agent**, **Client**), concurrency-safe atomic seat booking, a **deterministic travel recommendation engine**, and a **database-grounded AI chatbot**.

> **Demo Disclaimer:** All seeded destinations, offers, prices, contact requests, and placeholder contact details (`@yesinternet.demo`) are clearly labeled sample demonstration records created for internship testing and evaluation.

---

## Architecture

- `client/` — React 18 + Vite + Tailwind CSS + React Router + Axios + i18next (FR/EN/AR + RTL) + Recharts + Lucide Icons
- `server/` — Node.js (ESM) + Express.js + Mongoose + JWT + bcryptjs + Zod + Helmet + Rate Limiting
- `.kiro/specs/travel-agency/` — Project specifications (`requirements.md`, `design.md`, `tasks.md`)

### Core MongoDB Collections
1. `users` (Admin, Agent, Client)
2. `destinations` (localized `{ fr, en, ar }`)
3. `offers` (localized `{ fr, en, ar }`, dates, pricing, `totalSeats`, `availableSeats`)
4. `bookings` (atomic seat reservation, `seatRestored` idempotency guard)
5. `payments` (simulated MVP payment tracking)
6. `conversations` (persisted multilingual AI chatbot threads with `referencedOfferIds`)
7. `recommendations` (persisted deterministic scores & explanations)
8. `contactrequests` (customer inquiries from `/contact`, managed in Agent/Admin dashboards)

---

## Quick Start

### Prerequisites
- Node.js 18+ (verified on v26.13.1)
- MongoDB 6+/7+ local (`mongod`) or MongoDB Atlas URI

### 1. Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI, JWT_SECRET, and optional LLM_API_KEY
```

### 2. Seed Demonstration Data
```bash
npm run seed
```

### 3. Start Backend API
```bash
npm run dev
# Health check: http://localhost:5050/api/health
```

### 4. Frontend Setup
```bash
cd ../client
npm install
cp .env.example .env
npm run dev
# App runs on http://localhost:5173
```

---

## Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@yesinternet.demo` | `Admin1234!` |
| Agent | `agent@yesinternet.demo` | `Agent1234!` |
| Client (FR) | `client@yesinternet.demo` | `Client1234!` |
| Client (AR) | `lina@yesinternet.demo` | `Client1234!` |

---

## AI Configuration (Backend Only)

Configure your external LLM provider strictly in `server/.env`:

```env
# Supported: gemini | openai (works with OpenAI-compatible APIs via LLM_BASE_URL)
LLM_PROVIDER=gemini
LLM_API_KEY=your_api_key_here
LLM_MODEL=gemini-2.0-flash
```

- API keys are **never** exposed to the frontend.
- If `LLM_API_KEY` is omitted or the external API fails, **both** the Chatbot and Recommendation Explainer degrade gracefully to deterministic **MongoDB-grounded** responses without inventing any offers, prices, dates, or availability.

---

## Running Tests

```bash
cd server
npm test
```

Tests verify:
- Deterministic recommendation scoring (weights, hard filters, tie-breaking, relaxed fallback, trilingual explanation)
- Full REST API integration against real MongoDB (health, registration, role escalation prevention, login, RBAC 401/403, destinations/offers CRUD, atomic booking creation, overbooking prevention, cancellation + seat restoration, simulated payment, chatbot MongoDB grounding & persistence, recommendation persistence)
