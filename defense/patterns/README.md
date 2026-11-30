# SkillSwap pattern roles: defense guide

For each pattern, start with the problem and the before/after change. Then use the lecture's role names to read the class view and code. Each code section is headed by its role, includes an image of actual source with line numbers, and explains what the methods do in that role. Finish with a concrete flow and the cost of the decision.

Open the [illustrated pattern review](review.html) to read all three sections together. The [report pattern evidence](../pattern-evidence.md) collects the role-based explanations and images for use in Part 2. This is supporting material; the final 4-5 page report needs a concise selection.

| Pattern | Start here | Main roles to remember |
| --- | --- | --- |
| Decorator | [Roles, code, and class view](decorator.md) | `search()` contract = Component; `ListingSearch` = ConcreteComponent; `TimedListingSearch` = combined Decorator/ConcreteDecorator; server handler = Client. |
| Observer | [Roles, code, and class/object view](observer.md) | `DashboardSessions` = Subject; `update()` contract = Observer; two named callback objects = ConcreteObservers; app startup = Client; Controller triggers publication and View renders supplied data. |
| State | [Roles, code, and class diagram](state.md) | `SessionRequest` = Context; `SessionState` = State; five phase classes = ConcreteStates; `SkillSwapService` = Client. |

## What does “role” mean?

A role describes the job something does within one pattern. It does not have to be the class's name. `SessionRequest` is called the Context in State because it holds and uses a State object. “Context” is not a second class that we forgot to implement. Similarly, “Client” means the code using that pattern, not necessarily the person or browser using the whole app.

JavaScript can give two objects the same method without making them inherit from a common base class. Decorator and Observer use that approach here. Their diagrams mark these common methods as structural contracts and do not claim that an extra abstract class exists. State does use an actual base class and `extends`.

## How to answer while pointing to code

Use this sentence shape: “This is **[actual name]**. It plays **[role]** because it **[specific responsibility]**. Here is the method where it does that.”

For example: “This is TimedListingSearch. It plays ConcreteDecorator because it wraps a search object and adds timing. Its search method delegates to the wrapped search and returns the result.”

## Follow the lecture's code order

| Pattern | Code sections, in lecture order |
| --- | --- |
| Decorator | Component and ConcreteComponent; Decorator and ConcreteDecorator; Client. Our one wrapper combines the two decorator responsibilities. |
| Observer | Subject; Observer and ConcreteObservers; Client. The Controller's publication and the service's totals are explained separately as supporting application code. |
| State | Context; State; ConcreteStates; Client. ConcreteStates have two images so the five actual phases remain readable. |

The source images reproduce the implementation. We do not add a pretend abstract class to an image to make it resemble a lecture example. Shared method contracts are identified as contracts, and combined roles are explained beside the corresponding code.

## What remains separate

These are focused views of the three implemented patterns. The [implementation UML](../uml/implementation/README.md) now covers the full application flows, main class view, and stored records. The original Part 1 diagrams remain unchanged for comparison. [Pattern evidence](../pattern-evidence.md) records the before-and-after changes.
