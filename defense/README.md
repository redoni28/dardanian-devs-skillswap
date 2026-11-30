# SkillSwap defense material

Prepared on 30 November 2026. This folder keeps the current PDFs, diagrams, role-based code images and explanations together, separate from the runnable app in `app/`.

**For the defense, open [index.html](index.html) locally in a browser.** It links directly to both reports, the main class diagram, every sequence, and the three pattern sections. On GitHub, the direct links below work without the local dashboard.

Review branch: `codex/skillswap-part2-review`. Publishing this branch does not merge it into `main`.

## Read the reports

- [Concise report: 5 pages](reports/SWEN383_P2_DardanianDevs.pdf). This follows the 4-5 page report length in the supplied Week 1 assignment slide.
- [Full illustrated companion: 34 pages](reports/SWEN383_P2_DardanianDevs_Illustrated.pdf). This contains every current UML diagram, the comparison explanations, the three pattern class views, and the actual code images explained by role. Large diagram pages are sized to retain readable labels; use PDF zoom for the foldouts.
- [Editable concise report](report.html) and [editable illustrated report](illustrated-report.html). Images are embedded, so these HTML files can be reviewed on their own. Both use the same teal/navy visual style as Part 1.

The concise PDF is the main report for the stated page limit. The illustrated PDF is supporting material, not an extra 34 pages appended to that report. If newer myCourses instructions prescribe a different format, apply those before final submission. The requirement reference available here is SWEN383 Week 1 slides 6 and 9-11, together with the reported Part 1 feedback.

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
| GitHub repository | Complete Part 2 package on a separate review branch; no merge into main. Commit history records the actual publication work |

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

On 30 November 2026, Node v24.22.3 passed all six tests. The State comparison includes 375 change attempts plus allowed-action comparisons. The UML check passed for 130 software calls, nine sequences and 60 distinct receiving operations. The source/membership check does not establish execution order, all parameter types, or complete correctness.

The browser walkthrough checks search, requests, acceptance, cancellation, student switching, offer/profile forms, summary values, mobile layout, wrong-server guidance and blocked storage. It uses a temporary in-memory server and does not modify the user's saved demonstration database.

## Optional report and browser tooling

The app needs no npm packages. The dependencies in this folder are only for regenerating reports and running headless browser verification. The versions record those used for this review; dependencies were loaded from the existing workspace runtime without installing packages into the app.

To install optional tools separately, run `npm install` in `defense`. Then, from the repository root:

```powershell
node defense/build-report.mjs
node app/tools/check-browser.mjs --deps defense/node_modules
```

The scripts use installed Chrome on Windows by default; pass `--chrome` with the browser executable path if needed. `build-report.mjs` also accepts `--deps` with an existing node_modules directory and `--output` for an additional PDF destination. Its default extra destination is the parent workspace's `output/pdf` folder. Browser screenshots go to ignored `app/data/browser-check` unless `--output` is supplied.

The build reads current source excerpts, current SVGs and the role guides. It regenerates the reports and the compact selected class views under `figures`. These selected views omit members and abbreviate parameters; the full implementation signatures remain in the PlantUML views. After changes to pattern guides or screenshots, rebuild and visually inspect the PDF pages before replacing reviewed reports.

## Review before publication

- Check the scope decisions: student selector instead of login, Node/SQLite instead of the planned stack, fixed categories and browser-local time zone.
- Confirm that each team member can explain the three patterns and the acceptance transaction.
- Review both PDFs, especially the before/after choices, limitations and AI disclosure. The material is labeled a review draft until the team approves it.
- Keep real source, tests, editable UML and report files together. Exclude `app/data`, local databases, node_modules and temporary workspace QA files.
- Keep this material on the review branch until the team is ready to merge it. Publication of the review branch is not final submission or approval of a merge.
