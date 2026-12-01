# State: the roles in our code

A session request has different allowed actions in different phases. Before this change, `SessionRequest` checked its status string. Now it delegates the rules to its current State object. The booking rules and user-visible outcomes are preserved.

The reference is the Week 11 lecture, slides 16–20 (roles, class diagram, Context, State, and Client code), with the tradeoffs on slides 21–22.

## Before and after

Before, the request checked its mutable status string with conditionals inside `allowedActions()` and `changeStatus()`. The [actual earlier class](../before-state/SessionRequest.mjs.txt) is preserved. After, the Context holds a State object and delegates these operations. Each concrete phase supplies its own behavior. We preserve the booking rules rather than adding a different booking workflow.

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

## Pattern roles

| Lecture role | In our actual code | What to say |
| --- | --- | --- |
| Context | `SessionRequest` in [`session-request.mjs`](../../app/session-request.mjs) | This is the request whose behavior changes. Its `state` field holds the current State object. It delegates allowed actions and changes to that object. |
| State | `SessionState` in [`session-states.mjs`](../../app/session-states.mjs) | This is the common base class. It defines `allowedActions()`, `changeStatus()`, and `transition()`, as well as the status getter. Each state holds its request in `this.request`. |
| ConcreteState | `PendingState` | It allows the tutor to accept/decline and the learner to cancel. Acceptance is only before the start. It chooses the next concrete state. |
| ConcreteState | `AcceptedState` | It allows either participant to cancel before the start, or the tutor to complete at/after the end. It chooses CancelledState or CompletedState. |
| ConcreteStates | `DeclinedState`, `CancelledState`, `CompletedState` | These terminal phases inherit an empty allowed-action list. Attempts to change them are rejected. Each supplies its own saved status label. |
| Client | `SkillSwapService.actOnRequest()` and `SkillSwapService.dashboard()` in [`service.mjs`](../../app/service.mjs) | The service creates a Context from a saved row and asks it to change or list actions. The service does not select the next State class. |

## Our class diagram

![State class diagram](../images/state-class.png)

The open diamond means the request holds a State. The triangle arrows mean the five concrete phases extend `SessionState`. The dashed return dependency says a State knows its Context and calls `setState()` when moving to the next phase. This follows the lecture's Doc/DocState relationship. The diagram shows selected pattern methods; it is not the whole app diagram.

[Editable PlantUML source](../uml/state-class.puml)

## Context code

![Actual Context code: SessionRequest](../images/state-context-code.png)

**SessionRequest is the Context** because it holds the current State and delegates to it. The image contains the real Context source, separate from the Client code below.

- `constructor(row)` restores the current phase from the saved status. A row with no status starts Pending. This is restoration, not a browser command to pick any phase.
- `setState(state)` is the Context operation that State objects call to replace the current State. It is not an HTTP endpoint.
- `allowedActions(actorId, now)` delegates to `this.state.allowedActions(actorId, now)`.
- `changeStatus(action, actorId, now)` delegates to `this.state.changeStatus(action, actorId, now)`.
- `get status()` returns the current State's label for saving and display. SQLite stores the label, not the live object. The Context does not keep a second status field that could disagree with the State object.

What to say: "The Context keeps the current State object. When the service calls changeStatus, the Context passes that call to its State."

## State code

![Actual common State code: SessionState](../images/state-base-code.png)

**SessionState is the State role.** Its constructor stores the Context in `this.request`. It defines the common `allowedActions()`, `changeStatus()`, `transition()`, and status getter. It is an abstract-style base: JavaScript does not enforce an abstract keyword here.

`changeStatus()` is the shared guard. It calls `this.allowedActions(...)`, which uses the current ConcreteState's override when there is one. If the requested action is absent, it throws. Otherwise it calls `this.transition(action)`, which reaches that phase's transition implementation. The base `allowedActions()` returns an empty list, so finished states can reuse it.

What to say: "The State base provides the common operations and permission guard. The concrete phases supply their own allowed actions and transitions."

## ConcreteState code

![Actual ConcreteState code: PendingState](../images/state-pending-code.png)

**PendingState is a ConcreteState.** `allowedActions()` returns accept/decline for the tutor before the start, only decline for the tutor after that boundary, and cancel for the learner. `transition()` maps the permitted action to AcceptedState, DeclinedState, or CancelledState, constructs it, and calls `this.request.setState(...)`.

![Actual ConcreteState code: AcceptedState and terminal phases](../images/state-accepted-code.png)

**AcceptedState is another ConcreteState.** It permits cancellation by either participant before the start, or completion by the tutor at/after the end. Its transition creates CancelledState or CompletedState. **DeclinedState, CancelledState, and CompletedState are terminal ConcreteStates.** Each supplies its status getter and inherits the empty action list, so the shared guard rejects every further action.

The actor and time checks still exist. State moves phase-specific decisions out of the Context; it does not remove every conditional from the application.

What to say: "Each ConcreteState represents one phase. The active phases decide the next State; finished phases allow no further action."

## Client code

![Actual State Client code: SkillSwapService.actOnRequest](../images/state-client-code.png)

**SkillSwapService is the Client using this pattern.** In `actOnRequest()`, it loads the row, checks participation, creates `new SessionRequest(row)`, and calls `request.changeStatus(action, actorId, this.now())`. The Context and its State decide the permitted transition. The Client does not construct the next ConcreteState.

The service also coordinates storage and checks accepted overlaps. If an acceptance conflicts, no new label is saved. The temporary Context is discarded and the database request remains pending. In `dashboard()`, the same Client uses `new SessionRequest(row).allowedActions(...)` to supply permitted actions for display.

What to say: "Client means the code using the Context. Here it is the service, which asks for an action through the same Context operation in every phase."

## Follow one acceptance

The server calls `SkillSwapService.actOnRequest()`. The service opens a database transaction, loads the request, and confirms that the selected student is a participant. For this pending-request example, it creates a `SessionRequest` that restores PendingState. It calls `request.changeStatus('accept', tutorId, now)`. The Context delegates to its State. The State confirms the tutor can accept before the start and installs AcceptedState. The service then checks for accepted overlaps. If there is a conflict, it throws and rolls back without saving the new status. Otherwise, it saves the accepted label and commits. On the next load, the request restores AcceptedState.

## What I can say in the defense

“SessionRequest is our Context, and SessionState is the common State base class. PendingState and AcceptedState contain their phase's rules and choose the next State. The three finished states allow no more changes. The service is the Client: it asks the request to do the action instead of choosing a State itself. We still save a text status in SQLite so the correct State can be restored next time.”

## Why it fits, and what it costs

The lifecycle is already part of SkillSwap, so this pattern organizes existing behavior rather than adding an unrelated feature. The earlier conditional version was small and reasonable; State is not required to make the app work. It gives each phase a place for its rules and introduces a common delegation structure. It also adds several classes and makes you follow transitions across them. Adding a phase may still require updating transitions, the saved-state mapping, database status constraint, display labels, and tests; we do not claim that one new class is always the only change.

Part 1 explicitly preferred an enum and guarded methods over separate status classes for a fixed workflow. Part 2 revisits that decision to organize the phase rules through polymorphism and apply the learned pattern. The conditional version remains a reasonable smaller alternative; the new design is an organizational tradeoff, not evidence that the old version could not work.

**Verification:** `test/state.test.mjs` compares the actual before-version and the State version for all five statuses, three participant roles, five time boundaries, and five actions (375 change attempts), as well as the allowed-action lists. It also checks a Pending → Accepted → Completed journey and restoration from a saved status. Existing HTTP booking and browser checks still pass.

## Questions the professor may ask

**Why is this not Strategy?** We do not let the user choose a booking policy. The request's phase determines behavior, and the State objects move it through legal transitions.

**Why keep a status string?** The database needs a value it can save. The object we use to make decisions is the State; its label is the persistence representation.

**Does State prevent simultaneous double booking?** No. The service's transaction, overlap check, and save handle that. State handles the request's local lifecycle behavior.

**Why do terminal states have so little code?** They share the rule that no action is allowed. Inheritance reuses that behavior while each class keeps its distinct status label.
