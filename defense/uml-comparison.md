# Part 1 to Part 2 UML comparison

Reviewed on 30 November 2026 against GitHub `main`, the local Part 1 sources, and the current implementation.

## Result

The current implementation UML addresses the reported Part 1 problem: software participants and the operations called in the nine new sequences are represented in the main application class view and supported by the current code. The original domain-only class diagram did not describe the controllers, services, or repositories used in its sequences.

This is a consistency finding, not a guarantee of a grade or proof that every possible execution path is modeled.

## Which versions were compared

- [GitHub Part 1 UML](https://github.com/redoni28/dardanian-devs-skillswap/tree/main/docs/uml): one domain class diagram and six sequence sources.
- [Local Part 1 class source](../docs/uml/01-domain-class.puml) and the six sequences alongside it. All seven sources match the GitHub versions in content; line endings differ for some files.
- [Current implementation UML](uml/implementation/README.md): nine sequences, the main application class view, and a separate stored-record view.
- The local `docs/uml/proposals` folder is an earlier, explicitly unadopted proposal. It is not the implemented Part 2 model.

The Part 1 baseline is retained under `docs/` and in commit `47f2892`. Part 2 integrates Granit's implementation commit `ef74e2f` from `codex/skillswap-part2-review`, with code under `app/` and new diagrams/reports under `defense/`. The final submission is published on `main` with the earlier history preserved.

## The original mismatch

The old class diagram declares `Student`, `SkillListing`, `SkillCategory`, `SessionRequest`, and the `SessionStatus` enum. Its sequences additionally introduce these seven software types without corresponding class boxes and operations:

- `SkillController` and `SessionController`.
- `ListingService` and `SessionService`.
- `SkillListingRepository`, `SessionRequestRepository`, and `StudentRepository`.

For example, the old acceptance sequence calls `SessionService.accept(...)`, request lookup methods, and an overlap query. None of those service/repository operation declarations appears in the old class diagram. Mentioning `SessionService` in a note does not define its methods or dependencies.

There is also a responsibility ambiguity: the old acceptance sequence sends `request.accept(); save(request)` as one message to the repository. The accompanying note explains two intended operations, but the diagram does not give the request its own lifeline for the transition.

A domain-only view can still explain the application's concepts. The problem was using it as the only structural view alongside sequences that described additional implementation responsibilities.

## How the new model resolves it

| Responsibility | Original model | Current implementation model |
| --- | --- | --- |
| Browser coordination | Two controllers appear only in sequences | `SkillSwapController` and its called operations are in CD-01 |
| Display | Mostly described as forms and redirects | `SkillSwapView` declares rendering and editor operations |
| Browser/server boundary | Proposed web-controller flow | An explicitly labeled HTTP boundary and `server.mjs` module functions |
| Application rules | Separate listing/session services are mentioned | Implemented `SkillSwapService` declares the actual operations |
| Data access | Three repository participants absent from CD-01 | Actual `SkillSwapStore` queries and `transaction(work)` appear in CD-01 |
| Booking lifecycle | Status enum and `accept/decline/cancel/complete` methods | `SessionRequest` delegates to `SessionState` and five concrete states |
| Search timing | No pattern interaction shown | `TimedListingSearch` wraps `ListingSearch` through `search(...)` |
| Dashboard updates | No corresponding flow | `DashboardSessions` publishes to two observer objects through `update(...)` |
| Stored information | Domain attributes include planned login fields | CD-02 shows actual SQLite columns and foreign keys separately |

The new boxes deliberately distinguish classes, modules, object literals, and structural contracts. For example, `server.mjs` is not an invented JavaScript class, and `ObserverContract` is a shared method shape rather than a runtime base class. The observer objects are declared in `public/app.js`.

## Workflow comparison

| Original sequence | New sequence | Improvement or implementation change |
| --- | --- | --- |
| `02-publish-skill` | SD-03 publish/edit offer | Shows the actual form callback, HTTP route, service validation, ownership checks, and store transaction |
| `03-request-session` | SD-04 request session | Shows the real insert path; SQLite supplies PENDING rather than constructing a domain object during creation |
| `04-accept-session` | SD-05 accept session | Separates Context/State behavior from conflict checking and saving; explains why a conflict leaves the saved request pending |
| `05-cancel-or-complete` | SD-06 decline/cancel/complete | Shows delegation through the restored State and explains actor/time guards and terminal states |
| `06-archive-skill` | SD-08 archive offer | Uses actual store operations and preserves the active-flag/no-deletion behavior |
| `07-search-skills` | SD-02 search offers | Shows the optional timing Decorator and the unchanged search contract |
| No equivalent | SD-01, SD-07, SD-09 | Adds demo student selection, dashboard/Observer updates, and profile editing |

These changes retain the original core journey: offer a skill, request a session, accept or decline, and manage the booking.

## Example: accepting a request

Read [SD-05](uml/implementation/05-accept-session.svg) alongside [CD-01](uml/implementation/10-main-class.svg):

1. `SkillSwapController.runAction(...)` invokes a callback that calls its `api(...)` method.
2. The browser sends HTTP. Node invokes the named `handleRequest(req, res)` callback in the server module; this is not a direct cross-process JavaScript call.
3. The handler delegates to `SkillSwapService.actOnRequest(...)`.
4. The service enters `SkillSwapStore.transaction(work)` and loads the request with `requestById(...)`.
5. It creates `SessionRequest` from the saved row. For the successful pending-request path, the Context restores `PendingState`.
6. `changeStatus(...)` delegates to the State's inherited guard, its `allowedActions(...)`, and its `transition(...)`. The State replaces the Context's current State.
7. The service checks `hasAcceptedOverlap(...)` and saves with `saveRequestStatus(...)` only if there is no conflict.

Those receiver operations are represented in the main class view. Inherited State methods need not be repeated in every subclass box.

The diagram also explains the actual transaction behavior: a temporary object may change to Accepted before the overlap query, but a conflict prevents the database update and rolls back. The saved status remains PENDING.

## Verification performed

Running `node tools/check-uml.mjs` from `app` passed:

> 130 software calls, 9 sequences, 60 distinct receiver operations.

The checker compares receiving operation names with actual class prototypes, inherited operations, named functions, and callback properties, and checks that the main class view represents them. See the generated [method index](uml/implementation/method-index.md).

Manual source review also covered the routes, callback setup before form display, booking delegation and save order, dashboard counts before presentation, and transaction boundaries.

The checker does not prove argument types, execution order, every dependency arrow, error-path completeness, or UML notation quality. Human actors, HTTP transport, replies, conditions, notes, and references to another sequence are not extra application methods.

## Tradeoffs and remaining presentation work

- The new class view is substantially larger. It is better for tracing implementation calls, while the original domain view was quicker to read as an introduction. Use the SVG for detail and focused pattern views in a short report; do not shrink the complete diagram until its text is unreadable.
- Java/Spring/PostgreSQL became JavaScript/Node/SQLite. Ordered PostgreSQL participant-row locks became a SQLite `BEGIN IMMEDIATE` transaction around checking and saving. These are implementation changes to explain, not interchangeable APIs.
- The demo student selector replaces authentication. Categories are fixed strings rather than a category class/table. These are scope simplifications, not evidence that every original requirement was implemented.
- Student and listing data still exist in the database. They are records, not runtime `Student` or `SkillListing` classes in this implementation. CD-02 makes that distinction explicit.
- Use the new sequences together with the new main class view. Keep the originals clearly labeled as the Part 1 baseline; mixing old sequences with the new classes would reintroduce mismatches.

Suggested defense explanation:

> In Part 1, our class diagram described the domain, but our sequences also used controllers, services, and repositories that the class diagram did not define. For Part 2, we modeled the actual implementation responsibilities and their methods. We also added the State, Observer, and Decorator interactions. We can now follow a sequence call to its receiver in the main class view and then to the code. The cost is a larger diagram, so we use smaller views when explaining individual patterns.
