---
name: shelter-context
description: >
  Authoritative product, UX, architecture, safety, and development context for
  the Wayfind public PWA client, including 1-Click SOS, temporal search,
  finder-guardian communication gateway, and Empathetic Crisis Companion.
---

# Shelter / Wayfind Client Context

The public Next.js `GET /health` route returns HTTP 200 with plain-text `ok`.
It is the single-container Render liveness path and does not probe dependencies.

## Bundled fonts — 5 December 2026

The root layout imports Fontsource Public Sans and IBM Plex Mono CSS. Their
font files ship through npm and are served locally, so Next.js builds do not
fetch Google Fonts. `globals.css` retains the existing font token names.

## Optional private image UI — 5 December 2026

`NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS` defaults false. When enabled, the
saved report card offers one face, one left-hand, and one right-hand photo slot
with explicit privacy acknowledgement. An in-page camera shows a framing guide
for the selected slot, with a file picker fallback. `listPrivateImageSlots`
restores filled states after refresh; `uploadPrivateImage` sends raw bytes and
the exact receipt reference to the report-bound gateway route and shows success
only after an encrypted storage receipt.
No matching or verified fingerprint claim is made. The deployment flag stays
off until private storage, deletion controls and end-to-end tests are ready.
The gated privacy notice and image card state that photos are encrypted and
private, the image-only flow does not compare faces or fingerprints, and active
image storage ends with case closure. Legacy upload copy
does not claim that a photo was analyzed or improved match accuracy.
The Karachi safety notice is the first item in the scrollable message list for
found and missing reports, so it cannot cover later chat messages.
The frontend Dockerfile accepts `NEXT_PUBLIC_ENABLE_PRIVATE_MEDIA_UPLOADS` as
a build argument, defaulting to `false` in public deployment.

## Report-only journeys — 2 December 2026

`NEXT_PUBLIC_ENABLE_REPORT_ONLY_INTAKES` gates the missing-child reporting and
advance-registration cards at build time. It defaults off locally and is on in
the Docker and Render builds after synthetic browser submissions passed. The shared chat
renders type-specific review buttons, receipts, Skip and Clear draft actions;
session scenario changes clear an old scenario token. The agent's matching
`ENABLE_REPORT_ONLY_INTAKES` flag is on in the deployment configs.

## Temporary Render deployment

The Docker frontend uses a same-origin `/api/*` rewrite when
`NEXT_PUBLIC_USE_SAME_ORIGIN_API=true`. The gateway's Render private hostport is
injected at build time. Only the Next.js service is public in the Blueprint;
Neon, Layerbase, and Groq secrets stay on backend services.

Wayfind is a mission-critical web application for child pre-registration, missing child SOS broadcasting, found child intake, and trauma-informed crisis assistance.

---

## Key Frontend User Journeys

1. **Single Landing Page (Replaces Chat-First Home Page):**
   - Clean, lightweight entry point with three distinct scenario cards:
     - **Card 1: I want to register my child on Wayfind** → triggers child pre-registration flow (`REGISTERED_SAFE`).
     - **Card 2: I am looking for my lost child** → if registered children exist, shows them by name with option to select or add new; if none exist or looking for someone else's child, goes straight to search/reporting.
     - **Card 3: I just found a lost child** → immediate safety guidance + report flow.
2. **Pre-Seeded Conversational Intake & Crisis Companion:**
   - Tapping any scenario card transitions into the conversational/AI flow with the user intent pre-seeded.
   - **Light, progressive UX:** No overwhelming long forms dumped at once; details collected step-by-step with explicit "Unknown" toggles serializing to `null`.
   - Distraught parent de-escalation, immediate physical search checklists, and finder safety guidance.
3. **Guardian Dashboard & Registered Child Profiles:**
   - View and manage pre-registered children, quick-launch missing reports.
4. **Masked Communication Bridge:**
   - Secure calling/messaging connecting citizen finder and verified guardian without exposing raw phone numbers.
5. **Staff Review Dashboard (`/shelter/cases` / `/admin/review`):**
   - Side-by-side evidence review for shelter staff prior to releasing contact/location information.
6. **Decoupled Biometric Vision Architecture (Future Roadmap):**
   - Biometric face embedding and matching will run as a separate microservice (`/api/biometrics/embed` & `/api/biometrics/match`).
   - Triggered only when pre-filtered demographic metadata has `significance_score >= 0.60`.
   - Evidence scoring is purely deterministic without LLM calls.

---

## Mandatory Development Guardrails

1. **Git Commit & Push Policy:**
   - After completing meaningful writing or coding work, immediately stage, commit, and `git push` to remote.
   - Write descriptive, understandable commit messages (Conventional Commits format) explaining what was done.
2. **Context Synchronization:**
   - Whenever changes are made to workflows, UI components, routes, or features, update the project context files (`skills/Context/SKILL.md`, `skills/Context/contextSkill.md`, `README.md`) immediately so context stays completely synchronized.
# Found-child confirmation

The chat supports `request_confirmation` and sends `confirm_found_report`
through the structured form response before the agent may record a report.
The review event's draft ID is sent with confirmation or cancellation. Older
review buttons are disabled and a canceled unrecorded draft leaves no receipt.
Form errors propagate to the card for retry. Older cards are disabled and only
the successfully submitted turn is marked complete.
Deferred landing actions are disabled. The privacy notice describes AI
processing and the sole-admin report lifecycle.
The receipt includes the backend timestamp and a manual-copy fallback.
The event contract includes `schema_version` for versioned receipts.
The receipt view offers a new-report action that resets the agent draft within
the current browser session and gives the next report a distinct submission key.
An HTTP 410 expired-session response clears the browser token and requires an
explicit new conversation; failed turns are never replayed automatically.
Refresh restores the current review or committed receipt from the authenticated
gateway snapshot route; report content is not stored in browser storage.
Public copy states the sole administrator checks reports irregularly with no
guaranteed response time. Report, complaint and data requests use
`contact@wayfind.com` through the visitor's email client; no contact form is
submitted to a third-party endpoint.
Inline forms distinguish an untouched blank from an explicit “Don’t know”
choice in the field-status payload.
Found-child intake offers optional age, clothing, immediate condition and
visible features one at a time; an explicit unknown choice permits partial
review without repeatedly asking for that detail.
The found-child path uses chat questions rather than mandatory inline forms.
It asks the finder for a full name and phone before review. The safety callout
puts emergency action first, and the chat renders short paragraphs with space.
The opening safety reply has brief paragraphs, and consecutive chat bubbles
have enough space to read as separate turns.
The Karachi prototype displays dial links for Sindh Police 15, emergency
Rescue 1122, and child-rights help 1121 before report completion. Clicking a
link opens the device phone handler; it cannot prove a call connected. The
draft stays available and a return prompt invites the finder to continue.
Session creation retries one transient 503; persistent failure is shown.
The prototype landing keeps the found-child flow active and enables two
report-only cards in Docker builds. Search and matching remain unavailable. Shelter dashboard
routes return 404. The back/re-entry path keeps the session token so the
authenticated snapshot can restore the draft or receipt.
The prototype chat shows no deferred search/shelter examples and renders one
explicit service-error message.
The conversational MVP supports English only; Urdu and Roman Urdu are future
language rollout work.
