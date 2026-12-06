# Wayfind — Shelter & Case-Records PWA

The public `GET /health` route returns HTTP 200 with plain-text `ok` for
single-container and frontend liveness checks.

## Report-only journeys

The missing-child and advance-registration cards are controlled at build time
by `NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES` (default off for local development;
on in the Docker and Render builds). They open distinct seeded conversations.
Review, Skip, Clear draft, and receipt actions understand the report type.
Both paths passed synthetic browser submissions against the local agent,
gateway, Groq, Layerbase, and Neon. Neither journey starts a search, verifies
guardianship, or contacts authorities.

## Optional private three-photo UI (opt-in)

`NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS` defaults off. When explicitly
enabled after the gateway's private S3 and encryption configuration
is ready, each recorded report receipt offers one face, one left-hand, and one
right-hand photo slot with an acknowledgement. The in-page camera shows a
framing guide; a file picker remains available if camera access fails. The
receipt reloads filled slots from the gateway after refresh. It sends bounded raw image bytes to the
report-bound gateway route; success appears only after encrypted private
storage is confirmed. No biometric matching or fingerprint verification is
active.
The Karachi safety notice for found and missing reports is inside the chat
scroll area. It starts above the conversation and scrolls away with earlier
messages while the composer stays available below.
The gated privacy notice explains private encrypted storage, photo evidence only, and
removal from active storage on closure. The optional upload card mirrors those
limits. Legacy photo copy no longer claims analysis or improved accuracy.

## Render container

The root `Dockerfile` builds this Next.js app for the four-service Blueprint
in `WayFindMCPClient/render.yaml`. Render injects the gateway's private
`BACKEND_INTERNAL_HOSTPORT` during the Docker build. In this deployment,
`NEXT_PUBLIC_USE_SAME_ORIGIN_API=true` makes browser requests use this web
service's `/api/*` path; Next.js rewrites them to the private gateway. Local
development still uses `NEXT_PUBLIC_BACKEND_URL` when the flag is unset. Set
no Neon, Layerbase, or Groq secrets on the frontend.
The Docker build accepts `NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS` (default
`false`). It must match the gateway feature flag, which requires private object
storage and encryption secrets before public deployment.

A Progressive Web App (PWA) built for humanitarian organizations, shelters, case workers, and partner NGOs. Designed as a real, daily-use application for tracking children in care, managing cases, and cross-checking reports.

---

## Architectural Separation

The application is structured into two distinct user experiences powered by the Next.js App Router:

### 1. Normal User / Public Experience (`(public)`)
Designed for public entry and AI conversational assistance.
- `/` — Public landing & AI agent entrypoint
- `/chat` — Conversation interface
- `/help` — Guidance and assistance
- `/settings` — Public user preferences

### 2. Shelter Staff Operational Experience (`/shelter`)
Designed for high-density, multi-panel operational workflows for shelter staff and case workers.
- `/shelter` — Operational entrypoint (redirects to `/shelter/dashboard`)
- `/shelter/dashboard` — Main operational overview
- `/shelter/shelters` — Shelters directory & capacity management
- `/shelter/people` — People and children in care records
- `/shelter/cases` — Case records and management
- `/shelter/search` — Unified search & RAG query panel
- `/shelter/ai` — Staff AI assistant panel
- `/shelter/activity` — Audit trail and real-time activity log
- `/shelter/settings` — Operational and shelter settings

---

## Design System & Skills

The complete design system instructions, tokens, and UX rules reside in:
- [`skills/design/SKILL.md`](./skills/design/SKILL.md)

Tokens are defined as CSS variables in `src/app/globals.css`. Typography uses locally bundled `Public Sans` (UI/body) and `IBM Plex Mono` (data/records) from Fontsource packages. The Docker build does not fetch fonts from Google.

---

## PWA Architecture

- **Manifest**: Defined dynamically in `src/app/manifest.ts` and statically in `public/manifest.webmanifest`.
- **Service Worker**: `public/sw.js` handles cache lifecycle and offline preparation.
- **Registration**: Auto-registered via `<PwaRegister />` in the root layout.
- **Installability & Network State**: Hook available at `src/hooks/use-pwa.ts`.

---

## Directory Structure

```text
├── skills/
│   ├── design/
│   │   └── SKILL.md             # Wayfind design system source of truth
│   └── README.md
├── public/
│   ├── icons/                   # PWA icons (192, 512, apple-touch-icon, favicon)
│   ├── manifest.webmanifest     # Static manifest fallback
│   └── sw.js                    # PWA service worker
├── src/
│   ├── app/
│   │   ├── layout.tsx           # Root layout (Fonts, PWA registration, metadata)
│   │   ├── globals.css          # Wayfind design tokens
│   │   ├── manifest.ts          # Next.js App Router dynamic manifest
│   │   ├── (public)/            # Normal user / conversational experience
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── chat/page.tsx
│   │   │   ├── help/page.tsx
│   │   │   └── settings/page.tsx
│   │   └── shelter/             # Operational shelter experience
│   │       ├── layout.tsx
│   │       ├── page.tsx
│   │       ├── dashboard/page.tsx
│   │       ├── shelters/page.tsx
│   │       ├── people/page.tsx
│   │       ├── cases/page.tsx
│   │       ├── search/page.tsx
│   │       ├── ai/page.tsx
│   │       ├── activity/page.tsx
│   │       └── settings/page.tsx
│   ├── components/
│   │   ├── ui/                  # Design system primitives
│   │   ├── shared/              # Cross-cutting components (e.g. PwaRegister)
│   │   ├── public/              # Public experience components
│   │   └── shelter/             # Shelter operational components
│   ├── hooks/
│   │   └── use-pwa.ts           # PWA installation & network status hook
│   ├── lib/
│   │   ├── utils/               # Utilities (cn, etc.)
│   │   ├── config/              # App constants
│   │   └── ai/                  # Structural contracts for AI / MCP / RAG
│   ├── types/                   # TypeScript domain contracts
│   └── constants/               # Route paths and constants
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## Development & Build

```bash
# Run local development server
npm run dev

# TypeScript type check
npm run type-check

# Production build
npm run build
```
# Found-child report confirmation

The chat renders the agent's `request_confirmation` event as an explicit
“Confirm and record report” action. A submission receipt is shown only after
the agent returns `submission_complete`.
The review event carries an opaque draft ID. Confirm and Cancel send that ID;
older confirmation buttons are disabled, and a canceled unrecorded draft is
cleared from the view. A stale confirmation never records a report.
Form cards remain editable after HTTP or agent errors; only the latest form
can be submitted, and the card is marked complete after a successful response.
The landing page offers missing-child reporting and advance registration when
the report-only build flag is enabled. Chat and privacy copy state AI processing, sole-admin review
and retention without claiming automatic authority notification or encryption.
The report receipt shows the committed timestamp, Wayfind reference, copy
feedback/fallback and direct-authority guidance.
The client event type accepts `schema_version` for the report receipt.
After a successful receipt, “Start a new report” asks the agent to clear the
recorded draft in the current session, then shows the new draft prompt. The
agent generates a distinct draft and submission key for the next report.
An HTTP 410 expired-session response clears the browser token and requires an
explicit new conversation; failed turns are never replayed automatically.
On refresh or re-entry, the client retrieves the current review or receipt
from the authenticated gateway snapshot route. It stores only the session
token in browser session storage, not report details or the dialogue.
The public notice and receipt state that sole-admin review is irregular and
has no guaranteed monitoring time. The contact page links directly to
`contact@wayfind.com` for report/data requests; it no longer sends messages
through the previous third-party form endpoint.
The inline form sends an explicit field-status map for “Don’t know” selections;
untouched blank fields are omitted, so the agent can distinguish them.
Found-child intake now asks one natural chat question at a time. The finder can
say “I don’t know” for optional child observations; the conversation later asks
for the finder’s full name and phone before review. The private draft summary
shows these details, while the receipt does not. Chat paragraphs render with
spacing and the emergency callout leads with the urgent action. A transient
session creation 503 gets one bounded retry before an honest error message.
Optional questions also show a Skip button that records an explicit unknown.
An open draft has a Clear draft action. A recorded receipt can be dismissed to
start another report; the saved report remains in the database. Agent message
paragraphs have visible spacing, and finder-contact wording refers to a
possible handover to a verified parent or guardian.
The opening safety reply is broken into short paragraphs, with extra space
between chat paragraphs and consecutive message bubbles for easier scanning.
The found-child prototype is scoped to Karachi. The safety callout offers
`tel:15` for Sindh Police, `tel:1122` for emergency rescue and `tel:1121` for
child-rights help. Calling comes before finishing the report. A clicked link
opens the device phone app and leaves the draft available; the return prompt
does not claim that the call connected or that Wayfind contacted anyone.
The prototype landing page keeps found-child reporting active; Docker builds
also enable missing-child reporting and advance registration. Shelter
dashboard routes return 404 until the later admin experience is designed.
Returning to the landing page no longer clears the session token; selecting
the found-child flow restores the server-owned draft or receipt when available.
The empty chat no longer suggests deferred search or shelter prompts, and
service errors display their own concise message without duplicate advice.
The conversational MVP supports English only. Urdu and Roman Urdu are future
language work and are not advertised as active support.
