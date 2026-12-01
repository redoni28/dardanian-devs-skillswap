# Sequence-to-code method index

Checked 130 software call arrows across 9 sequence diagrams against the current code and main class view.

The checker verifies names and membership, not execution order or complete correctness. Order, guards, transactions, and HTTP boundaries are reviewed against the code separately.

| Receiving type/module | Operation | Source | Example sequence |
| --- | --- | --- | --- |
| SkillSwapController | `selectStudent()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [01-select-student.puml](01-select-student.puml) |
| SkillSwapView | `beginStudentChange()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [01-select-student.puml](01-select-student.puml) |
| SkillSwapController | `refreshOffers()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [02-search-offers.puml](02-search-offers.puml) |
| SkillSwapController | `refreshDashboard()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SkillSwapController | `api()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [09-edit-profile.puml](09-edit-profile.puml) |
| ServerModule | `handleRequest()` | [server.mjs](../../../app/server.mjs) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapService | `student()` | [service.mjs](../../../app/service.mjs) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapStore | `studentById()` | [store.mjs](../../../app/store.mjs) | [09-edit-profile.puml](09-edit-profile.puml) |
| TimedListingSearch | `search()` | [timed-listing-search.mjs](../../../app/timed-listing-search.mjs) | [02-search-offers.puml](02-search-offers.puml) |
| ListingSearch | `search()` | [service.mjs](../../../app/service.mjs) | [02-search-offers.puml](02-search-offers.puml) |
| SkillSwapStore | `findActiveListings()` | [store.mjs](../../../app/store.mjs) | [02-search-offers.puml](02-search-offers.puml) |
| ServerModule | `json()` | [server.mjs](../../../app/server.mjs) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapView | `renderOffers()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [02-search-offers.puml](02-search-offers.puml) |
| SkillSwapController | `openListing()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [03-publish-edit-offer.puml](03-publish-edit-offer.puml) |
| SkillSwapView | `openListing()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [03-publish-edit-offer.puml](03-publish-edit-offer.puml) |
| SkillSwapView | `openEditor()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapController | `submitEditor()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapController | `saveEditor()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [09-edit-profile.puml](09-edit-profile.puml) |
| ServerModule | `readForm()` | [server.mjs](../../../app/server.mjs) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapService | `saveListing()` | [service.mjs](../../../app/service.mjs) | [03-publish-edit-offer.puml](03-publish-edit-offer.puml) |
| SkillSwapStore | `transaction()` | [store.mjs](../../../app/store.mjs) | [08-archive-offer.puml](08-archive-offer.puml) |
| SkillSwapService | `ownListing()` | [service.mjs](../../../app/service.mjs) | [08-archive-offer.puml](08-archive-offer.puml) |
| SkillSwapStore | `listingById()` | [store.mjs](../../../app/store.mjs) | [08-archive-offer.puml](08-archive-offer.puml) |
| SkillSwapStore | `saveListing()` | [store.mjs](../../../app/store.mjs) | [03-publish-edit-offer.puml](03-publish-edit-offer.puml) |
| SkillSwapView | `notify()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapController | `openRequest()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [04-request-session.puml](04-request-session.puml) |
| SkillSwapView | `openRequest()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [04-request-session.puml](04-request-session.puml) |
| SkillSwapService | `requestSession()` | [service.mjs](../../../app/service.mjs) | [04-request-session.puml](04-request-session.puml) |
| SkillSwapStore | `addRequest()` | [store.mjs](../../../app/store.mjs) | [04-request-session.puml](04-request-session.puml) |
| SkillSwapView | `showView()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [04-request-session.puml](04-request-session.puml) |
| SkillSwapController | `runAction()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [08-archive-offer.puml](08-archive-offer.puml) |
| SkillSwapService | `actOnRequest()` | [service.mjs](../../../app/service.mjs) | [06-decline-cancel-complete.puml](06-decline-cancel-complete.puml) |
| SkillSwapStore | `requestById()` | [store.mjs](../../../app/store.mjs) | [06-decline-cancel-complete.puml](06-decline-cancel-complete.puml) |
| SessionRequest | `constructor()` | [session-request.mjs](../../../app/session-request.mjs) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| PendingState | `constructor()` | [session-states.mjs](../../../app/session-states.mjs) | [05-accept-session.puml](05-accept-session.puml) |
| SessionRequest | `setState()` | [session-request.mjs](../../../app/session-request.mjs) | [06-decline-cancel-complete.puml](06-decline-cancel-complete.puml) |
| SessionRequest | `changeStatus()` | [session-request.mjs](../../../app/session-request.mjs) | [06-decline-cancel-complete.puml](06-decline-cancel-complete.puml) |
| PendingState | `changeStatus()` | [session-states.mjs](../../../app/session-states.mjs) | [05-accept-session.puml](05-accept-session.puml) |
| PendingState | `allowedActions()` | [session-states.mjs](../../../app/session-states.mjs) | [05-accept-session.puml](05-accept-session.puml) |
| PendingState | `transition()` | [session-states.mjs](../../../app/session-states.mjs) | [05-accept-session.puml](05-accept-session.puml) |
| SkillSwapStore | `hasAcceptedOverlap()` | [store.mjs](../../../app/store.mjs) | [05-accept-session.puml](05-accept-session.puml) |
| SkillSwapStore | `saveRequestStatus()` | [store.mjs](../../../app/store.mjs) | [06-decline-cancel-complete.puml](06-decline-cancel-complete.puml) |
| SessionState | `changeStatus()` | [session-states.mjs](../../../app/session-states.mjs) | [06-decline-cancel-complete.puml](06-decline-cancel-complete.puml) |
| SessionState | `allowedActions()` | [session-states.mjs](../../../app/session-states.mjs) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SessionState | `transition()` | [session-states.mjs](../../../app/session-states.mjs) | [06-decline-cancel-complete.puml](06-decline-cancel-complete.puml) |
| SkillSwapService | `dashboard()` | [service.mjs](../../../app/service.mjs) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SkillSwapStore | `requestsFor()` | [store.mjs](../../../app/store.mjs) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SessionRequest | `allowedActions()` | [session-request.mjs](../../../app/session-request.mjs) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SkillSwapStore | `ownedListings()` | [store.mjs](../../../app/store.mjs) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SkillSwapView | `renderDashboard()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| DashboardSessions | `publish()` | [public/dashboard-sessions.js](../../../app/public/dashboard-sessions.js) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| ObserverContract | `update()` | [public/app.js](../../../app/public/app.js) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SkillSwapView | `renderSessionList()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SkillSwapView | `renderSessionSummary()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [07-dashboard-observers.puml](07-dashboard-observers.puml) |
| SkillSwapService | `archiveListing()` | [service.mjs](../../../app/service.mjs) | [08-archive-offer.puml](08-archive-offer.puml) |
| SkillSwapStore | `archiveListing()` | [store.mjs](../../../app/store.mjs) | [08-archive-offer.puml](08-archive-offer.puml) |
| SkillSwapController | `openProfile()` | [public/SkillSwapController.js](../../../app/public/SkillSwapController.js) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapView | `openProfile()` | [public/SkillSwapView.js](../../../app/public/SkillSwapView.js) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapService | `updateProfile()` | [service.mjs](../../../app/service.mjs) | [09-edit-profile.puml](09-edit-profile.puml) |
| SkillSwapStore | `updateStudent()` | [store.mjs](../../../app/store.mjs) | [09-edit-profile.puml](09-edit-profile.puml) |
