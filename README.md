# SkillSwap

**Dardanian Devs · SWEN383 · Professor Valon Raca**

SkillSwap is a campus web application where students offer skills, find peers who can help them learn, and arrange free one-to-one learning sessions.

**Team:** Redon, Rinor, Granit, and Leanda.

**Project stage:** Part 2 submission package and tested local classroom demo. The original Part 1 report and diagrams remain available as the design baseline.

## Part 2 submission

**Due:** Friday, 4 December 2026. **Presentation:** 7 or 9 December, according to the assigned slot.

Use the [submission checklist](defense/SUBMISSION.md) and [ten-minute presentation notes](presentation-outline.md). **Upload only the five-page PDF to the course portal.** It links directly to all refined UML, supporting evidence, the presentation and GitHub history. The other materials remain in this repository.

Open [defense/index.html](defense/index.html) locally in a browser. It provides buttons for both PDFs, the main class diagram, all nine sequences, and each pattern's roles and code images. On GitHub, use the [defense folder index](defense/README.md) for direct file links.

The runnable app and tests are in **app/**. All current presentation material is in **defense/**. The original Part 1 baseline remains in **docs/**.

## Run the current demo

See [app setup and walkthrough](app/README.md). The demo uses plain JavaScript, Node.js 24+, and SQLite. A student picker replaces login. Its implemented GoF patterns are Decorator, Observer, and State. The [current class and sequence diagrams](defense/uml/implementation/README.md) follow the actual code; the [pattern role guides](defense/patterns/README.md) explain the lecture roles and tradeoffs.

## Project documents

- [Part 2 concise report (5-page PDF)](defense/reports/SWEN383_P2_DardanianDevs.pdf)
- [Part 2 illustrated companion (full diagrams and role-based code)](defense/reports/SWEN383_P2_DardanianDevs_Illustrated.pdf)
- [Part 2 submission map, verification results, and editable report sources](defense/README.md)
- [Part 1 report (PDF)](docs/SWEN383_P1_DardanianDevs.pdf)
- [UML diagrams, editable sources, and design notes](docs/uml/README.md)

The Part 1 report covers the proposed scope, architecture, domain class diagram, four original sequences, and design risks. Part 2 explains the implemented architecture, all UML refinements, State/Observer/Decorator roles and evidence, validation, and tradeoffs. The illustrated companion retains full-size material alongside the concise report.

## Part 1 planned core features

- Student accounts and profiles with learning interests.
- Skill offers that students can create, edit, and archive.
- Search by skill and filter by category.
- Session requests with a proposed time and meeting details.
- Tutor acceptance or rejection of requests, with checks for overlapping bookings.
- Personal dashboards, cancellation, and session completion.

A student can act as a learner and a tutor using the same account. Teaching is voluntary and does not require payment or credits.

## Part 1 proposed technology stack

| Area | Planned tools |
| --- | --- |
| Application | Java and Spring Boot |
| Web interface | Spring MVC, Thymeleaf, HTML, CSS, and small amounts of JavaScript |
| Authentication | Spring Security |
| Persistence | Spring Data JPA and PostgreSQL |
| Build and tests | Maven, JUnit, and database integration tests |

Part 1 proposed a Service Layer, repositories, and a Unit of Work with database locking. The current implementation uses a service and one SQLite store with explicit transactions; it does not implement the proposed separate repository interfaces or ORM Unit of Work.

## Scope boundaries

The first release serves one university community and supports individual sessions. Payments, time credits, ratings, real-time chat, built-in video calls, AI matching, group classes, recurring bookings, calendar/email integrations, university SSO, and native mobile apps are outside the planned release.

## Repository structure

```text
.
├── README.md
├── CONTRIBUTING.md
├── .gitignore
├── app/                         # Runnable code, browser files, tests and check tools
├── defense/                     # All current presentation material
│   ├── index.html               # Clickable local defense dashboard
│   ├── README.md                # Direct links and deliverable map
│   ├── reports/                 # Concise and illustrated PDFs
│   ├── uml/                     # Full diagrams, editable sources and viewer
│   ├── images/                  # Pattern diagrams and code images
│   ├── patterns/                # Role-based explanations and viewer
│   └── before-state/            # Actual before-version evidence
└── docs/                        # Original Part 1 baseline and supplementary notes
    ├── SWEN383_P1_DardanianDevs.pdf
    └── uml/
```

The UML folder also includes two supplementary sequences: SD-05 for [archiving a listing](docs/design-review/archive-listing-rationale.md), and SD-06 for [searching and filtering skills](docs/design-review/search-skills-rationale.md). Their rationales explain the design and planned validation checks; the original Part 1 report still contains the four original sequences.

## Team workflow

Each team member should commit their own work from their own account, with messages explaining the change. Keep diagrams and documentation aligned with the implementation. See [contribution guidance](CONTRIBUTING.md).
