# Decorator: the roles in our code

Our problem is small: we want to measure search time without putting timing code inside the search rules. The decorator calls the real search and adds timing around it. It does not change which offers are returned.

The reference is the Week 7 lecture, slides 17–22 (roles, diagram, and implementation), and the Todo logging decorator.

## Before and after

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

## Pattern roles

| Lecture role | In our actual code | What to say |
| --- | --- | --- |
| Component | The structural contract `search(query, category)` | This is the common method callers expect. Both the plain search and the decorator provide it. There is no separate `Component` or `SearchOperation` class in our JavaScript. |
| ConcreteComponent | `ListingSearch` in [`service.mjs`](../../app/service.mjs) | This is the real search. Its `search()` validates the filters and asks the store for active listings. |
| Decorator | The wrapping part of `TimedListingSearch` in [`timed-listing-search.mjs`](../../app/timed-listing-search.mjs) | It holds the object it wraps in `this.wrapped` and exposes the same `search()` method. |
| ConcreteDecorator | `TimedListingSearch` | This is the specific extra behavior: measure the call and send its duration to `this.record`. We combine Decorator and ConcreteDecorator in one class because we have only one wrapper. |
| Client | The HTTP handler created by `createSkillSwapServer()` in [`server.mjs`](../../app/server.mjs) | It calls `search.search(query, category)` without needing to know whether timing is enabled. Startup creates and optionally wraps the search object. |

## Our class view

![Decorator class view](../images/decorator-class.png)

The dashed triangle lines mean the objects satisfy the same method contract. They do not use JavaScript `extends`. The open diamond says that the wrapper holds another search object. The contract box is marked as a contract, not an extra runtime class. This is our small JavaScript variation of the lecture's abstract Component and Decorator hierarchy.

[Editable PlantUML source](../uml/decorator-class.puml)

## Component and ConcreteComponent code

![Component contract and actual ConcreteComponent code](../images/decorator-component-code.png)

**Component is the shared contract:** a caller can use `search(query, category)` on either object. The first two excerpts show that exact method signature in the real source. Unlike the lecture's `Coffee` class, our implementation does not declare an abstract Component class. The contract in the diagram describes the common operation.

**ListingSearch is the ConcreteComponent:** its constructor receives the store, and its `search()` validates the text and category before calling `store.findActiveListings(...)`. This is the useful operation that the decorator wraps. It does not contain the timer.

What to say: "Component names the operation both objects provide. ListingSearch is the ConcreteComponent because it performs the original search."

## Decorator and ConcreteDecorator code

![Actual combined Decorator and ConcreteDecorator code](../images/decorator-code.png)

**The Decorator responsibility** is the wrapping structure. The constructor stores the other search object in `this.wrapped`, and the class exposes the same `search()` method. `this.wrapped.search(query, category)` passes the real work to that object.

**The ConcreteDecorator responsibility** is the particular addition: timing. `performance.now()` records the start. The `finally` block calls `this.record(...)` with the elapsed duration, including when validation throws. Returning the wrapped call preserves its search results.

Both responsibilities live in `TimedListingSearch`. The lecture uses a separate base decorator because it demonstrates several add-ons. We have one timing wrapper, so a separate pass-through base would add another class without shared implementation to reuse. The recording callback is an ordinary function, not another pattern participant.

What to say: "TimedListingSearch is both our wrapper and our specific timing decorator. It delegates the original search and adds a duration measurement."

## Client code

![Actual Decorator Client setup and use](../images/decorator-client-code.png)

**The Client is the server code that sets up and uses the search.** `createSkillSwapServer()` first creates `ListingSearch`. If `onSearchTimed` is supplied, it wraps that object in `TimedListingSearch`; otherwise it uses the plain object. Later, `handleRequest()` calls `search.search(...)` for the listings route. That call has the same form in either configuration.

What to say: "The Client chooses the object at setup and then uses the Component operation. The request handler does not need two separate search implementations."

## Follow one call

The browser asks for JavaScript offers. The HTTP handler calls the configured object's `search()`. If it is the decorator, that method starts timing and calls `ListingSearch.search()`. The normal search reads the database and returns the results. The wrapper records the duration and returns the same results to the handler.

## What I can say in the defense

“We used Decorator to add optional timing to search. ListingSearch is the ConcreteComponent because it does the real search. TimedListingSearch is our ConcreteDecorator: it holds a search object and has the same method. The server can use either object. In JavaScript we use a shared method contract instead of a separate abstract Component class.”

## Why it fits, and what it costs

This keeps measurement separate from validation and searching, and lets us turn measurement off at startup. A timer inside the handler would be fewer lines for this small app; the wrapper gives the timing responsibility its own place. It measures the server's search operation, not the entire page load. The recording callback must not throw or it could replace the original result or error. The integration test compares results and validation errors with timing on and off.

**Verification:** `test/booking.test.mjs` compares the same query result and validation failure with timing enabled and disabled, and checks that recorded durations are finite. This is not a measurement of the Part 1 target for a complete page with 1,000 listings.

## Questions the professor may ask

**Why is this not Adapter?** The wrapper offers the same `search()` method and adds work. It is not translating an incompatible interface.

**Why is this not Proxy?** Timing does not decide whether the search may run. It always delegates, then records how long it took.

**Where is the abstract Component class?** We did not create one. The two objects satisfy the same `search(query, category)` contract through JavaScript's structural behavior.
