# SkillSwap classroom demo

SkillSwap lets students publish skills, browse offers, and arrange free one-to-one sessions. This version runs on one local Node server. It uses plain HTML, CSS, and JavaScript, with SQLite for shared, persistent data. No packages or database service need to be installed.

## Run it in VS Code

Open this `app` folder in VS Code. In its terminal, use **Node.js 24 or newer**:

```powershell
node server.mjs
```

Open **http://127.0.0.1:3000**. The server creates `data/skillswap.db` on its first run and seeds three demo students and four skill offers. Changes survive a refresh or a server restart. If port 3000 is occupied, set `$env:PORT = '3001'` in PowerShell and start the server again.

Keep that terminal running while you use the app. Open the address it prints in your browser. VS Code's **Go Live** button serves the page files only (usually on port 5500) and cannot load the demo data or save bookings.

Run automated checks with `node --test` from the same folder.

The [current implementation UML](../defense/uml/implementation/README.md) contains nine sequence diagrams, the main application class view, and the stored-record view. Run `node tools/check-uml.mjs` to check that sequence calls match the source and class view. Use [review.html](../defense/uml/implementation/review.html) to browse the images in a local browser.

## Try the main flow

1. Start as **Arta**. Search for **JavaScript** and request a future session with Dren. Enter a start, an end, and a meeting place.
2. Switch to **Dren** using the Demo student selector. Open **My dashboard** and accept the request.
3. Switch back to **Arta**. The request now shows as **Accepted** in her dashboard too.
4. To try a conflict, send overlapping requests to the same tutor as two different learners. The tutor can accept one; the other remains pending with an explanation. Back-to-back bookings are allowed.

Students can also edit their profile, publish or edit an offer, archive their own offers, and decline, cancel, or complete sessions when the rules allow. Archiving removes the offer from search and blocks new requests. Existing requests stay in both participants' history.

The demo intentionally replaces login and account creation with a student picker. Anyone using the local demo can choose any seeded student. The selected identity still goes through the same ownership, participant, time, and status checks. The server is bound to localhost; this demo is not meant to handle real student accounts.

## How the app fits together

| File | Responsibility |
| --- | --- |
| `public/app.js` | Startup only: creates the view, controller, Subject, and two observers. |
| `public/SkillSwapController.js` | Coordinates events, server requests, and screen refreshes. Contains no HTML templates or booking rules. |
| `public/SkillSwapView.js` | Displays offers, sessions, supplied totals, and forms. Does not calculate dashboard totals or call the server. |
| `server.mjs` | Maps HTTP requests to application actions and returns results or errors. |
| `service.mjs` | Validates forms, checks booking and ownership rules, coordinates changes, and calculates the selected student's dashboard totals. |
| `session-request.mjs`, `session-states.mjs` | The State Context and its phase objects. They own the allowed actions and status transitions. |
| `store.mjs` | Runs SQLite queries and transactions. The transaction starts before checking for overlaps and saves the decision before another writer can accept a conflicting request. |

Part 1 proposed Java/Spring and PostgreSQL. This demo keeps the same core workflows and separates the web, rules, and storage responsibilities with fewer setup steps. SQLite starts a write transaction before it reads and changes the booking, replacing the row-lock protocol proposed for PostgreSQL. The original Part 1 report and UML remain the design baseline.

The three GoF additions are **Decorator** for optional search timing, **Observer** for keeping the session views in sync, and **State** for the booking lifecycle. See [before-and-after evidence](../defense/pattern-evidence.md) and the [pattern roles defense guide](../defense/patterns/README.md). The role guide maps the lecture's participants to actual code and includes focused class diagrams and source-code images. SQLite stores the current status label; a loaded request restores the corresponding State object.

The browser follows the Todo lab's division of jobs: the Controller coordinates, the View renders, and the service is the Information Expert for dashboard counts. The Observer receives a snapshot with both `sessions` and `summary`; its two subscribers display those different parts. There is still one application service and one store. Splitting them into many tiny classes would add navigation without a clear benefit at this size. Controller event wiring still knows the page's element IDs, so this is a small practical separation, not a fully independent UI framework.
