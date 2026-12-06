---
name: shelter-context
description: >
  Detailed product, UX, architecture, safety, and frontend context for the Wayfind PWA.
---

# Wayfind Client Context — Detailed Reference

The public Next.js `GET /health` route returns HTTP 200 with plain-text `ok`
for the single-container Render liveness check. Backend readiness is separate.

## Bundled fonts

The root layout imports Fontsource Public Sans Variable and the 400/500 Latin
weights of IBM Plex Mono. The CSS font tokens keep the existing design names;
the build has no Google Fonts download step.

## Optional image upload, disabled

The report receipt can display `PrivateImageUpload` behind
`NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS=true`. The upload is optional,
requires explicit acknowledgement, and offers face, left-hand, and right-hand
photo slots with a camera framing guide and file picker fallback. The client
reloads stored slot names through the existing session and sends raw JPEG/PNG/WebP
bytes with the exact report reference to encrypted private storage. The current
deployment does not enable the flag; no biometric match or fingerprint
verification is claimed. The optional privacy notice uses short paragraphs for
image storage, photo evidence and active deletion. The legacy photo card avoids
unverified analysis or accuracy claims. Conversation recording remains outside
the prototype regardless of the photo feature flag.
The found/missing Karachi safety notice scrolls inside `MessageList`; the
message composer remains outside that scroll area.
The Docker image keeps private-media UI off unless the build receives
`NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS=true`.

## Report-only journey UI, gated

The two formerly disabled cards can open separate English seeded conversations
when `NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES=true` at build time. The flag
defaults off locally and is on in Docker and Render builds. The chat recognizes new report-only
confirmation, skip, cancel, new report and receipt events. A scenario switch
clears the prior session token to prevent restoring an unrelated draft. The
new paths record information only; search, identity verification and automatic
authority contact remain unavailable. Activate the frontend and agent flags
together after synthetic cross-service verification.

## Temporary Render deployment

The agent repository's Blueprint connects four Docker services. The frontend
is the public entry point and rewrites same-origin `/api/*` requests to a
private gateway. `NEXT_PUBLIC_USE_SAME_ORIGIN_API=true` selects this browser
path; `BACKEND_INTERNAL_HOSTPORT` comes from Render at build time. Local
development retains its explicit backend URL fallback.

## Core Philosophy
 
Wayfind provides a fast, accessible, trauma-informed interface for child safety, lost child recovery, and found child reporting.
 
**Key UX Pillars:**
- **Single Landing Page:** Replaces the previous chat-first home page. Users are greeted with 3 clear scenario cards to immediately direct their journey.
- **Pre-Seeded Intent:** The AI/chat assistant starts after a scenario is chosen, with full contextual pre-seeding so users don't have to explain their situation from scratch.
- **Light, Progressive UX:** Avoids overwhelming, long forms dumped at once. Details are gathered progressively through guided conversational turns and mini inline field prompts with explicit "Unknown" toggles (`null` payload).
 
---
 
## Route Map & Core Flows
 
| Route / Flow | User Role | Workflow & Guidance |
|---|---|---|
| **Landing Page** (`/`) | Public / Guardian / Finder | Single home entry displaying the 3 primary scenario cards: Register Child, Looking for Lost Child, and Found a Lost Child. |
| **1. Child Registration Flow** | Guardian | Report-only advance registration behind the build flag; no identity verification or search. |
| **2. Found a Lost Child Flow** | Finder | Active Karachi prototype with safety guidance, call options, progressive intake and report receipt. |
| **3. Looking for Lost Child Flow** | Guardian / Public | Missing-child reporting behind the build flag; no search or matching. |
| `/guardian/dashboard` | Guardian | Manage registered children profiles and quick-trigger emergency search. |
| `/shelter/cases` (`/admin/review`) | Staff | Human-in-the-loop candidate match verification queue. |

The Karachi prototype offers Sindh Police 15, emergency rescue 1122 and
child-rights help 1121 before report completion. A `tel:` link opens the device
dialer; Wayfind does not observe whether the call connected. The draft stays
available when the finder returns.
The first agent safety reply is split into short paragraphs with visible
spacing between paragraphs and chat turns.
| `/help` | Public | Emergency guidance, shelter directories, child protection hotline links. |
 
---
 
## Conversational Bot Intake & MCP Client Integration
 
1. **Scenario Selection & Pre-Seeded Intake:**
   - User chooses one of the 3 scenarios on the landing page.
   - The conversational interface initializes with pre-seeded intent and tailored opening guidance.
   - Information is collected progressively without long upfront forms.
 2. **MCP Client Crisis Companion Handoff:**
    - When a parent searches for a missing child or a citizen reports a found child, queries and context are handled by the **WayFind MCP Client**.
    - **Distraught Parent Support:** Trauma-informed de-escalation, immediate physical search checklist (immediate perimeter, notifying security, water/road hazards) while background matching executes.
    - **Finder Action Guidance:** Directs the finder on safe custody steps (shelter drop-off, local authorities, masked bridge communication) without revealing private guardian details.
 
---
 
## Form UX Principles for Unknown Values
 
- In high-stress situations, witnesses and reporters often know only a few details.
- Every field (Hair Color, Eye Color, Height, Skin Tone, Clothing) must feature a distinct **"Unknown / Don't Know"** toggle.
- When toggled, the input is disabled and the field is serialized as `null` in the JSON request body.
- Age and Height support both single numbers and range bounds.

---

## Decoupled Biometric Vision Architecture (Future Roadmap)

1. **Standalone Microservice Design:**
   - Biometric face embedding and comparison will be built as a separate microservice later.
   - Core functions: (1) `POST /api/biometrics/embed` (image $\rightarrow$ 512-D vector), (2) `POST /api/biometrics/match` (cosine similarity against candidate vectors).
2. **Deterministic Significance Gating:**
   - Biometrics are **never called unconditionally**.
   - Triggered only when pre-filtered metadata `significance_score >= 0.60`.
3. **Deterministic Evidence Scoring (Zero LLM):**
   - Composite matching score is purely mathematical without LLM dependency.
4. **Loosely Coupled Integration:**
   - The system connects via `ImageBackendClient` and falls back gracefully when the biometric service is offline.

---

## Mandatory Development Guardrails

1. **Git Push & Commit Discipline:**
   - Always commit and `git push` to remote after any meaningful coding or writing task.
   - Use clear Conventional Commits messages (`feat:`, `fix:`, `docs:`, etc.) that explain the work done.
2. **Context Synchronization:**
   - If work adds to or modifies the project scope, architecture, routes, or workflows, update `skills/Context/SKILL.md`, `skills/Context/contextSkill.md`, and `README.md` immediately.

# Found-child confirmation

The report review event renders a confirmation action. The receipt event is
separate from narration and appears only after the backend returns a record.
Review events carry an opaque draft ID; confirmation and cancellation send it
back to the agent, while stale confirmation buttons are disabled.
The latest form remains editable on failure and stale form cards are disabled.
The landing page labels search and registration unavailable and the privacy
notice describes the current report data path.
The receipt distinguishes a Wayfind reference from an official case number.
`submission_complete` carries a version for the intake contract.
Starting a new report after a receipt clears the old agent draft in the current
session before intake and uses a distinct submission key.
An HTTP 410 expired-session response clears the browser token and requires an
explicit new conversation; failed turns are never replayed automatically.
Refresh and re-entry restore the current review or receipt from the gateway
snapshot route instead of persisting report details in browser storage.
The sole MVP administrator checks reports irregularly, with no guaranteed
monitoring or response time. `contact@wayfind.com` is the public report/data
contact; the contact page uses an email link rather than a third-party form.
Inline forms send explicit field status for “Don’t know”; blank fields are not
treated as declared unknown.
The found-child flow offers useful optional observations one at a time and
lets the finder skip what they cannot know before reviewing a partial report.
Found-child questions appear as natural chat turns, with required finder full
name and phone asked before review. Contact stays in the private draft and
never appears in the receipt. The safety callout is action-first; message
paragraphs have space for scanning. A transient 503 on session creation gets
one bounded retry and an explicit failure if the service stays unavailable.
The found-child card is active; two report-only cards are enabled in Docker
builds. Search and matching remain unavailable. Direct shelter
pages return 404. Back and re-entry retain the session for snapshot restore.
The empty chat omits deferred search/shelter prompt examples and does not add
duplicate advice after a service error.
English is the only supported conversational language in the MVP. Urdu and
Roman Urdu require a later evaluated rollout.
