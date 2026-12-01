# Contributing

### Team Contributions

The team is Redon, Rinor, Granit, and Leanda. The Git history records the committed work: Redon published the original report and UML, Leanda added the Part 1 presentation outline, and Granit added supplementary sequences and the Part 2 app and defense materials in commit `ef74e2f`. Offline contributions are not inferred from commit counts. Record any additional contribution claims accurately.

OpenAI Codex assisted the implementation, diagrams, tests, reports, submission review and presentation preparation. The team remains responsible for understanding, reviewing and defending the work.

## Documentation

- The Part 1 report is in `docs/`.
- Part 2 reports and evidence are indexed in `defense/README.md`; report sources and optional build tools are in `defense/`.
- Editable PlantUML diagrams and their SVG exports are in `docs/uml/`.
- Current implementation UML and pattern views are in `defense/uml`; the original `docs/uml` diagrams are the Part 1 baseline.
- After changing a `.puml` file, regenerate its corresponding diagram and keep the report consistent when the change affects the submitted design.

## Project setup

Use Node.js 24 or newer. From `app`, run `node server.mjs` and open `http://127.0.0.1:3000/`. The app creates and seeds SQLite storage automatically; no npm packages or external database service are needed. Run `node --test` and `node tools/check-uml.mjs` from the same folder. See `app/README.md` for the demo walkthrough.

Keep passwords, tokens, local environment files, local databases, `app/data`, and node_modules out of commits. Optional report/browser dependencies are separate from the app; see `defense/README.md`.
