# Archive a skill listing: sequence and rationale

Status: proposed supplementary design, prepared 20 October 2026. No application implementation or tests are claimed.

- [Editable PlantUML](../uml/06-archive-skill.puml)
- [SVG export](../uml/06-archive-skill.svg)
- [PNG export](../uml/06-archive-skill.png)

## What this adds

SD-05 explains the archive operation required by FR-02 and BR-05. It complements the four sequence diagrams in the existing report. It uses the current class diagram's `Student` account name and existing `SkillListing.archive()` operation, not the separate proposal's account rename.

The original class diagram and four sequence sources are unchanged. The PDF report has not been regenerated; this is an additional workflow for team review.

## Walk through the sequence

1. A signed-in student submits a listing ID to `SkillController`.
2. The controller obtains `currentStudentId` from login and delegates to `ListingService`. It does not trust a submitted owner ID.
3. Within one service transaction, the repository loads the listing using a write lock. A missing listing produces an unavailable response without a mutation.
4. The service compares the authenticated student's ID with the listing owner's ID. A different student is denied.
5. If the listing is already inactive, return its archived status without another save. This is the explicit repeat-operation behavior proposed in this diagram.
6. For an active listing, the service calls the existing domain operation `listing.archive()`, which sets `active` to false.
7. The service asks the repository to save the listing. The controller reports success only after the transaction commits.
8. Existing session requests are not deleted, cancelled, or completed by this operation. They retain their current status and business rules. Search excludes the inactive listing, and new session requests are rejected.

If acquiring the lock, saving, or committing fails, the normal success path is interrupted. Roll back the transaction, release any acquired locks, and show a retry message. A commit failure must not produce a success confirmation.

## How it matches the existing class diagram

| Existing model element | Use in the sequence |
| --- | --- |
| `Student` | Identifies the authenticated actor and listing owner |
| `Student 1 -- 0..* SkillListing` | Each listing has exactly one owner; only that owner may archive it |
| `SkillListing.active: boolean` | Distinguishes active teaching offers from archived offers |
| `SkillListing.archive()` | Changes the listing's own active state |
| `SkillListing 1 -- 0..* SessionRequest` | A listing may have request history that must survive archiving |

Controllers, services, and repositories are application/persistence collaborators already named in the architecture and other sequences. They need not all appear in the domain-only class diagram.

## Pattern and principle reasoning

| Concept | Why it applies here |
| --- | --- |
| Service Layer | `ListingService` coordinates authorization, transaction scope, the domain operation, and persistence |
| Repository | Listing retrieval, locking, and storage stay behind repository operations |
| Unit of Work with locking | The load/check/change/save operation is coordinated within a transaction; the write lock serializes it against request creation |
| GRASP Controller | `SkillController` receives the request and delegates; it does not perform persistence or directly change `active` |
| Information Expert | `SkillListing` owns its active state and encapsulates the archive mutation; the service has the authenticated actor and coordinates the authorization check |
| SRP / cohesion | HTTP handling, use-case coordination, entity mutation, and database operations have separate responsibilities |

These are explanations of the existing architectural approach. A transaction coordinates changes, while the locking protocol addresses the archive/request race. A transaction alone should not be claimed to prevent every concurrency problem.

## Why archive instead of deleting?

Deleting the listing could break links from existing requests or require a policy for deleting historical records. Setting `active = false` keeps the listing and its requests available to the appropriate participants while ending new demand. Archive does not automatically cancel bookings; BR-05 explicitly preserves their lifecycle.

## Why the write lock?

The existing request-creation design reads an active listing with a shared lock. Archive takes a write lock on that same listing:

- If request creation acquires its shared lock first, the valid request may commit before archive proceeds. That request is then retained as an existing request.
- If archive obtains its write lock and commits first, a later request-creation check sees an inactive listing and rejects the new request.

This ordering is why the diagram promises to block new requests after archive commits, not to retroactively erase a request that committed earlier. Keep the transaction short because it can make competing operations wait.

## Planned validation scenarios

These are expected outcomes for future implementation checks, not executed tests.

| Scenario | Expected outcome |
| --- | --- |
| Owner archives an active listing | `active` becomes false; confirmation follows commit |
| Another student submits the archive request directly | Rejected; listing stays unchanged even if the UI button was hidden |
| Listing ID does not exist | Unavailable response; nothing is saved |
| Owner repeats archive | Existing archived status returned; no additional save |
| Archived listing has pending, accepted, or historical requests | Requests and their statuses remain unchanged |
| A student searches after archive commits | Archived listing is excluded from active results |
| A learner requests that listing after archive commits | Rejected as inactive |
| Request creation races with archive | The listing locks serialize the two operations as described above |
| Saving or committing fails | Transaction rolls back; no persisted archive change or success message |

## Points to explain during a defense

1. Why does the controller obtain identity from login rather than accept an owner ID from the form?
2. Why is authorization still required when only owners see an Archive button?
3. Why does the service call `archive()` rather than the controller setting `active = false`?
4. Why do existing session requests survive, and what happens to their statuses?
5. What race does the shared/write lock protocol address, and what does it cost?
6. Why is repeated archiving a no-op rather than a new lifecycle transition?

## References within the project

- [Current domain class diagram](../uml/01-domain-class.puml)
- [Shared design contracts](../uml/README.md)
- [Request-creation sequence](../uml/03-request-session.puml)
- [Existing report](../SWEN383_P1_DardanianDevs.pdf): FR-02 on page 2; architecture on page 3; BR-01 and BR-05 on page 5; request-lock explanation on page 7.
