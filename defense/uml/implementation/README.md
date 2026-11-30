# SkillSwap implementation UML

These diagrams describe the current Node/SQLite demo. The Part 1 diagrams in the repository's original `docs/uml` folder remain unchanged. The pattern-role views under `defense/uml` are focused explanations; this folder links the full application flows to the main class view.

Open [review.html](review.html) in a browser for a scrollable, zoomable view. Every diagram also has an editable `.puml`, a vector `.svg`, and a `.png`.

| Diagram | Flow / purpose | Images and source |
| --- | --- | --- |
| SD-01 | Select a demo student and start the two loaders | [SVG](01-select-student.svg) · [PNG](01-select-student.png) · [source](01-select-student.puml) |
| SD-02 | Search offers; optional Decorator timing | [SVG](02-search-offers.svg) · [PNG](02-search-offers.png) · [source](02-search-offers.puml) |
| SD-03 | Publish or edit an offer | [SVG](03-publish-edit-offer.svg) · [PNG](03-publish-edit-offer.png) · [source](03-publish-edit-offer.puml) |
| SD-04 | Request a future session | [SVG](04-request-session.svg) · [PNG](04-request-session.png) · [source](04-request-session.puml) |
| SD-05 | Accept; State delegation and conflict protection | [SVG](05-accept-session.svg) · [PNG](05-accept-session.png) · [source](05-accept-session.puml) |
| SD-06 | Decline, cancel, or complete through the current State | [SVG](06-decline-cancel-complete.svg) · [PNG](06-decline-cancel-complete.png) · [source](06-decline-cancel-complete.puml) |
| SD-07 | Load the dashboard and notify Observer views | [SVG](07-dashboard-observers.svg) · [PNG](07-dashboard-observers.png) · [source](07-dashboard-observers.puml) |
| SD-08 | Archive an own offer while keeping requests | [SVG](08-archive-offer.svg) · [PNG](08-archive-offer.png) · [source](08-archive-offer.puml) |
| SD-09 | Edit the selected demo student's profile | [SVG](09-edit-profile.svg) · [PNG](09-edit-profile.png) · [source](09-edit-profile.puml) |
| CD-01 | Main application classes and called operations | [SVG](10-main-class.svg) · [PNG](10-main-class.png) · [source](10-main-class.puml) |
| CD-02 | Actual stored record fields and foreign keys | [SVG](11-stored-data.svg) · [PNG](11-stored-data.png) · [source](11-stored-data.puml) |

## Why the class view matches the sequences

Run `node tools/check-uml.mjs` from the `app` folder. It checks the receiver and operation name of every software call arrow against the actual class prototypes (including inherited State methods), named module functions, and callback properties. It also checks that the operation appears in CD-01. The generated [method index](method-index.md) links those operations to source files and example sequences. This is a consistency check, not a substitute for reviewing guards or execution order.

Human actors are external and do not become classes. Native UI events enter the Controller through `bindEvents()`. Calls labeled with an HTTP route represent transport: `api()` uses fetch, and Node invokes the real `handleRequest(req, res)` callback in `server.mjs`. This is not a direct JavaScript call between the browser and server. Replies, conditions, transaction notes, and `ref` sections are not invented methods.

The `server.mjs` box is explicitly a module of functions. `handleRequest` is nested inside `createSkillSwapServer` and retains the service/store/search references through its closure. The startup module creates objects at top level rather than exposing a made-up `startApp()` method. `saveEditor(form)` is a real async callback property on the Controller, installed for the currently open form. `runAction(button, action)` similarly invokes a supplied callback; the application-level API call inside that callback is shown without adding a fake Command class.

`ObserverContract` and `SearchContract` describe shared method shapes. They are not JavaScript base classes. The two ConcreteObservers are callback objects. State does have a real base class and five subclasses. The inherited `changeStatus()` and `constructor(request)` operations remain available on concrete states, even where the concrete box lists only overrides.

## Details worth explaining in the defense

- The student picker is a demo identity, not authentication. One account can teach and learn; there are no learner/tutor subclasses.
- The request creation path inserts a row with the PENDING default. It does not call `new SessionRequest()` at creation time. The State Context is restored when a saved row is used by the dashboard or a booking action.
- In acceptance, State changes the temporary Context first. The service then checks accepted overlaps. On a conflict no status is saved, and the transaction rolls back. The saved request stays PENDING.
- `SkillSwapStore.transaction(work)` executes `BEGIN IMMEDIATE`, runs the callback, and commits or rolls back. Nested application calls shown in a transaction fragment happen inside that callback. The diagram does not claim that `commit()` or `rollback()` are methods on our store.
- SQLite serializes writers for the check-and-save operation. The current app does not use the PostgreSQL row locks proposed in Part 1.
- Pending requests do not reserve time. Both participants are checked across their teaching and learning bookings. The half-open interval check permits back-to-back accepted sessions.
- `dashboard()` calculates totals in the service, then returns them with sessions and permitted actions. Observer publishes that saved snapshot; the View only displays it. Other pages need their own refresh.
- Archive is a flag change, not deletion. Existing requests and their lifecycle remain available.
- The main class view shows JavaScript objects and operations. The separate record view shows database columns. We do not invent Student, SkillListing, or SkillCategory runtime classes that the implementation does not declare.

The sequences show the main application-level paths and important rejection conditions. Lower-level DOM calls, JSON field serialization, SQL statement objects, and every possible infrastructure failure are intentionally omitted. The two loaders run through `Promise.all`/`Promise.allSettled` and may interleave; a `ref` to SD-02 or SD-07 means follow that defined subflow, not a call to a new method.

## Render the sources

The diagrams were rendered locally using the PlantUML JAR supplied by the installed VS Code PlantUML extension. Open a `.puml` in that extension to preview/export it, or use your local PlantUML JAR:

```text
java -DPLANTUML_LIMIT_SIZE=16384 -jar <path-to-plantuml.jar> -charset UTF-8 -tsvg "defense/uml/implementation/*.puml"
```

SVG is best for reading the main class view at full detail. PNG exports are supplied for the report and GitHub previews.
