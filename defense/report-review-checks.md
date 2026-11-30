# Report verification - 30 November 2026

## PDF and layout review

- Concise PDF: five actual PDF pages, landscape A4.
- Illustrated PDF: 34 actual PDF pages. Diagram foldouts use larger page dimensions so their vector labels remain readable when zoomed.
- All five concise pages and all 34 illustrated pages were rendered and visually inspected.
- All designed pages passed the content/footer overlap check. The saved layout JSON files record the measurements.
- Page numbering, code blocks, figure boundaries, captions and references were checked. Larger role-based code images retain source filenames and line numbers.
- Both PDFs contain State, Observer, Decorator, AI disclosure, the Part 1 comparison, validation counts and the stated implementation limits.
- The workspace review copies and the repository PDFs are identical copies of each export.

## Implementation checks

- `node --test`: six passed, zero failed; outputs in `test-results.txt`.
- `node tools/check-uml.mjs`: 130 software calls, nine sequences, 60 distinct receiving operations; output in `uml-check-results.txt`.
- `app/tools/check-browser.mjs`: browser walkthrough passed; output in `browser-check-results.txt`.
- `git diff --check`: passed during report preparation. Branch publication is a later, separately authorized step.

The test coverage and its limits are explained in both reports. The browser check uses an in-memory server and does not modify the saved demo database. No claim is made of full authentication, cross-browser push, a 1,000-listing benchmark, multi-process load validation, a fault-injected save-failure test, or a formal accessibility audit.

The reports are ready for content review. The current folder organization keeps runnable code in `app/` and all current presentation material in `defense/`, with `defense/index.html` as the local dashboard. Team approval, any newer course-specific instructions, and a merge into main remain separate from technical verification and review-branch publication.
