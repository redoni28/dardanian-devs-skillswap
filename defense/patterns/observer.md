# Observer: the roles in our code

After we load a student's saved sessions, two independent views need that information: the session cards and the totals/pending badge. We register these views once and publish the new snapshot after a successful dashboard response.

The reference is the Week 10 lecture, slides 8–12 (roles, diagram, and implementation), and the Todo task counter.

## Before and after

Before, the dashboard drawing function directly called the session-list and summary drawing functions. After, startup registers two observer objects. A successful dashboard refresh publishes one saved snapshot, and the Subject calls both observers through `update(snapshot)`. The displays still show the same saved sessions; their update wiring has changed.

Earlier direct-call wiring excerpt:

```js
renderSessionList(data);
renderSessionSummary(data);
```

The role-based code sections below show the replacement: subscribe at startup, publish after a dashboard response, and react through the two `update(snapshot)` callbacks.

## Pattern roles

| Lecture role | In our actual code | What to say |
| --- | --- | --- |
| Subject | `DashboardSessions` in [`public/dashboard-sessions.js`](../../app/public/dashboard-sessions.js); its instance is `sessionViews` | It keeps the subscribers and notifies each one. It does not contain the session-card or counter logic. |
| Observer | The structural contract `update(snapshot)` | Every subscriber supplies this method. There is no separately declared abstract Observer class in our JavaScript. |
| ConcreteObserver | `sessionListObserver` in [`public/app.js`](../../app/public/app.js) | This is an object literal, not a named class. Its `update` callback calls `view.renderSessionList(snapshot)`. It redraws the session cards. |
| ConcreteObserver | `sessionSummaryObserver` in `public/app.js` | Its `update` callback calls `view.renderSessionSummary(snapshot)`. It displays the service's totals and pending badge. |
| Client | Startup wiring in `public/app.js` | It creates `sessionViews`, creates the two observer objects, and registers them with `subscribe()`. |

## Our class and object view

![Observer class and object view](../images/observer-class.png)

`DashboardSessions` is a real class. The Observer box is a method contract. The two ConcreteObserver boxes are explicitly marked as object literals, because our source does not declare two observer classes. The arrows show that they provide `update(snapshot)`. This is a class-and-object view of the actual implementation, not a claim that we copied the lecture's inheritance hierarchy.

[Editable PlantUML source](../uml/observer-class.puml)

## Subject code

![Actual Subject code: DashboardSessions](../images/observer-subject-code.png)

**DashboardSessions is the Subject.** Its constructor creates the `observers` Set. `subscribe(observer)` adds an observer and returns a function that removes it when called. `publish(snapshot)` walks through the subscribers and calls `observer.update(snapshot)` on each one. The Subject knows the common operation, rather than the drawing details of each view.

What to say: "The Subject keeps the subscriber list. publish is our notification method, corresponding to the lecture's notifyObservers."

## Observer and ConcreteObserver code

![Actual Observer contract and two ConcreteObserver objects](../images/observer-observers-code.png)

**Observer is the `update(snapshot)` contract.** Each object passed to `subscribe()` supplies that operation. The lecture declares an abstract `Observer` class; our JavaScript uses the shared method shape without a base class.

**sessionListObserver is a ConcreteObserver:** its `update` callback calls `view.renderSessionList(snapshot)` to draw session cards. **sessionSummaryObserver is another ConcreteObserver:** its callback calls `view.renderSessionSummary(snapshot)` to display the supplied totals and badge. These are two actual object literals. A ConcreteObserver can perform its reaction by delegating to a View method.

What to say: "Both objects receive the same update. Their update callbacks react differently: one displays the list, and one displays the summary."

## Client code

![Actual Observer Client wiring in app.js](../images/observer-client-code.png)

**The startup code in app.js is the Client.** After declaring the observer objects, it creates the `DashboardSessions` instance and subscribes both objects. It gives the same instance to the Controller. The observers stay registered for the page's lifetime.

What to say: "The Client connects the Subject and observers once. Later notifications do not repeat the subscription code."

## How the app triggers notification

![Controller publishes the saved dashboard snapshot](../images/observer-publisher-code.png)

`SkillSwapController.refreshDashboard()` fetches saved data, rejects stale responses, and calls `this.sessionViews.publish(data)`. The Controller is a caller of the Subject; it is not an additional lecture role or a ConcreteObserver. It also asks the View to draw the dashboard's other content. The Subject then notifies the two session observers.

## Supporting responsibility: who calculates the totals?

![Information Expert: the service supplies counts and the view displays them](../images/observer-summary-code.png)

`SkillSwapService.dashboard()` calculates `summary.pending`, `accepted`, `completed`, and `incomingPending` from the sessions it loads. `SkillSwapView.renderSessionSummary()` displays the returned numbers. This is Information Expert alongside Observer; it is not another Observer participant.

## Follow one change

Arta requests a session. Dren opens his dashboard. The service loads his sessions, determines allowed actions, and calculates his totals. The Controller publishes the response. The Subject calls `update()` on each observer. One asks the View to show the pending card; the other asks it to display the supplied total and badge. After acceptance succeeds, a new snapshot makes both views reflect the saved accepted state.

## What I can say in the defense

“DashboardSessions is our Subject. It keeps the observers and calls update on each one. Our ConcreteObservers are sessionListObserver and sessionSummaryObserver. Startup registers them. The Controller publishes the saved dashboard response; the observers ask the View to display it. The service calculates the counts because it already has the sessions. The publisher does not need to know how either display is drawn.”

## Why it fits, and what it costs

This matches one update being used by multiple independent views. With only two subscribers, calling both drawing functions directly would be simpler. Observer makes adding or removing another view a subscription change instead of another call inside the refresh path. Calls are synchronous and an exception in one observer currently stops the next. This is local page coordination, not push updates across browsers. Other tabs need their own refresh.

**Verification:** the browser walkthrough requests a session as Arta, switches to Dren, and checks the pending card, total, and incoming badge. After acceptance, it checks the accepted card and summary. Server integration tests separately check summary values and student isolation.

## Questions the professor may ask

**Which one is the Observer class?** We implement its role with the `update(snapshot)` contract. The two registered objects are the ConcreteObservers.

**Does the Subject save sessions?** No. The server saves the change. The browser then fetches saved data and publishes it to the views.

**Is the badge another Subject?** No. The summary observer updates the badge as one of its display responsibilities.
