# Pattern implementation evidence: roles, code and diagrams

This is the detailed supporting material for the Part 2 report. Each pattern follows the lecture approach: before/after problem, participant roles, a focused class view, and actual code images explained by role. A role is a responsibility in the pattern; it is not necessarily a separate class or file.

The application was first built without these pattern additions. The State baseline is preserved as actual source; the Decorator and Observer baseline snippets describe the earlier call wiring. The three implemented GoF patterns are Decorator, Observer, and State.

Open the [illustrated review](patterns/review.html) to read the pattern guides in a browser. The final 4-5 page report should use concise excerpts from this supporting material, with the full code and diagram sources retained in the repository.

| Pattern | Lecture code roles | Implementation distinction |
| --- | --- | --- |
| Decorator | Component, ConcreteComponent, Decorator, ConcreteDecorator; Client setup/use | A structural Component contract; one class combines Decorator and ConcreteDecorator. |
| Observer | Subject, Observer, ConcreteObserver, Client | A structural Observer contract; the two ConcreteObservers are object literals. |
| State | Context, State, ConcreteState, Client | A real base class and five concrete phase classes; the service uses the Context. |

## Decorator: the roles in our code

Our problem is small: we want to measure search time without putting timing code inside the search rules. The decorator calls the real search and adds timing around it. It does not change which offers are returned.

The reference is the Week 7 lecture, slides 17–22 (roles, diagram, and implementation), and the Todo logging decorator.

### Before and after

Before, the server created `new ListingSearch(store)` and used it directly. After, it can wrap that object in `TimedListingSearch` when a timing callback is supplied. The call is still `search.search(query, category)`, and the search results and validation rules stay the same. We added an optional measurement responsibility.

Earlier setup excerpt:

```js
const search = new ListingSearch(store);
```

Current setup excerpt:

```js
const listingSearch = new ListingSearch(store);
const search = onSearchTimed ? new TimedListingSearch(listingSearch, onSearchTimed) : listingSearch;
```

### Pattern roles

| Lecture role | In our actual code | What to say |
| --- | --- | --- |
| Component | The structural contract `search(query, category)` | This is the common method callers expect. Both the plain search and the decorator provide it. There is no separate `Component` or `SearchOperation` class in our JavaScript. |
| ConcreteComponent | `ListingSearch` in [`service.mjs`](../app/service.mjs) | This is the real search. Its `search()` validates the filters and asks the store for active listings. |
| Decorator | The wrapping part of `TimedListingSearch` in [`timed-listing-search.mjs`](../app/timed-listing-search.mjs) | It holds the object it wraps in `this.wrapped` and exposes the same `search()` method. |
| ConcreteDecorator | `TimedListingSearch` | This is the specific extra behavior: measure the call and send its duration to `this.record`. We combine Decorator and ConcreteDecorator in one class because we have only one wrapper. |
| Client | The HTTP handler created by `createSkillSwapServer()` in [`server.mjs`](../app/server.mjs) | It calls `search.search(query, category)` without needing to know whether timing is enabled. Startup creates and optionally wraps the search object. |

### Our class view

![Decorator class view](images/decorator-class.png)

The dashed triangle lines mean the objects satisfy the same method contract. They do not use JavaScript `extends`. The open diamond says that the wrapper holds another search object. The contract box is marked as a contract, not an extra runtime class. This is our small JavaScript variation of the lecture's abstract Component and Decorator hierarchy.

[Editable PlantUML source](uml/decorator-class.puml)

### Component and ConcreteComponent code

![Component contract and actual ConcreteComponent code](images/decorator-component-code.png)

**Component is the shared contract:** a caller can use `search(query, category)` on either object. The first two excerpts show that exact method signature in the real source. Unlike the lecture's `Coffee` class, our implementation does not declare an abstract Component class. The contract in the diagram describes the common operation.

**ListingSearch is the ConcreteComponent:** its constructor receives the store, and its `search()` validates the text and category before calling `store.findActiveListings(...)`. This is the useful operation that the decorator wraps. It does not contain the timer.

What to say: "Component names the operation both objects provide. ListingSearch is the ConcreteComponent because it performs the original search."

### Decorator and ConcreteDecorator code

![Actual combined Decorator and ConcreteDecorator code](images/decorator-code.png)

**The Decorator responsibility** is the wrapping structure. The constructor stores the other search object in `this.wrapped`, and the class exposes the same `search()` method. `this.wrapped.search(query, category)` passes the real work to that object.

**The ConcreteDecorator responsibility** is the particular addition: timing. `performance.now()` records the start. The `finally` block calls `this.record(...)` with the elapsed duration, including when validation throws. Returning the wrapped call preserves its search results.

Both responsibilities live in `TimedListingSearch`. The lecture uses a separate base decorator because it demonstrates several add-ons. We have one timing wrapper, so a separate pass-through base would add another class without shared implementation to reuse. The recording callback is an ordinary function, not another pattern participant.

What to say: "TimedListingSearch is both our wrapper and our specific timing decorator. It delegates the original search and adds a duration measurement."

### Client code

![Actual Decorator Client setup and use](images/decorator-client-code.png)

**The Client is the server code that sets up and uses the search.** `createSkillSwapServer()` first creates `ListingSearch`. If `onSearchTimed` is supplied, it wraps that object in `TimedListingSearch`; otherwise it uses the plain object. Later, `handleRequest()` calls `search.search(...)` for the listings route. That call has the same form in either configuration.

What to say: "The Client chooses the object at setup and then uses the Component operation. The request handler does not need two separate search implementations."

### Follow one call

The browser asks for JavaScript offers. The HTTP handler calls the configured object's `search()`. If it is the decorator, that method starts timing and calls `ListingSearch.search()`. The normal search reads the database and returns the results. The wrapper records the duration and returns the same results to the handler.

### What I can say in the defense

“We used Decorator to add optional timing to search. ListingSearch is the ConcreteComponent because it does the real search. TimedListingSearch is our ConcreteDecorator: it holds a search object and has the same method. The server can use either object. In JavaScript we use a shared method contract instead of a separate abstract Component class.”

### Why it fits, and what it costs

This keeps measurement separate from validation and searching, and lets us turn measurement off at startup. A timer inside the handler would be fewer lines for this small app; the wrapper gives the timing responsibility its own place. It measures the server's search operation, not the entire page load. The recording callback must not throw or it could replace the original result or error. The integration test compares results and validation errors with timing on and off.

**Verification:** `test/booking.test.mjs` compares the same query result and validation failure with timing enabled and disabled, and checks that recorded durations are finite. This is not a measurement of the Part 1 target for a complete page with 1,000 listings.

---

## Observer: the roles in our code

After we load a student's saved sessions, two independent views need that information: the session cards and the totals/pending badge. We register these views once and publish the new snapshot after a successful dashboard response.

The reference is the Week 10 lecture, slides 8–12 (roles, diagram, and implementation), and the Todo task counter.

### Before and after

Before, the dashboard drawing function directly called the session-list and summary drawing functions. After, startup registers two observer objects. A successful dashboard refresh publishes one saved snapshot, and the Subject calls both observers through `update(snapshot)`. The displays still show the same saved sessions; their update wiring has changed.

Earlier direct-call wiring excerpt:

```js
renderSessionList(data);
renderSessionSummary(data);
```

The role-based code sections below show the replacement: subscribe at startup, publish after a dashboard response, and react through the two `update(snapshot)` callbacks.

### Pattern roles

| Lecture role | In our actual code | What to say |
| --- | --- | --- |
| Subject | `DashboardSessions` in [`public/dashboard-sessions.js`](../app/public/dashboard-sessions.js); its instance is `sessionViews` | It keeps the subscribers and notifies each one. It does not contain the session-card or counter logic. |
| Observer | The structural contract `update(snapshot)` | Every subscriber supplies this method. There is no separately declared abstract Observer class in our JavaScript. |
| ConcreteObserver | `sessionListObserver` in [`public/app.js`](../app/public/app.js) | This is an object literal, not a named class. Its `update` callback calls `view.renderSessionList(snapshot)`. It redraws the session cards. |
| ConcreteObserver | `sessionSummaryObserver` in `public/app.js` | Its `update` callback calls `view.renderSessionSummary(snapshot)`. It displays the service's totals and pending badge. |
| Client | Startup wiring in `public/app.js` | It creates `sessionViews`, creates the two observer objects, and registers them with `subscribe()`. |

### Our class and object view

![Observer class and object view](images/observer-class.png)

`DashboardSessions` is a real class. The Observer box is a method contract. The two ConcreteObserver boxes are explicitly marked as object literals, because our source does not declare two observer classes. The arrows show that they provide `update(snapshot)`. This is a class-and-object view of the actual implementation, not a claim that we copied the lecture's inheritance hierarchy.

[Editable PlantUML source](uml/observer-class.puml)

### Subject code

![Actual Subject code: DashboardSessions](images/observer-subject-code.png)

**DashboardSessions is the Subject.** Its constructor creates the `observers` Set. `subscribe(observer)` adds an observer and returns a function that removes it when called. `publish(snapshot)` walks through the subscribers and calls `observer.update(snapshot)` on each one. The Subject knows the common operation, rather than the drawing details of each view.

What to say: "The Subject keeps the subscriber list. publish is our notification method, corresponding to the lecture's notifyObservers."

### Observer and ConcreteObserver code

![Actual Observer contract and two ConcreteObserver objects](images/observer-observers-code.png)

**Observer is the `update(snapshot)` contract.** Each object passed to `subscribe()` supplies that operation. The lecture declares an abstract `Observer` class; our JavaScript uses the shared method shape without a base class.

**sessionListObserver is a ConcreteObserver:** its `update` callback calls `view.renderSessionList(snapshot)` to draw session cards. **sessionSummaryObserver is another ConcreteObserver:** its callback calls `view.renderSessionSummary(snapshot)` to display the supplied totals and badge. These are two actual object literals. A ConcreteObserver can perform its reaction by delegating to a View method.

What to say: "Both objects receive the same update. Their update callbacks react differently: one displays the list, and one displays the summary."

### Client code

![Actual Observer Client wiring in app.js](images/observer-client-code.png)

**The startup code in app.js is the Client.** After declaring the observer objects, it creates the `DashboardSessions` instance and subscribes both objects. It gives the same instance to the Controller. The observers stay registered for the page's lifetime.

What to say: "The Client connects the Subject and observers once. Later notifications do not repeat the subscription code."

### How the app triggers notification

![Controller publishes the saved dashboard snapshot](images/observer-publisher-code.png)

`SkillSwapController.refreshDashboard()` fetches saved data, rejects stale responses, and calls `this.sessionViews.publish(data)`. The Controller is a caller of the Subject; it is not an additional lecture role or a ConcreteObserver. It also asks the View to draw the dashboard's other content. The Subject then notifies the two session observers.

### Supporting responsibility: who calculates the totals?

![Information Expert: the service supplies counts and the view displays them](images/observer-summary-code.png)

`SkillSwapService.dashboard()` calculates `summary.pending`, `accepted`, `completed`, and `incomingPending` from the sessions it loads. `SkillSwapView.renderSessionSummary()` displays the returned numbers. This is Information Expert alongside Observer; it is not another Observer participant.

### Follow one change

Arta requests a session. Dren opens his dashboard. The service loads his sessions, determines allowed actions, and calculates his totals. The Controller publishes the response. The Subject calls `update()` on each observer. One asks the View to show the pending card; the other asks it to display the supplied total and badge. After acceptance succeeds, a new snapshot makes both views reflect the saved accepted state.

### What I can say in the defense

“DashboardSessions is our Subject. It keeps the observers and calls update on each one. Our ConcreteObservers are sessionListObserver and sessionSummaryObserver. Startup registers them. The Controller publishes the saved dashboard response; the observers ask the View to display it. The service calculates the counts because it already has the sessions. The publisher does not need to know how either display is drawn.”

### Why it fits, and what it costs

This matches one update being used by multiple independent views. With only two subscribers, calling both drawing functions directly would be simpler. Observer makes adding or removing another view a subscription change instead of another call inside the refresh path. Calls are synchronous and an exception in one observer currently stops the next. This is local page coordination, not push updates across browsers. Other tabs need their own refresh.

**Verification:** the browser walkthrough requests a session as Arta, switches to Dren, and checks the pending card, total, and incoming badge. After acceptance, it checks the accepted card and summary. Server integration tests separately check summary values and student isolation.

---

## State: the roles in our code

A session request has different allowed actions in different phases. Before this change, `SessionRequest` checked its status string. Now it delegates the rules to its current State object. The booking rules and user-visible outcomes are preserved.

The reference is the Week 11 lecture, slides 16–20 (roles, class diagram, Context, State, and Client code), with the tradeoffs on slides 21–22.

### Before and after

Before, the request checked its mutable status string with conditionals inside `allowedActions()` and `changeStatus()`. The [actual earlier class](before-state/SessionRequest.mjs.txt) is preserved. After, the Context holds a State object and delegates these operations. Each concrete phase supplies its own behavior. We preserve the booking rules rather than adding a different booking workflow.

Earlier phase-check excerpt from the saved baseline:

```js
if (this.status === 'PENDING') {
  if (tutor) return now < this.startAt ? ['accept', 'decline'] : ['decline'];
  return learner ? ['cancel'] : [];
}
```

Current Context delegation:

```js
allowedActions(actorId, now) {
  return this.state.allowedActions(actorId, now);
}
```

The ConcreteStates now supply the phase-specific rules shown below.

### Pattern roles

| Lecture role | In our actual code | What to say |
| --- | --- | --- |
| Context | `SessionRequest` in [`session-request.mjs`](../app/session-request.mjs) | This is the request whose behavior changes. Its `state` field holds the current State object. It delegates allowed actions and changes to that object. |
| State | `SessionState` in [`session-states.mjs`](../app/session-states.mjs) | This is the common base class. It defines `allowedActions()`, `changeStatus()`, and `transition()`, as well as the status getter. Each state holds its request in `this.request`. |
| ConcreteState | `PendingState` | It allows the tutor to accept/decline and the learner to cancel. Acceptance is only before the start. It chooses the next concrete state. |
| ConcreteState | `AcceptedState` | It allows either participant to cancel before the start, or the tutor to complete at/after the end. It chooses CancelledState or CompletedState. |
| ConcreteStates | `DeclinedState`, `CancelledState`, `CompletedState` | These terminal phases inherit an empty allowed-action list. Attempts to change them are rejected. Each supplies its own saved status label. |
| Client | `SkillSwapService.actOnRequest()` and `SkillSwapService.dashboard()` in [`service.mjs`](../app/service.mjs) | The service creates a Context from a saved row and asks it to change or list actions. The service does not select the next State class. |

### Our class diagram

![State class diagram](images/state-class.png)

The open diamond means the request holds a State. The triangle arrows mean the five concrete phases extend `SessionState`. The dashed return dependency says a State knows its Context and calls `setState()` when moving to the next phase. This follows the lecture's Doc/DocState relationship. The diagram shows selected pattern methods; it is not the whole app diagram.

[Editable PlantUML source](uml/state-class.puml)

### Context code

![Actual Context code: SessionRequest](images/state-context-code.png)

**SessionRequest is the Context** because it holds the current State and delegates to it. The image contains the real Context source, separate from the Client code below.

- `constructor(row)` restores the current phase from the saved status. A row with no status starts Pending. This is restoration, not a browser command to pick any phase.
- `setState(state)` is the Context operation that State objects call to replace the current State. It is not an HTTP endpoint.
- `allowedActions(actorId, now)` delegates to `this.state.allowedActions(actorId, now)`.
- `changeStatus(action, actorId, now)` delegates to `this.state.changeStatus(action, actorId, now)`.
- `get status()` returns the current State's label for saving and display. SQLite stores the label, not the live object. The Context does not keep a second status field that could disagree with the State object.

What to say: "The Context keeps the current State object. When the service calls changeStatus, the Context passes that call to its State."

### State code

![Actual common State code: SessionState](images/state-base-code.png)

**SessionState is the State role.** Its constructor stores the Context in `this.request`. It defines the common `allowedActions()`, `changeStatus()`, `transition()`, and status getter. It is an abstract-style base: JavaScript does not enforce an abstract keyword here.

`changeStatus()` is the shared guard. It calls `this.allowedActions(...)`, which uses the current ConcreteState's override when there is one. If the requested action is absent, it throws. Otherwise it calls `this.transition(action)`, which reaches that phase's transition implementation. The base `allowedActions()` returns an empty list, so finished states can reuse it.

What to say: "The State base provides the common operations and permission guard. The concrete phases supply their own allowed actions and transitions."

### ConcreteState code

![Actual ConcreteState code: PendingState](images/state-pending-code.png)

**PendingState is a ConcreteState.** `allowedActions()` returns accept/decline for the tutor before the start, only decline for the tutor after that boundary, and cancel for the learner. `transition()` maps the permitted action to AcceptedState, DeclinedState, or CancelledState, constructs it, and calls `this.request.setState(...)`.

![Actual ConcreteState code: AcceptedState and terminal phases](images/state-accepted-code.png)

**AcceptedState is another ConcreteState.** It permits cancellation by either participant before the start, or completion by the tutor at/after the end. Its transition creates CancelledState or CompletedState. **DeclinedState, CancelledState, and CompletedState are terminal ConcreteStates.** Each supplies its status getter and inherits the empty action list, so the shared guard rejects every further action.

The actor and time checks still exist. State moves phase-specific decisions out of the Context; it does not remove every conditional from the application.

What to say: "Each ConcreteState represents one phase. The active phases decide the next State; finished phases allow no further action."

### Client code

![Actual State Client code: SkillSwapService.actOnRequest](images/state-client-code.png)

**SkillSwapService is the Client using this pattern.** In `actOnRequest()`, it loads the row, checks participation, creates `new SessionRequest(row)`, and calls `request.changeStatus(action, actorId, this.now())`. The Context and its State decide the permitted transition. The Client does not construct the next ConcreteState.

The service also coordinates storage and checks accepted overlaps. If an acceptance conflicts, no new label is saved. The temporary Context is discarded and the database request remains pending. In `dashboard()`, the same Client uses `new SessionRequest(row).allowedActions(...)` to supply permitted actions for display.

What to say: "Client means the code using the Context. Here it is the service, which asks for an action through the same Context operation in every phase."

### Follow one acceptance

The server calls `SkillSwapService.actOnRequest()`. The service opens a database transaction, loads the request, and confirms that the selected student is a participant. For this pending-request example, it creates a `SessionRequest` that restores PendingState. It calls `request.changeStatus('accept', tutorId, now)`. The Context delegates to its State. The State confirms the tutor can accept before the start and installs AcceptedState. The service then checks for accepted overlaps. If there is a conflict, it throws and rolls back without saving the new status. Otherwise, it saves the accepted label and commits. On the next load, the request restores AcceptedState.

### What I can say in the defense

“SessionRequest is our Context, and SessionState is the common State base class. PendingState and AcceptedState contain their phase's rules and choose the next State. The three finished states allow no more changes. The service is the Client: it asks the request to do the action instead of choosing a State itself. We still save a text status in SQLite so the correct State can be restored next time.”

### Why it fits, and what it costs

The lifecycle is already part of SkillSwap, so this pattern organizes existing behavior rather than adding an unrelated feature. The earlier conditional version was small and reasonable; State is not required to make the app work. It gives each phase a place for its rules and introduces a common delegation structure. It also adds several classes and makes you follow transitions across them. Adding a phase may still require updating transitions, the saved-state mapping, database status constraint, display labels, and tests; we do not claim that one new class is always the only change.

Part 1 explicitly preferred an enum and guarded methods over separate status classes for a fixed workflow. Part 2 revisits that decision to organize the phase rules through polymorphism and apply the learned pattern. The conditional version remains a reasonable smaller alternative; the new design is an organizational tradeoff, not evidence that the old version could not work.

**Verification:** `test/state.test.mjs` compares the actual before-version and the State version for all five statuses, three participant roles, five time boundaries, and five actions (375 change attempts), as well as the allowed-action lists. It also checks a Pending → Accepted → Completed journey and restoration from a saved status. Existing HTTP booking and browser checks still pass.

---

## Responsibility cleanup after the pattern review

The [old browser module](before-cleanup/app.js.txt) and [old service](before-cleanup/service.mjs.txt) are preserved as evidence. The cleanup keeps the same features and patterns:

- `app.js` only creates and connects the objects. `SkillSwapController` handles event coordination, API requests, and refreshes. `SkillSwapView` contains the markup and form presentation. This separates coordination from rendering, following the Todo lab's Controller example.
- `SkillSwapService.dashboard()` calculates totals from the sessions it already loads. The response supplies a `summary` object. `SkillSwapView.renderSessionSummary()` displays those numbers instead of filtering sessions. This applies Information Expert without adding another service or pattern.
- State still handles the same phases; Decorator still adds optional search timing; Observer still updates the two dashboard views. No additional GoF pattern was added.
- The cleanup introduces two focused browser classes and keeps one small service and one store. It improves navigation and responsibility boundaries; it does not claim to minimize total lines of code or make every UI dependency disappear.

Integration checks verify summary totals, incoming-only badge counts, and isolation between students as requests are accepted, cancelled, and completed. Browser checks cover the new module wiring, profile and offer forms, acceptance, cancellation, and summary rendering from supplied values.

## Current submission gaps

- The three implemented GoF patterns are Decorator, Observer, and State. The HTTP action routes are not Command objects, and the server factory function alone is not GoF Factory Method.
- `SkillSwapService` provides a Service Layer; `SkillSwapStore` centralizes data access and transaction boundaries. These are useful supporting design choices, not a third GoF pattern. The store is a SQLite data-access wrapper, not a set of the separate repository interfaces planned in Part 1.
- The [implementation UML](uml/implementation/README.md) now describes the current JavaScript demo. Its nine sequences are checked against source operations and the main class view. The original Part 1 UML is retained as baseline evidence. These implementation views still need to be selected and explained in the final report.
- Keep source files and test results alongside these images. Code images are reading aids, not proof by themselves that a pattern is integrated or correct.
