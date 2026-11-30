# Search and filter skills: sequence and rationale

Status: proposed supplementary design, prepared 20 October 2026. No application implementation or executed tests are claimed.

- [Editable PlantUML](../uml/07-search-skills.puml)
- [SVG export](../uml/07-search-skills.svg)
- [PNG export](../uml/07-search-skills.png)

## What this adds

SD-06 covers FR-03: signed-in students search active listings by title/description and optionally filter by category. It explains how learners find offers before SD-02, which begins with a selected listing.

It uses the current `Student`, `SkillListing`, and `SkillCategory` concepts and the existing `SkillController`, `ListingService`, and `SkillListingRepository` application collaborators. The domain class diagram and four original sequence diagrams are unchanged. The PDF still contains the four original sequences; this is an additional workflow for team review.

## Walk through the sequence

1. A signed-in student enters search text and optionally selects a category. The controller binds those inputs; malformed input that cannot be bound produces feedback without calling the service.
2. `SkillController` delegates the bound criteria to `ListingService.search(...)`.
3. The service normalizes the text and validates the criteria's format. Invalid criteria produce a search-page error without a repository search.
4. For valid criteria, `SkillListingRepository.searchActive(...)` returns only active listings satisfying the combined filters.
5. The service prepares listing summaries without private account data. A summary may contain the listing's title, category, description, and tutor display name; links identify the relevant listing and tutor details.
6. The controller displays results, or a no-results message, preserving the entered search criteria in either case.

A persistence failure is different from a successful search with no matches. It interrupts the normal flow and shows a retry message, not a misleading empty-results message.

## Filter semantics

The combination is:

```text
active = true
AND (no text filter OR title matches OR description matches)
AND (no category filter OR category matches)
```

The parentheses matter: a title match must not bypass the active-only or category conditions.

Proposed details for team agreement:

- Trim surrounding whitespace; a blank query adds no text restriction.
- With no category selected, add no category restriction. With neither filter supplied, browse active listings.
- Use case-insensitive substring matching for title/description. This is a proposed detail of FR-03, not a claim that a matching implementation already exists.
- A supplied category ID must have a valid identifier format; a well-formed filter with no matches returns an empty list. Category choices in the normal UI come from the team's seeded categories.

No ranking, AI matching, payment filters, or new search pattern is introduced.

## Relationship to the class diagram

| Existing model element | Use here |
| --- | --- |
| `Student` | The signed-in actor searching and the listing owner/tutor |
| `SkillListing.title` / `description` | Text-search fields |
| `SkillListing.active` | Excludes archived offers |
| `SkillCategory` and its listing association | Defines the category filter |
| Listing owner association | Supplies the tutor reference for a result link |

`SkillController.search(...)`, `ListingService.search(...)`, and `SkillListingRepository.searchActive(...)` are proposed application/persistence operations. Like the supporting calls in the existing sequences, they are not declared in the domain-only class diagram. The sequence's descriptive replies are outcomes, not additional method names. A future implementation design can specify return DTOs and exact method signatures.

## Patterns and responsibility allocation

- **Service Layer:** the service coordinates normalization, validation, search, and result preparation, keeping that logic out of the web controller.
- **Repository:** the active/text/category query stays behind a focused repository operation instead of being copied into pages.
- **GRASP Controller:** the controller receives the interaction, delegates, and returns the search view.
- **High cohesion / SRP:** HTTP handling, search coordination, and persistence querying have separate homes.
- **Dependency inversion:** the service can depend on the repository interface; database details belong to its implementation.

Search has no state-changing unit of work. A read-only transaction may be used in the implementation to retrieve a consistent result, but this diagram requires no mutation or explicit write lock.

## Why search does not reserve or lock a session

Searching is browsing. It must not create a request, reserve time, or change an offer. A listing can be archived after its search result is returned, so SD-02 must recheck activity when the learner actually requests a session. That workflow already uses the shared listing lock coordinated with archive's write lock.

Search does not need to hide the student's own active listings to enforce no self-booking. The existing rule is enforced when requesting a session; this diagram adds no owner-exclusion rule.

## Planned validation scenarios

These are expected outcomes for future tests, not executed checks.

| Scenario | Expected outcome |
| --- | --- |
| Query matches an active listing's title | Listing included if any selected category also matches |
| Query matches only the description | Listing included under the same conditions |
| An archived listing matches the text/category | Excluded |
| Text matches but selected category differs | Excluded |
| Category only; no text supplied | Return active listings in that category |
| Neither filter supplied | Return active listings |
| Valid criteria have no matches | Show no-results feedback and preserve criteria |
| Criteria cannot be bound or have invalid format | Show validation feedback; no repository search |
| Repository search fails | Show a retry/error message, not no-results feedback |
| Listing is archived after the result was returned | A subsequent new session request is rejected by SD-02 |
| Search results include tutor information | No email, password hash, or other private account data is rendered |

## Points to explain during a defense

1. Why is the repository query responsible for excluding inactive listings?
2. How do the text OR conditions combine with category and active-only AND conditions?
3. How is an empty result different from a failed search?
4. Why are booking locks unnecessary while browsing, but activity must be checked again when requesting?
5. Which operations belong to application collaborators rather than domain entities?

## Existing project references

- [Shared contracts and UML index](../uml/README.md)
- [Current domain model](../uml/01-domain-class.puml)
- [Request a session](../uml/03-request-session.puml)
- [Archive a listing](../uml/06-archive-skill.puml)
- [Original report](../SWEN383_P1_DardanianDevs.pdf): FR-03 on page 2; BR-05 on page 5; search context in SD-02 on page 7.
