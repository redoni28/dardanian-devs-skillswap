# SkillSwap defense material

Verified and prepared on 1 December 2026. This folder keeps the current PDFs, diagrams, role-based code images and explanations together, separate from the runnable app in `app/`.

**For the defense, open [index.html](index.html) locally in a browser.** It links directly to both reports, the main class diagram, every sequence, and the three pattern sections. On GitHub, the direct links below work without the local dashboard.

Part 2 integrates Granit's `codex/skillswap-part2-review` work into the submission on `main`, preserving the original commits. See [SUBMISSION.md](SUBMISSION.md) for exactly what to upload.

## Read the reports

- [Concise report: 5 pages](reports/SWEN383_P2_DardanianDevs.pdf). This follows the 4-5 page report length in the supplied Week 1 assignment slide.
- [Full illustrated companion: 34 pages](reports/SWEN383_P2_DardanianDevs_Illustrated.pdf). This contains every current UML diagram, the comparison explanations, the three pattern class views, and the actual code images explained by role. Large diagram pages are sized to retain readable labels; use PDF zoom for the foldouts.
- [Editable concise report](report.html) and [editable illustrated report](illustrated-report.html). Images are embedded, so these HTML files can be reviewed on their own. Both use the same teal/navy visual style as Part 1.
- [Ten-minute offline presentation](presentation.html), [portable presentation PDF](reports/SWEN383_P2_Presentation.pdf), and [timed speaker notes](../presentation-outline.md). Rebuild the offline slides with `node defense/build-presentation.mjs` from the repository root. The slide text and notes are in `presentation-slides.json`; `author-presentation.mjs` is the callback used to build the editable deck in Artifact Session.

**The course portal accepts one PDF: upload only the five-page concise report.** Its clickable links provide the final UML, illustrated evidence, presentation and commit history in GitHub. Keep the companion and slides in the repository. The report therefore stays within the stated 4-5 page limit. The requirement reference available here is SWEN383 Week 1 slides 6 and 9-11, together with the reported Part 1 feedback.

## Requirement to evidence

| Deliverable | Where it is |
| --- | --- |
| Report: patterns, architecture and evaluation | The five-page PDF above; the companion gives expanded evidence |
| Refined UML, improved from Part 1 | [Current UML index](uml/implementation/README.md): nine sequences, main class view and stored-record view; each has PlantUML, SVG and PNG |
| Response to the professor's feedback | [UML comparison](uml-comparison.md), report page 2, and [sequence-to-code method index](uml/implementation/method-index.md) |
| Three applied GoF patterns | [State](patterns/state.md), [Observer](patterns/observer.md), [Decorator](patterns/decorator.md) |
| Before-and-after evidence | [Pattern evidence](pattern-evidence.md), preserved [State baseline](before-state/SessionRequest.mjs.txt), and earlier call-wiring excerpts |
| Pattern roles, class diagrams and code | [Illustrated pattern review](patterns/review.html), focused sources in `defense/uml`, code images in `defense/images`, and the companion PDF |
| Runnable implementation | [App instructions](../app/README.md), `app/server.mjs`, service/store/domain modules, and browser source under `app/public` |
| Verification | [Automated test output](test-results.txt), [UML check output](uml-check-results.txt), [browser output](browser-check-results.txt), and reproducible checks below |
| Continuity with Part 1 | [Original report](../docs/SWEN383_P1_DardanianDevs.pdf) and [original UML](../docs/uml/README.md), retained as the baseline |
| AI disclosure and design limits | Both report versions explicitly disclose Codex assistance, demo identity, changed stack, pattern costs and unmeasured targets |
| GitHub repository | Final package on `main`, with Granit's implementation commit and the original Part 1 history preserved |
| Ten-minute final presentation | [Timed notes and demo plan](../presentation-outline.md), [offline slides](presentation.html), and an editable deck linked in [SUBMISSION.md](SUBMISSION.md) |

## Run and check

From `app`, using Node.js 24 or newer:

```powershell
node server.mjs
# Open http://127.0.0.1:3000/
```

In another terminal in `app`:

```powershell
node --test
node tools/check-uml.mjs
```

On 1 December 2026, Node v24.14.0 passed all six tests. The State comparison includes 375 change attempts plus allowed-action comparisons. The UML check passed for 130 software calls, nine sequences and 60 distinct receiving operations. The source/membership check does not establish execution order, all parameter types, or complete correctness.

The browser walkthrough checks search, requests, acceptance, cancellation, student switching, offer/profile forms, summary values, mobile layout, wrong-server guidance and blocked storage. It uses a temporary in-memory server and does not modify the user's saved demonstration database.

## Optional report and browser tooling

The app needs no npm packages. The dependencies in this folder are only for regenerating reports and running headless browser verification. The versions record those used for this review; dependencies were loaded from the existing workspace runtime without installing packages into the app.

To install optional tools separately, run `npm install` in `defense`. Then, from the repository root:

```powershell
node defense/build-report.mjs
node app/tools/check-browser.mjs --deps defense/node_modules
```

The scripts use installed Chrome on Windows by default; pass `--chrome` with the browser executable path if needed. `build-report.mjs` also accepts `--deps` with an existing node_modules directory and `--output` for an additional PDF destination. By default it writes only to `defense/reports`; `--output` also copies the PDFs to the specified folder. Browser screenshots go to ignored `app/data/browser-check` unless `--output` is supplied.

The build reads current source excerpts, current SVGs and the role guides. It regenerates the reports and the compact selected class views under `figures`. These selected views omit members and abbreviate parameters; the full implementation signatures remain in the PlantUML views. After changes to pattern guides or screenshots, rebuild and visually inspect the PDF pages before replacing reviewed reports.

## Before presenting

- Check the scope decisions: student selector instead of login, Node/SQLite instead of the planned stack, fixed categories and browser-local time zone.
- Confirm that each team member can explain the three patterns and the acceptance transaction.
- Read both PDFs, especially the before/after choices, limitations and AI disclosure. The concise report is exactly five pages.
- Keep real source, tests, editable UML and report files together. Exclude `app/data`, local databases, node_modules and temporary workspace QA files.
- Follow [the submission checklist](SUBMISSION.md). Repository publication does not upload the assignment to myCourses or confirm receipt.
