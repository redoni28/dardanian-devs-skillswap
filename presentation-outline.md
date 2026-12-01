# SkillSwap - Part 2 final presentation

**Duration:** 10 minutes. **Presentation:** 7 or 9 December 2026, according to the assigned slot.

Use [presentation.html](defense/presentation.html) for offline slides. Arrow keys move between slides; F enters fullscreen. Speaker notes and the editable deck are linked in [the submission checklist](defense/SUBMISSION.md).

Speaking assignments below are a suggested rehearsal split, not authorship claims. Redon: slides 1-3. Rinor: 4-5. Granit: 6-7 and 9. Leanda: 8 and 10-11.

## 1. SkillSwap (0:00-0:30)

Introduce the team and the campus peer-learning problem. We will show the actual app, three applied GoF patterns, the refined UML and the evidence behind our evaluation. Source: README.md and defense/report.html.

## 2. Scope and the working demo (0:30-1:15)

Use Arta requesting Dren’s JavaScript offer as the example. Profile editing, publishing, editing and archiving offers are implemented. Login is a deliberate demo limitation and the original account requirement is not fulfilled. Exclude payments, ratings, chat and group bookings. Source: app/README.md and defense/report.html page 1.

## 3. Architecture and responsibilities (1:15-2:15)

Part 1 proposed Spring, Thymeleaf, JPA and PostgreSQL. The implemented demo uses browser JavaScript, a Node 24+ HTTP server and built-in SQLite. There are no app npm dependencies. Explain the HTTP boundary and why the service is Information Expert for totals. This is a local classroom implementation, with fewer setup steps. Source: app/README.md; app/server.mjs, service.mjs and store.mjs.

## 4. UML refinements from Part 1 (2:15-3:15)

Open defense/uml/implementation/review.html if a full view is requested. The domain-only Part 1 diagram lacked declarations for controllers, services and repositories used by its sequences. Current diagrams label modules, object literals and structural contracts honestly. The source checker verifies 130 call arrows and 60 receiving operations across nine sequences, not execution correctness. Source: defense/uml-comparison.md and defense/uml/implementation/README.md.

## 5. State: booking phases own their rules (3:15-4:20)

Point to app/session-request.mjs and session-states.mjs. Pending allows only the tutor to accept before start. Accepted allows participant cancellation before start or tutor completion at/after end. Each active State creates the next State. SQLite stores a label; loading restores the phase object. Show Context, State, ConcreteState and service Client roles. Cost: more classes and changes to mappings and constraints when adding a phase. A conditional version was smaller. State differs from Strategy because phases have legal transitions. Source: defense/patterns/state.md; 375 baseline comparisons in app/test/state.test.mjs.

## 6. Observer: one saved snapshot, two displays (4:20-5:20)

Startup in app/public/app.js creates the Subject and registers sessionListObserver and sessionSummaryObserver. Controller fetches saved data, rejects stale responses and publishes it. The service calculates totals; View only displays them. Object literals implement a structural contract; there is no abstract Observer runtime class. Adding a display is a subscription change. Cost: synchronous indirect calls, one failing observer stops the rest, and no cross-browser push. Source: defense/patterns/observer.md; app/public/dashboard-sessions.js.

## 7. Decorator: optional search timing (5:20-6:20)

Open app/timed-listing-search.mjs. The server optionally wraps ListingSearch at setup. The HTTP handler uses the same search method. One class combines Decorator and ConcreteDecorator because only one wrapper is needed. Tests compare normal results and validation errors with timing enabled and disabled. Timing does not make search faster and does not establish a full-page performance target. The callback must not throw. Compare Adapter, which translates an interface, and Proxy, which typically controls access. Source: defense/patterns/decorator.md and app/test/booking.test.mjs.

## 8. Live demo: request and accept (6:20-7:50)

Start node server.mjs in app before speaking. Use a future date and a 45-minute interval, Campus library, and a short message. Show the server timing line after search for Decorator, the State-controlled accept action, and both displays changing through Observer. Use a separate temporary database for rehearsal; do not delete an existing demo database. If the live app fails, use defense/presentation-images/demo-dashboard.png and show test output. Stop at 90 seconds. Source: app/README.md and reproduced browser walkthrough.

## 9. Acceptance and double-booking protection (7:50-8:35)

State first changes a temporary Context in memory. The service then checks overlaps and saves only if conflict-free. A conflict discards the object and leaves the stored request PENDING. Pending requests reserve no time. SQLite serializes writers. This replaces, rather than implements, the planned PostgreSQL participant locks. Current tests cover competing HTTP requests to one local server; multi-process/load behavior is not established. Source: app/service.mjs actOnRequest; app/store.mjs transaction and hasAcceptedOverlap; SD-05.

## 10. Evaluation and remaining limits (8:35-9:30)

The integration suite checks participant/time rules, conflicting and back-to-back accepts, timing transparency, archiving, profile/listing edits and persistence across restart. Browser checks include requests, acceptance, cancellation, summaries, wrong-server guidance and blocked session storage. The UML checker tests names/membership, not execution order or full UML correctness. No 1,000-listing benchmark, formal accessibility audit or fault-injected save-failure test is claimed. Source: defense/test-results.txt, uml-check-results.txt and browser-check-results.txt; tests rerun 1 December 2026 on Node v24.14.0.

## 11. Final deliverables and discussion (9:30-10:00)

Repository: https://github.com/redoni28/dardanian-devs-skillswap/ . The five-page PDF is the main report. The 34-page illustrated PDF is optional supporting evidence. State, Observer and Decorator are the three applied GoF patterns. Service Layer and persistence coordination are supporting architecture decisions. OpenAI Codex assisted implementation, diagrams, tests, reports and presentation preparation. Close at 10:00 and invite questions. Source: defense/SUBMISSION.md and report AI disclosure.

## Before the session

- Use Node.js 24+. From `app`, run `node server.mjs` and open the printed address. Keep the terminal visible for search timing.
- Open the slides, the app, the UML viewer and the relevant pattern source files before presenting.
- Pick a future session time and rehearse the 90-second request/accept flow. Do not alter the system clock to demonstrate completion; the controlled-clock tests cover it.
- Rehearse with a ten-minute timer. Keep the saved demo screenshot available as a fallback.
- Every member should be able to explain Context/State, Subject/Observer and Component/Decorator roles, the transaction boundary, and the disclosed limits.

## Likely defense questions

| Question | Answer |
| --- | --- |
| Why State instead of a status conditional? | It groups phase-dependent behavior and legal transitions; the tradeoff is more classes. The small conditional baseline remains reasonable. |
| Are the Observer and Component base classes missing? | Their shared methods are structural contracts in JavaScript. The diagrams label them as contracts. |
| Does Observer save sessions or push between browsers? | The server saves first. This page publishes the returned snapshot. Other browsers need their own refresh. |
| Does Decorator improve performance? | It measures server search time and keeps measurement separate. It does not accelerate search. |
| Is a transaction alone sufficient to prevent overlapping accepts? | Here BEGIN IMMEDIATE serializes writers before checking and saving. The earlier PostgreSQL design required ordered participant locks as well. |
| Can a student be booked as a tutor and learner at once? | The overlap query checks both participants across both roles. |
| Are all Part 1 requirements complete? | No. Authentication and the fixed campus timezone are explicitly outside this demo implementation. |
| What did Granit contribute? | Commit ef74e2f contains the Part 2 implementation and defense package; his earlier commits add two sequences. Preserve the actual history. |
