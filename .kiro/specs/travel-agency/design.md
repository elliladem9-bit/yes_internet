# System Design Specification — YES INTERNET Smart Travel Agency

## 1. Architecture Overview

The application uses a clean, decoupled **Client–Server REST architecture** organized as a two-package repository (`client/` + `server/`) managed inside one Git repository for straightforward one-month internship delivery.

```mermaid
flowchart LR
  subgraph Client["Frontend (React + Vite + Tailwind)"]
    UI["Public Website & Role Dashboards"]
    I18N["i18next (FR / EN / AR + RTL)"]
    AI_UI["AI Chatbot Drawer & Recommender"]
    API_C["Axios / Fetch API Client (JWT)"]
  end

  subgraph Server["Backend (Node.js + Express REST API)"]
    MW["Middleware: Helmet, CORS, Rate Limit, Auth/RBAC, Zod, Error Handler"]
    CTRL["Controllers (Auth, Catalog, Bookings, Payments, Admin, AI)"]
    SVC["Domain Services (Booking State, Pricing, Analytics)"]
    REC["Deterministic Recommendation Engine"]
    CHAT["Grounded AI Chat Service"]
    LLM["LLM Provider Adapter (Gemini / OpenAI-compatible)"]
  end

  subgraph Data["Persistence & External APIs"]
    MDB[("MongoDB + Mongoose\n7 Core Collections")]
    EXT["External LLM API\n(Backend Env Keys Only)"]
  end

  UI --> API_C
  AI_UI --> API_C
  I18N --> UI
  API_C -->|"HTTPS REST / JSON"| MW
  MW --> CTRL
  CTRL --> SVC
  CTRL --> REC
  CTRL --> CHAT
  SVC --> MDB
  REC --> MDB
  REC --> LLM
  CHAT --> MDB
  CHAT --> LLM
  LLM -->|"API Key in .env"| EXT
```

### Runtime Environment Findings
- Workspace starts completely clean (no legacy code or conflicting specs).
- Local environment has `Node.js v26.13.1`, `npm 11.20.0`, and `MongoDB server v7.0.29` (`mongod`).
- Note: `mongosh` CLI is not currently on PATH (MongoDB Compass or Atlas/Node seed scripts can be used to inspect data during development).

---

## 2. Key Technical Decisions & Rationale

| Decision | Choice | Rationale & Trade-offs |
|---|---|---|
| Language | Modern JavaScript (ESM) + Zod runtime validation | Matches React.js + Node.js prompt, fast iteration for a 1-month internship, zero build overhead on backend, strong runtime request validation via Zod. TypeScript can be layered later if desired. |
| Repository Layout | Root workspace with `client/` and `server/` | Keeps frontend/backend dependencies isolated, easy to deploy separately (e.g., Vercel + Render), clear ownership boundaries. |
| Multilingual Data | Embedded `{ fr, en, ar }` fields in MongoDB | Avoids multi-table joins, guarantees atomic updates of localized offers/destinations, integrates cleanly with Mongoose and search. |
| RTL Strategy | `i18next` + dynamic `<html dir>` + Tailwind logical classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`) | Prevents layout breakage when toggling Arabic vs French/English; avoids duplicating CSS stylesheets. |
| Auth Mechanism | `bcrypt` (cost 10) + JWT (`Authorization: Bearer`) | Clean stateless REST auth, effortless Swagger/Postman testing for internship evaluation. `httpOnly` cookie + refresh tokens documented as a production hardening step. |
| Seat Concurrency | Atomic `findOneAndUpdate` with `{ availableSeats: { $gte: travelers } }` | Works reliably on **standalone local MongoDB** without requiring a replica set (unlike multi-document transactions). Guarantees zero overselling. |
| AI Provider | Backend adapter supporting OpenAI-compatible API and Google Gemini via `LLM_PROVIDER` | Eliminates vendor lock-in; API keys stay exclusively in `server/.env`. Includes deterministic fallback when API key is missing or provider fails. |
| Anti-Hallucination | Retrieval-first grounding + DB-hydrated `referencedOffers` UI cards | The LLM explains and converses, but authoritative prices, durations, and seat counts are queried from MongoDB and rendered directly from structured DB fields. |
| Payments (Internship Scope) | Simulated payment engine behind clean `paymentService` boundary | Realistic lifecycle (`pending` → `paid` / `failed` / `refunded`) with unique references and agent offline confirmation, safe for demos without real card credentials. |
| Default Currency | Configurable `DEFAULT_CURRENCY` env var (e.g., `EUR` or `MAD`) | Single authoritative currency per deployment avoids stale FX math; formatted with `Intl.NumberFormat` using active locale. |

---

## 3. Repository & Folder Structure

```text
agence de voyage/
├── .kiro/
│   └── specs/
│       └── travel-agency/
│           ├── requirements.md
│           ├── design.md
│           └── tasks.md
├── client/                         # React + Vite + Tailwind CSS
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css               # Tailwind v4/v3 + brand tokens + fonts
│       ├── i18n/
│       │   ├── index.js
│       │   └── locales/
│       │       ├── fr.json
│       │       ├── en.json
│       │       └── ar.json
│       ├── api/                    # Axios instance + domain API modules
│       │   ├── client.js
│       │   ├── auth.api.js
│       │   ├── catalog.api.js
│       │   ├── bookings.api.js
│       │   ├── payments.api.js
│       │   ├── admin.api.js
│       │   └── ai.api.js
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── LanguageContext.jsx
│       ├── components/
│       │   ├── common/             # Button, Input, Modal, Badge, Spinner, EmptyState
│       │   ├── layout/             # Navbar, Footer, DashboardShell, Sidebar
│       │   ├── catalog/            # OfferCard, DestinationCard, FilterBar
│       │   └── ai/                 # ChatWidget, OfferMiniCard, RecommendationForm
│       ├── routes/
│       │   └── ProtectedRoute.jsx
│       ├── pages/
│       │   ├── public/             # Home, Destinations, Offers, OfferDetail, About
│       │   ├── auth/               # Login, Register
│       │   ├── client/             # Overview, MyBookings, MyPayments, MyRecommendations, Profile
│       │   ├── agent/              # AgentOverview, ManageDestinations, ManageOffers, ManageBookings, ManagePayments
│       │   └── admin/              # AdminOverview, ManageUsers, AuditAI
│       └── utils/                  # formatCurrency, formatDate, localize
├── server/                         # Node.js + Express + Mongoose
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js               # Entry point (DB connect + listen)
│       ├── app.js                  # Express app setup (exported for tests)
│       ├── config/
│       │   ├── env.js              # Validated env config
│       │   └── db.js               # Mongoose connection
│       ├── models/                 # 7 Mandatory Collections
│       │   ├── User.js
│       │   ├── Destination.js
│       │   ├── Offer.js
│       │   ├── Booking.js
│       │   ├── Payment.js
│       │   ├── Conversation.js
│       │   └── Recommendation.js
│       ├── middleware/
│       │   ├── auth.js             # JWT verification + role guard
│       │   ├── validate.js         # Zod validation middleware
│       │   ├── rateLimit.js        # Auth & AI rate limiters
│       │   └── errorHandler.js     # Centralized JSON error formatting
│       ├── validators/             # Zod schemas per domain
│       ├── services/
│       │   ├── auth.service.js
│       │   ├── booking.service.js  # Atomic seat decrement/restore & transitions
│       │   ├── payment.service.js
│       │   ├── analytics.service.js
│       │   ├── recommendation/
│       │   │   ├── scorer.js       # Pure deterministic scoring algorithm
│       │   │   ├── explainer.js    # LLM explanation + template fallback
│       │   │   └── index.js
│       │   ├── chatbot/
│       │   │   ├── retriever.js    # MongoDB live context retrieval
│       │   │   ├── prompts.js      # Grounded FR/EN/AR system prompts
│       │   │   └── index.js
│       │   └── llm/
│       │       ├── index.js        # Provider factory
│       │       ├── gemini.provider.js
│       │       └── openai.provider.js
│       ├── controllers/
│       ├── routes/
│       │   ├── index.js
│       │   ├── auth.routes.js
│       │   ├── destination.routes.js
│       │   ├── offer.routes.js
│       │   ├── booking.routes.js
│       │   ├── payment.routes.js
│       │   ├── admin.routes.js
│       │   ├── chatbot.routes.js
│       │   └── recommendation.routes.js
│       ├── utils/
│       │   ├── ApiError.js
│       │   ├── asyncHandler.js
│       │   └── localize.js
│       ├── seeds/
│       │   └── seed.js             # Idempotent trilingual sample dataset
│       └── tests/
│           ├── scorer.test.js
│           ├── booking.test.js
│           └── auth.test.js
├── .gitignore
└── README.md
```

---

## 4. Database Design (MongoDB + Mongoose)

All **7 mandatory collections** use Mongoose schemas with `{ timestamps: true }`, strict validation, and targeted indexes.

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : "places"
  USERS ||--o{ BOOKINGS : "handledBy (agent)"
  USERS ||--o{ PAYMENTS : "owns"
  USERS ||--o{ CONVERSATIONS : "participates"
  USERS ||--o{ RECOMMENDATIONS : "requests"
  DESTINATIONS ||--o{ OFFERS : "contains"
  OFFERS ||--o{ BOOKINGS : "booked_for"
  BOOKINGS ||--o{ PAYMENTS : "paid_by"
  OFFERS }o--o{ CONVERSATIONS : "referencedOffers"
  OFFERS }o--o{ RECOMMENDATIONS : "recommended_items"
```

### Shared Sub-Schema
```js
LocalizedText = {
  fr: { type: String, required: true, trim: true },
  en: { type: String, required: true, trim: true },
  ar: { type: String, required: true, trim: true }
}
```

### 4.1 `users`
| Field | Type | Notes |
|---|---|---|
| `firstName` / `lastName` | `String` | Required, trimmed |
| `email` | `String` | Required, **unique**, lowercase, indexed |
| `passwordHash` | `String` | Required, `select: false` by default |
| `phone` | `String` | Optional |
| `role` | `String` enum | `client` (default), `agent`, `admin` |
| `preferredLanguage` | `String` enum | `fr` (default), `en`, `ar` |
| `isActive` | `Boolean` | Default `true` |
| `createdBy` | `ObjectId → users` | Optional (set when admin creates agent/admin) |

Indexes: `{ email: 1 }` unique, `{ role: 1, isActive: 1 }`.

### 4.2 `destinations`
| Field | Type | Notes |
|---|---|---|
| `slug` | `String` | Required, **unique**, lowercase |
| `name` | `LocalizedText` | Required |
| `country` | `LocalizedText` | Required |
| `region` | `String` | e.g., `north_africa`, `europe`, `middle_east`, `asia`, `americas` |
| `description` | `LocalizedText` | Required |
| `highlights` | `[LocalizedText]` | Optional key attractions |
| `bestSeason` | `String` | e.g., `spring_autumn`, `summer`, `year_round` |
| `tags` | `[String]` | `beach`, `culture`, `adventure`, `family`, `luxury`, `honeymoon`, `city_break`, `desert` |
| `coverImage` | `String` | Validated HTTPS URL |
| `gallery` | `[String]` | Additional image URLs |
| `isFeatured` | `Boolean` | Default `false` |
| `isActive` | `Boolean` | Default `true` |

Indexes: `{ slug: 1 }` unique, `{ isActive: 1, isFeatured: 1 }`, `{ region: 1, tags: 1 }`.

### 4.3 `offers`
| Field | Type | Notes |
|---|---|---|
| `slug` | `String` | Required, **unique** |
| `title` | `LocalizedText` | Required |
| `summary` | `LocalizedText` | Required (card preview) |
| `description` | `LocalizedText` | Required (detail page) |
| `destinationId` | `ObjectId → destinations` | Required, indexed |
| `pricePerPerson` | `Number` | Required, `> 0` |
| `currency` | `String` | Default from `DEFAULT_CURRENCY` (`EUR`/`MAD`) |
| `durationDays` | `Number` | Required, integer `>= 1` |
| `departureDate` | `Date` | Required, indexed |
| `returnDate` | `Date` | Required, `> departureDate` |
| `totalSeats` | `Number` | Required, integer `>= 1` |
| `availableSeats` | `Number` | Required, `0 <= availableSeats <= totalSeats` |
| `category` | `String` enum | `package`, `weekend`, `honeymoon`, `family`, `adventure`, `luxury`, `cultural`, `beach` |
| `tags` | `[String]` | Used by deterministic recommender |
| `inclusions` | `[LocalizedText]` | What is included |
| `exclusions` | `[LocalizedText]` | What is excluded |
| `itinerary` | `[{ day: Number, title: LocalizedText, description: LocalizedText }]` | Day-by-day plan |
| `images` | `[String]` | Validated URLs |
| `isFeatured` | `Boolean` | Default `false` |
| `isActive` | `Boolean` | Default `true` |
| `createdBy` | `ObjectId → users` | Agent/Admin author |

Indexes: `{ slug: 1 }` unique, `{ destinationId: 1, isActive: 1 }`, `{ isActive: 1, pricePerPerson: 1, durationDays: 1, departureDate: 1 }`, `{ tags: 1 }`.

### 4.4 `bookings`
| Field | Type | Notes |
|---|---|---|
| `bookingRef` | `String` | Required, **unique** (e.g. `YES-2026-8F42`) |
| `userId` | `ObjectId → users` | Required, indexed |
| `offerId` | `ObjectId → offers` | Required, indexed |
| `travelers` | `Number` | Required, integer `>= 1` |
| `unitPrice` | `Number` | Server snapshot from `offer.pricePerPerson` |
| `totalPrice` | `Number` | Server computed `unitPrice * travelers` |
| `currency` | `String` | Server snapshot |
| `status` | `String` enum | `pending`, `confirmed`, `cancelled`, `completed` |
| `contactInfo` | `{ fullName, email, phone }` | Snapshot for trip coordination |
| `specialRequests` | `String` | Optional client note |
| `agentNotes` | `String` | Optional internal agent/admin note |
| `handledBy` | `ObjectId → users` | Optional last agent/admin who updated status |
| `cancelledAt` | `Date` | Optional |
| `cancelReason` | `String` | Optional |
| `seatRestored` | `Boolean` | Default `false` (guards against double-restore on retry) |

Indexes: `{ bookingRef: 1 }` unique, `{ userId: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }`, `{ offerId: 1 }`.

### 4.5 `payments`
| Field | Type | Notes |
|---|---|---|
| `bookingId` | `ObjectId → bookings` | Required, indexed |
| `userId` | `ObjectId → users` | Required, indexed |
| `amount` | `Number` | Server snapshot from `booking.totalPrice` |
| `currency` | `String` | Server snapshot |
| `method` | `String` enum | `card_simulated`, `bank_transfer`, `agency_cash` |
| `provider` | `String` | Default `"simulated"` (extensible to `"stripe"` / `"cmi"`) |
| `status` | `String` enum | `pending`, `paid`, `failed`, `refunded` |
| `transactionRef` | `String` | Unique simulated TXN reference |
| `paidAt` | `Date` | Optional |
| `confirmedBy` | `ObjectId → users` | Optional agent/admin for offline methods |

Indexes: `{ bookingId: 1 }`, `{ userId: 1, createdAt: -1 }`, `{ status: 1 }`, `{ transactionRef: 1 }` unique sparse.

### 4.6 `conversations`
| Field | Type | Notes |
|---|---|---|
| `userId` | `ObjectId → users` | Optional (`null` for anonymous visitors) |
| `sessionId` | `String` | Required indexed ID for guests/threads |
| `title` | `String` | Short auto-generated thread label |
| `language` | `String` enum | `fr`, `en`, `ar` |
| `messages` | `[MessageSchema]` | Embedded array (capped/paginated cleanly) |
| `lastMessageAt` | `Date` | Indexed for sorting threads |

Each `MessageSchema` entry:
- `role`: `user` | `assistant`
- `content`: `String`
- `language`: `fr` | `en` | `ar`
- `referencedOfferIds`: `[ObjectId → offers]`
- `meta`: `{ provider: String, model: String, grounded: Boolean, fallbackUsed: Boolean }`
- `createdAt`: `Date`

Indexes: `{ userId: 1, lastMessageAt: -1 }`, `{ sessionId: 1, lastMessageAt: -1 }`.

### 4.7 `recommendations`
| Field | Type | Notes |
|---|---|---|
| `userId` | `ObjectId → users` | Optional (`null` for anonymous visitors) |
| `sessionId` | `String` | Optional |
| `language` | `String` enum | `fr`, `en`, `ar` |
| `criteria` | `{ budget, destinationId, region, durationDays, travelers, preferences: [String], departureMonth }` | Exact user input snapshot |
| `results` | `[{ offerId, score, scoreBreakdown: { budgetScore, destinationScore, durationScore, preferenceScore, dateScore }, priceSnapshot, availableSeatsSnapshot, isRelaxedAlternative }]` | Ordered deterministically |
| `explanation` | `String` | Natural-language explanation (LLM or deterministic template) |
| `meta` | `{ algorithmVersion: "1.0.0", provider: String, model: String, fallbackUsed: Boolean }` | Traceability |

Indexes: `{ userId: 1, createdAt: -1 }`, `{ createdAt: -1 }`.

---

## 5. AI Subsystems Design

### 5.1 Grounded Multilingual AI Chatbot Flow

```mermaid
sequenceDiagram
  actor User
  participant UI as React Chat Widget
  participant API as Express /api/chatbot
  participant RET as MongoDB Retriever
  participant DB as MongoDB
  participant LLM as LLM Adapter (Env Key)

  User->>UI: Sends question (FR/EN/AR)
  UI->>API: POST /api/chatbot/messages
  API->>DB: Load/create conversation & validate input
  API->>RET: Extract filters (budget, days, destination keywords, tags)
  RET->>DB: Query active offers & destinations
  DB-->>RET: Real verified offer documents
  API->>LLM: Grounded system prompt + history + verified JSON offers
  alt LLM succeeds
    LLM-->>API: Natural reply citing only verified offers
  else Missing key / timeout / API error
    API->>API: Deterministic localized fallback summary
  end
  API->>DB: Save user + assistant messages + referencedOfferIds
  API-->>UI: Reply + hydrated verified Offer Cards (DB price/seats)
  UI-->>User: Renders answer + trustworthy interactive cards
```

**Anti-Hallucination Guardrails:**
1. System prompt explicitly forbids fabricating offers, prices, dates, or availability.
2. Only offers returned by MongoDB in the current turn are injected (with exact `id`, `title`, `destination`, `pricePerPerson`, `currency`, `durationDays`, `departureDate`, `availableSeats`).
3. Structured `referencedOffers` returned in the API payload are hydrated directly from MongoDB documents, so the UI always displays authoritative price/seat badges.
4. Conversations are stored with `meta.grounded = true` and `meta.fallbackUsed` so admins can audit reliability.

### 5.2 Deterministic Recommendation Engine

**Step 1 — Hard Eligibility Filter (MongoDB Query):**
- `isActive: true`
- `availableSeats >= travelers`
- `departureDate >= startOfToday` (upcoming trips)

**Step 2 — Weighted Deterministic Scoring (`0–100`):**

| Criterion | Weight | Scoring Rule |
|---|---|---|
| Budget fit (`budgetScore`) | `30%` | Let `totalTripCost = pricePerPerson * travelers`. If `<= budget`: `100` (with slight sweet-spot curve so matches aren't blindly cheapest). If `budget < cost <= budget * 1.15`: linear decay `70 → 20`. If `> budget * 1.15`: `0`. |
| Destination / region (`destinationScore`) | `25%` | Exact `destinationId` match = `100`; matching `region` = `70`; partial text match = `50`; no filter specified = `100` neutral baseline; mismatch = `0`. |
| Duration fit (`durationScore`) | `20%` | `diff = abs(offer.durationDays - targetDays)`. `diff === 0` → `100`; `1` → `80`; `2` → `60`; `3` → `40`; `>= 4` → `max(0, 100 - diff * 20)`. Neutral `100` if omitted. |
| Preferences / tags (`preferenceScore`) | `20%` | `100 * (matchedTags / requestedTags.length)` across `offer.tags` and `offer.category`. Neutral `100` if none selected. |
| Date proximity (`dateScore`) | `5%` | Exact `departureMonth` match = `100`; ±1 month = `60`; omitted = `100` neutral; otherwise `20`. |

**Step 3 — Deterministic Tie-Breaking:**
Sort by `totalScore DESC`, then `pricePerPerson ASC`, then `_id ASC`. Take top 5 offers. If zero pass strict budget, optionally return up to 3 closest options flagged `isRelaxedAlternative: true`.

**Step 4 — Natural-Language Explanation:**
Pass criteria + top scored offers + exact `scoreBreakdown` to the LLM adapter to explain *why* each offer fits in `fr`, `en`, or `ar`. If LLM fails or is unconfigured, produce a structured localized explanation from the score breakdown directly.

---

## 6. REST API Design Summary

Base prefix: `/api`

| Domain | Method & Path | Access | Description |
|---|---|---|---|
| Health | `GET /health` | Public | API & MongoDB connection status |
| Auth | `POST /auth/register` | Public | Register new `client` account |
| Auth | `POST /auth/login` | Public | Authenticate & issue JWT |
| Auth | `GET /auth/me` | Auth | Current user profile |
| Auth | `PATCH /auth/me` | Auth | Update profile & `preferredLanguage` |
| Destinations | `GET /destinations` | Public | List/filter active destinations |
| Destinations | `GET /destinations/:idOrSlug` | Public | Destination details + linked offers |
| Destinations | `POST /destinations` | Agent, Admin | Create destination |
| Destinations | `PATCH /destinations/:id` | Agent, Admin | Update destination |
| Destinations | `DELETE /destinations/:id` | Admin | Delete/archive destination |
| Offers | `GET /offers` | Public | Search, filter, sort, paginate offers |
| Offers | `GET /offers/:idOrSlug` | Public | Full offer details |
| Offers | `POST /offers` | Agent, Admin | Create offer |
| Offers | `PATCH /offers/:id` | Agent, Admin | Update offer & availability |
| Offers | `DELETE /offers/:id` | Admin | Archive/delete offer |
| Bookings | `POST /bookings` | Client, Agent, Admin | Create booking (atomic seat reservation) |
| Bookings | `GET /bookings/my` | Auth | Client's own bookings |
| Bookings | `GET /bookings` | Agent, Admin | All bookings with filters |
| Bookings | `GET /bookings/:id` | Owner, Agent, Admin | Single booking details |
| Bookings | `PATCH /bookings/:id/status` | Agent, Admin | Confirm / complete / cancel booking |
| Bookings | `POST /bookings/:id/cancel` | Owner, Agent, Admin | Cancel booking & restore seats |
| Payments | `GET /payments/my` | Auth | Client's own payments |
| Payments | `GET /payments` | Agent, Admin | All payments with filters |
| Payments | `POST /payments/simulate` | Owner, Agent, Admin | Execute simulated card payment |
| Payments | `PATCH /payments/:id/status` | Agent, Admin | Confirm offline / refund payment |
| Admin | `GET /admin/analytics` | Admin | Aggregated KPIs, revenue, AI stats |
| Admin | `GET /agent/overview` | Agent, Admin | Operational KPIs for agent dashboard |
| Admin | `GET /admin/users` | Admin | List/search users |
| Admin | `POST /admin/users` | Admin | Create agent/admin account |
| Admin | `PATCH /admin/users/:id` | Admin | Update role or active status |
| Admin | `GET /admin/conversations` | Admin | Audit AI chat logs |
| Chatbot | `POST /chatbot/messages` | Public / Auth | Send message & get grounded reply |
| Chatbot | `GET /chatbot/conversations` | Auth | User's saved conversation threads |
| Chatbot | `GET /chatbot/conversations/:id` | Owner, Admin | View single conversation thread |
| Chatbot | `DELETE /chatbot/conversations/:id` | Owner, Admin | Delete own conversation |
| Recommendations | `POST /recommendations` | Public / Auth | Score offers + explain + save record |
| Recommendations | `GET /recommendations/my` | Auth | User's saved recommendations |
| Recommendations | `GET /recommendations/:id` | Owner, Admin | Single recommendation detail |

---

## 7. YES INTERNET Brand & Design System

- **Brand Positioning:** Smart, trustworthy, modern commercial travel agency blending human hospitality with grounded AI guidance.
- **Color Palette:**
  - Primary Brand Navy: `#0B2545` (trust, aviation/travel authority, headings, dark footer)
  - Primary Accent Ocean Cyan: `#0284C7` / `#0EA5E9` (connectivity — "YES INTERNET" digital heritage, CTAs, active tabs)
  - Secondary Accent Warm Sunset Amber: `#F59E0B` (highlights, featured badges, ratings, warm travel feel)
  - Surface / Background: `#FFFFFF` (cards), `#F8FAFC` (app background), `#E2E8F0` (subtle borders)
  - Semantic: Success `#059669`, Warning `#D97706`, Danger `#DC2626`
- **Typography:**
  - Latin (`fr`, `en`): `Plus Jakarta Sans` (display/headings) + `Inter` (body/UI)
  - Arabic (`ar`): `Cairo` or `Tajawal` (loaded via Google Fonts, clear legibility for RTL dashboards)
- **Layout Principles:** Generous whitespace, rounded `12px–16px` cards, soft shadows, crisp badges for seat scarcity ("Only 3 seats left"), sticky transparent-to-solid navbar on hero, floating AI Chatbot launcher button (mirrored bottom-right in LTR, bottom-left in RTL via `end-6`), and collapsible dashboard sidebar.

---

## 8. Security, Validation & Testing Strategy

- **Security:** `helmet()`, strict `CORS_ORIGIN` allowlist, `express-rate-limit` (stricter on `/auth/*` and `/chatbot/*`), Zod request validation (strips unexpected fields), `bcrypt` cost 10, JWT expiry, no raw stack traces in production JSON errors, no secrets committed to Git.
- **Atomic Booking Guard:** Seat decrement uses `Offer.findOneAndUpdate({ _id, isActive: true, availableSeats: { $gte: travelers } }, { $inc: { availableSeats: -travelers } }, { new: true })`. Cancellation sets `seatRestored: true` conditionally via `Booking.findOneAndUpdate({ _id, seatRestored: false, status: { $ne: 'cancelled' } }, ...)` before incrementing seats back, preventing double-restoration races.
- **Testing:**
  - Unit tests (`node --test` or `vitest`) for: deterministic recommendation scorer (weights, tie-breaking, hard filters, relaxed alternatives), booking state transition rules, and localization helper.
  - Integration tests (Supertest + MongoDB test database) for: auth registration/login & role elevation rejection, RBAC 401/403 enforcement, atomic booking creation/cancellation seat counts, and chatbot/recommender fallback when `LLM_API_KEY` is empty.
