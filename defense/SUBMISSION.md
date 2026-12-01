# Part 2 submission checklist

Due Friday, **4 December 2026**. Final presentation Monday **7 December** or Wednesday **9 December**, according to the assigned class slot. The brief supplied in this chat is the requirement baseline. The course submission time and the team's assigned presentation slot were not supplied.

## Upload exactly one PDF

The course portal allows one PDF. Upload only the five-page report below. It includes clickable links to the repository, commit history, all final UML diagrams, the illustrated evidence and the presentation. Supporting files stay in GitHub; they are not additional portal uploads. The report stays within the stated 4-5 page limit.

1. **Main written report (exactly 5 pages):** [SWEN383_P2_DardanianDevs.pdf](reports/SWEN383_P2_DardanianDevs.pdf).
2. **Refined UML, linked inside the PDF:** [current diagram index](uml/implementation/README.md), with nine sequences, the main class view and stored-record view. Editable PlantUML, SVG and PNG are committed. The [illustrated companion](reports/SWEN383_P2_DardanianDevs_Illustrated.pdf) contains readable full diagrams and role-based code evidence and remains in GitHub.
3. **Repository link:** https://github.com/redoni28/dardanian-devs-skillswap/ . Use `main`. [Commit history](https://github.com/redoni28/dardanian-devs-skillswap/commits/main/) preserves the Part 1 work and Granit's Part 2 commit `ef74e2f`.
4. **Ten-minute presentation:** [offline slides](presentation.html), [presentation PDF](reports/SWEN383_P2_Presentation.pdf), and [timed speaker notes](../presentation-outline.md). The editable deck is available in the Codex chat's presentation viewer. Access follows the owner's account permissions; the HTML and PDF are the portable versions committed here.

## Requirement coverage

| Requirement | Evidence |
| --- | --- |
| Refined UML improved from Part 1 | Report page 2; [comparison](uml-comparison.md); full UML index and method index |
| At least three applied patterns | State (report p3), Observer (p4), Decorator (p5); actual runnable code and role guides |
| Risks/design improvements and evaluation | Report pp2-5; before/after evidence, tradeoffs and disclosed limits |
| Written report 4-5 pages | Concise report is 5 pages; companion remains a separate supporting file |
| GitHub repository with history | Main repository and commits link above; original authors and commits retained |
| Ten-minute final presentation | Eleven slides with notes totaling 600 seconds, live demo and fallback screenshot |

## Verification on 1 December 2026

Node v24.14.0: six tests passed, zero failed. State equivalence includes 375 action attempts. Browser walkthrough passed. UML check passed for 130 calls, nine sequences and 60 receiving operations. Saved outputs are alongside this file. Run from `app`:

```powershell
node --test
node tools/check-uml.mjs
node server.mjs
```

No production/authentication claim is made. Login is replaced by a demo picker; the stack and timezone changes from Part 1 are disclosed. Pattern limitations and AI assistance remain visible in both reports. These are design limitations for the defense, not missing files to conceal.

## Final actions for the team

- [ ] Read and understand the final report and the three pattern implementations.
- [ ] Agree the speaking order, confirm the assigned presentation day, and rehearse with a ten-minute timer.
- [ ] Upload only `SWEN383_P2_DardanianDevs.pdf` to the course portal. Its clickable links provide the UML, evidence, presentation and GitHub history.
- [ ] Check the portal's exact deadline/time, required attachment formats and receipt after submission.

The package is prepared for submission. No course-portal upload or receipt is claimed by this repository.
