// Build the Part 2 PDFs from current code, UML exports, and role guides.
// Optional build dependencies: playwright and sharp. They are not app dependencies.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const require = createRequire(option('--deps') ? resolve(option('--deps'), '__report_loader.cjs') : import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');
const markedPath = option('--deps') ? resolve(option('--deps'), 'marked/lib/marked.esm.js') : require.resolve('marked');
const { marked } = await import(pathToFileURL(markedPath).href);
const root = fileURLToPath(new URL('../', import.meta.url));
const here = fileURLToPath(new URL('./', import.meta.url));
const output = option('--output') ? resolve(option('--output')) : resolve(here, 'reports');
mkdirSync(output, { recursive: true });
mkdirSync(resolve(here, 'figures'), { recursive: true });
const repo = 'https://github.com/redoni28/dardanian-devs-skillswap';
const date = '1 December 2026';
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const code = value => `<code>${esc(value)}</code>`;
const p = value => `<p>${value}</p>`;
const table = (heads, rows, cls = '') => `<table class="${cls}"><thead><tr>${heads.map(s => `<th>${s}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(s => `<td>${s}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const callout = (title, text) => `<aside><strong>${title}</strong>${p(text)}</aside>`;
function lines(path) { return readFileSync(resolve(root, path), 'utf8').trimEnd().split(/\r?\n/); }
function excerpt(path, first, last, following = 0) {
  const list = lines(path), start = list.findIndex(line => line.includes(first));
  const end = last ? list.findIndex((line, index) => index >= start && line.includes(last)) : list.length - 1;
  if (start < 0 || end < start || end + following >= list.length) throw new Error(`Bad source anchors: ${path}, ${first}`);
  const selected = list.slice(start, end + 1 + following);
  const indent = Math.min(...selected.filter(line => line.trim()).map(line => line.match(/^ */)[0].length));
  return { path, start: start + 1, end: end + 1 + following, text: selected.map(line => line.slice(indent)).join('\n') };
}
function card(role, item, explain = '') {
  return `<div class="codecard"><h3>${role}</h3><div class="source">${esc(item.path)}:${item.start}-${item.end}</div><pre>${esc(item.text)}</pre>${explain ? `<div class="explain">${explain}</div>` : ''}</div>`;
}

const diagrams = [
  { id: 'CD-01', file: '10-main-class', title: 'Main application class view', old: 'Domain-only CD-01',
    change: 'Adds the actual Controller, View, service, store, pattern roles and called operations.',
    detail: 'Part 1 showed domain entities while its sequences also used controllers, services and repositories. This implementation view now represents the actual software receivers and their operations. It labels module functions, callback objects and structural contracts explicitly; these boxes do not invent additional JavaScript classes.',
    flow: 'Read Browser coordination first, then the HTTP boundary and Local Node server, Booking lifecycle, and SQLite data access. SessionRequest holds a State. The service creates and uses requests; the store owns queries and transactions.',
    note: 'The separate record view shows database fields. The main class view is large, so this full vector foldout is supplied for zooming; the short report uses focused pattern views.' },
  { id: 'CD-02', file: '11-stored-data', title: 'Stored records and relationships', old: 'Part 1 entity attributes',
    change: 'Shows actual SQLite columns; separates stored records from runtime classes.',
    detail: 'Student profiles, skill offers and requests remain the domain information, but the demo does not declare Student or SkillListing runtime classes. This view shows the three actual tables, their primary/foreign keys and one-to-many relationships. The tutor is derived from the listing owner.',
    flow: 'One student owns many listings and may be the learner in many requests. A request refers to one listing. Its tutor is that listing owner. Category is a fixed string choice; archiving changes active to zero and retains requests.',
    note: 'Login, email and password columns from Part 1 are omitted intentionally. Status and end-after-start have database constraints. API ownership checks use the selected demo identity, not authenticated identity.' },
  { id: 'SD-01', file: '01-select-student', title: 'Select a demo student', old: 'New demo flow',
    change: 'Adds student switching, parallel loaders and stale-response protection.',
    detail: 'The student picker replaces registration/login for the classroom demonstration. The Controller changes the selected student, invalidates earlier responses, closes the previous form action, and clears the old displays.',
    flow: 'selectStudent(id) calls beginStudentChange(id), then starts the offer and dashboard loaders. References lead to SD-02 and SD-07. Each loader checks the current revision before displaying results.',
    note: 'This is demonstration identity selection. Anyone using the demo can select a seeded student. It must not be described as authentication or protection against impersonation.' },
  { id: 'SD-02', file: '02-search-offers', title: 'Search offers with optional timing', old: 'Old SD-06 search',
    change: 'Replaces proposed repository search with the actual search object and optional Decorator.',
    detail: 'The earlier supplementary sequence used ListingService and a SkillListingRepository that the class diagram did not declare. The current path names the real Controller, server module, search objects, store and View.',
    flow: 'The browser sends an HTTP GET. The handler checks the demo student and calls search(). When timing is enabled, TimedListingSearch delegates to ListingSearch, which validates filters and asks the store for active matches. The wrapper records a duration and preserves the result.',
    note: 'With timing disabled the handler calls ListingSearch directly. Invalid filters fail; an empty result is normal. Measurement covers server-side search only, not the full page or the unmeasured 1,000-listing target.' },
  { id: 'SD-03', file: '03-publish-edit-offer', title: 'Publish or edit a skill offer', old: 'Old SD-01 publish',
    change: 'Adds actual form callbacks, HTTP routes, editing checks and a store transaction.',
    detail: 'Part 1 sent a form to SkillController, ListingService and a repository without declaring them in CD-01. The new path uses the implemented Controller/View separation, real callback property and named server functions.',
    flow: 'openListing() installs saveEditor(form) before showing the editor. Submission calls the callback and API. The service validates fields and enters transaction(work). Editing additionally checks ownership and active status before the store saves.',
    note: 'Invalid input or ownership stops saving. Errors inside transaction(work) roll back. Success refreshes offers and the dashboard; the UI is updated by API responses rather than a server-rendered redirect.' },
  { id: 'SD-04', file: '04-request-session', title: 'Request a future learning session', old: 'Old SD-02 request',
    change: 'Shows the real insert and validation path; SQLite supplies the initial PENDING status.',
    detail: 'The proposal saved a newly constructed SessionRequest through repository interfaces. The implemented creation path instead inserts validated fields through the store. A State Context is restored when the saved request is later read for actions or the dashboard.',
    flow: 'The Controller converts local form dates to ISO timestamps. The service validates dates and details, starts a write transaction, reloads the listing, and checks activity, different owner and future start. addRequest() inserts the row with the PENDING default.',
    note: 'Pending requests do not reserve time. Missing, inactive, self-owned or invalid requests produce no insert. The displayed time zone is the browser zone; the demo does not enforce the fixed campus zone proposed in Part 1.' },
  { id: 'SD-05', file: '05-accept-session', title: 'Accept through State and conflict checking', old: 'Old SD-03 accept',
    change: 'Separates the State transition, overlap query and save; replaces PostgreSQL row locks.',
    detail: 'The old diagram combined request.accept() and repository.save() on one arrow. The refined diagram gives the Context and State their own lifelines and shows their real operations. The store begins a SQLite write transaction before the check-and-save work.',
    flow: 'The service loads the row, checks participation and constructs SessionRequest. PendingState permits tutor acceptance before the start and installs AcceptedState. The service then checks overlaps for both students across teaching and learning roles, and saves only when free.',
    note: 'A conflict discards the temporary changed Context without saving; rollback leaves the stored request PENDING. This uses BEGIN IMMEDIATE, not the proposed PostgreSQL participant-row locking protocol.' },
  { id: 'SD-06', file: '06-decline-cancel-complete', title: 'Decline, cancel or complete a session', old: 'Old SD-04 manage',
    change: 'Makes State delegation, concrete-phase rules and terminal rejection explicit.',
    detail: 'The earlier sequence described generic service checks and domain calls without a request lifeline. The new path restores the current concrete State and delegates through the shared Context operation. Cancellation confirmation happens before runAction().',
    flow: 'The service loads a participating student\'s request in a transaction. changeStatus() delegates to the current State. Its guard checks allowedActions(); a permitted transition installs the next State and the store saves its label.',
    note: 'Pending: tutor declines, learner cancels. Accepted: either participant cancels before start; tutor completes at/after end. Terminal phases reject further changes. These actions do not require an accepted-overlap query.' },
  { id: 'SD-07', file: '07-dashboard-observers', title: 'Load the dashboard and notify observers', old: 'New explicit flow',
    change: 'Shows saved snapshots, State-derived actions, service totals and Observer notification.',
    detail: 'Part 1 did not provide an equivalent dashboard sequence. The added flow connects the server\'s saved data to the two actual observer objects and the View methods, making both Information Expert and Observer responsibilities visible.',
    flow: 'The service loads this student\'s requests, restores each State to calculate permitted actions, computes summary counts and loads own offers. The Controller checks response freshness, draws the other dashboard content, and publishes the snapshot. Each observer receives update(snapshot).',
    note: 'The service calculates counts; the View displays them. The Subject updates one page synchronously. It does not push changes to other browsers, and an exception in one observer currently stops later observers.' },
  { id: 'SD-08', file: '08-archive-offer', title: 'Archive an own offer', old: 'Old SD-05 archive',
    change: 'Uses actual store operations and makes the transaction and no-op case explicit.',
    detail: 'The supplementary Part 1 flow called an entity\'s archive() and repository methods. The demo changes the listings.active flag through the store after a service ownership check. Existing requests remain intact.',
    flow: 'After confirmation, the Controller posts the action. Inside transaction(work), ownListing() loads and checks the offer. An active owned listing becomes inactive; an already archived owned listing returns the same ID without another update.',
    note: 'Missing or another student\'s listing is rejected. Search hides archived offers and requestSession rejects new requests. The SQLite write transaction serializes archiving with request creation.' },
  { id: 'SD-09', file: '09-edit-profile', title: 'Edit the selected student profile', old: 'New explicit flow',
    change: 'Models the actual profile editor, update and reload without inventing a transaction call.',
    detail: 'This new sequence documents the implemented profile use case. The Controller installs the profile callback before opening the View\'s editor. The service validates the name, bio and learning interests.',
    flow: 'The server reads JSON and delegates to updateProfile(). The store performs one UPDATE, then the service reloads and returns the saved profile. The Controller updates the picker name, gives feedback and refreshes the displays.',
    note: 'The single UPDATE is autocommitted; this path does not call transaction(work). Registration, password changes and account authentication are outside the demo implementation.' },
];

function compactBox(x, y, w, h, role, name, members = [], object = false) {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="white" stroke="#173545"/><rect x="${x}" y="${y}" width="${w}" height="30" fill="#e9f4f6"/><text x="${x+w/2}" y="${y+12}" text-anchor="middle" font-size="9">${esc(role)}</text><text x="${x+w/2}" y="${y+24}" text-anchor="middle" font-weight="700" font-size="10" ${object ? 'text-decoration="underline"' : ''}>${esc(name)}</text>${members.map((s,i)=>`<text x="${x+5}" y="${y+44+i*12}" font-size="9">${esc(s)}</text>`).join('')}</g>`;
}
const arrow=(d,marker='arrow',dashed=false)=>`<path d="${d}" fill="none" stroke="#007f8b" stroke-width="1" ${dashed?'stroke-dasharray="4 3"':''} ${marker?`marker-end="url(#${marker})"`:''}/>`;
const diamond=(x,y)=>`<path d="M${x} ${y}l5 -3 5 3-5 3Z" fill="white" stroke="#007f8b"/>`;
const compactSvg = (content, foot) => `<svg xmlns="http://www.w3.org/2000/svg" width="410" height="222" viewBox="0 0 410 222"><defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="#007f8b"/></marker><marker id="triangle" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M1 1L9 5L1 9Z" fill="white" stroke="#007f8b"/></marker></defs><style>text{font-family:Segoe UI,Arial;fill:#173545}</style>${content}<text x="5" y="216" font-size="8.5">${esc(foot)}</text></svg>`;
const compact = {
  state: compactSvg(
    compactBox(5,8,120,85,'Client','SkillSwapService',['actOnRequest(...)','dashboard(...)'])+
    compactBox(145,8,120,97,'Context','SessionRequest',['state: SessionState','setState(...)','changeStatus(...)'])+
    compactBox(285,8,120,97,'State (base)','SessionState',['request: Context','allowedActions(...)','changeStatus(...)'])+
    arrow('M125 48H145','arrow',true)+diamond(265,62)+arrow('M275 62H285')+
    arrow('M345 132V105','triangle')+arrow('M42 150V132H368V150',null)+
    [0,1,2,3,4].map((i)=>compactBox(5+i*81,150,76,42,'ConcreteState',['PendingState','AcceptedState','DeclinedState','CancelledState','CompletedState'][i])).join('')+
    [123,204,285].map(x=>arrow(`M${x} 150V132`,null)).join(''),
    'Selected members. Each ConcreteState extends SessionState; the Context holds one State.'),
  observer: compactSvg(
    compactBox(5,8,130,85,'Subject','DashboardSessions',['observers: Set','subscribe(...)','publish(...)'])+
    compactBox(158,8,88,61,'Client / module','app.js',['registers objects'])+
    compactBox(270,8,135,61,'Observer contract','update(snapshot)',['no base class'])+
    arrow('M158 40H135','arrow',true)+diamond(135,80)+arrow('M145 80H335V69')+
    compactBox(5,142,190,54,'ConcreteObserver / object','sessionListObserver',['update(snapshot)'],true)+
    compactBox(215,142,190,54,'ConcreteObserver / object','sessionSummaryObserver',['update(snapshot)'],true)+
    arrow('M100 142V116H310V69','arrow',true)+arrow('M310 142V116','arrow',true),
    'Objects provide update(snapshot). The Controller publishes; View methods draw the results.'),
  decorator: compactSvg(
    compactBox(5,8,145,61,'Client / module','server.mjs',['handler calls search(...)'])+
    compactBox(245,8,160,61,'Component contract','search(query, category)',['shared operation'])+
    compactBox(5,130,160,61,'ConcreteComponent','ListingSearch',['search(query, category)'])+
    compactBox(205,130,200,61,'Decorator + ConcreteDecorator','TimedListingSearch',['wrapped: search object','search(query, category)'])+
    arrow('M150 38H245','arrow',true)+arrow('M85 130V95H280V69','triangle',true)+
    arrow('M300 130V69','triangle',true)+diamond(380,130)+arrow('M385 127V69'),
    'One wrapper combines the two decorator roles. The shared contract is not a runtime class.'),
};
for (const [name, svg] of Object.entries(compact)) writeFileSync(resolve(here,'figures',`${name}-selected-class.svg`),svg);

const assetCache = new Map();
async function asset(path) {
  if (assetCache.has(path)) return assetCache.get(path);
  const buffer = readFileSync(resolve(root,path));
  const type = path.endsWith('.svg') ? 'image/svg+xml' : 'image/png';
  const meta = await sharp(buffer).metadata();
  const result = { data: `data:${type};base64,${buffer.toString('base64')}`, width:meta.width, height:meta.height };
  assetCache.set(path,result);return result;
}
async function picture(path, alt, cls='') { const a=await asset(path); return `<img class="${cls}" src="${a.data}" alt="${esc(alt)}">`; }
const header = label => `<header><strong>DARDANIAN DEVS / SKILLSWAP</strong><span>SWEN383 / PROJECT PART 2 / ${label}</span></header>`;
function sheet(body,{label='PATTERNS AND EVALUATION',width=841.89,full=false,kind=''}={}) {
  return `<section class="page ${full?'fullpage':'summarypage'} ${kind}" style="width:${width}pt" data-width="${width}">${header(label)}<main>${body}</main><footer><span>Dardanian Devs / Part 2 / ${date}</span><span class="page-number"></span></footer></section>`;
}
const title=(n,small,big)=>`<div class="eyebrow">${n} / ${small}</div><h1>${big}</h1>`;
const validation = table(['Check','Observed result'],[
  ['Automated tests','6 passed, 0 failed. Includes 375 State before/after action attempts plus allowed-action comparisons.'],
  ['Booking integrity','Competing HTTP accepts: one conflict; tutor/learner cross-role checks; back-to-back sessions allowed; rejected request remains pending.'],
  ['Browser and UML','Browser walkthrough passed. UML check: 130 calls / 9 sequences / 60 receiving operations. Names/membership checked; execution order reviewed separately.'],
],'validation');
const riskRows=[
  ['R1 / scattered rules','Service coordinates use cases; Context/States own phase rules.','Extra classes and calls; the original conditional class was smaller.'],
  ['R2 / double booking','Store starts BEGIN IMMEDIATE before loading, checking overlaps and saving.','Serializes writers; local HTTP tests do not prove multi-process or heavy-load behavior.'],
  ['R3 / SQL leakage','One store centralizes queries; browser contains no SQL.','No separate repository interfaces or interchangeable persistence implementation.'],
];
const principles=table(['Principle','Where it appears / limit'],[
  ['GRASP Controller + SRP','Controller coordinates; View renders; service handles use cases; store handles SQL. Controller still knows DOM element IDs.'],
  ['Information Expert + Creator','Service counts the sessions it loads and creates request Contexts. Each active State creates its next State.'],
  ['Cohesion, coupling and polymorphism','State delegates phase behavior; Observer uses update(); Decorator preserves search(). One small service/store remains; no claim of complete independence.'],
  ['Open/Closed tradeoff','Subscribers/wrappers can be added at setup. A new State can also require mapping, transition and database-constraint changes.'],
]);

const summary=[];
summary.push(sheet(title('01','IMPLEMENTED APPLICATION','SkillSwap: from design to a working demo')+
  p('Free one-to-one peer learning for one university community. <strong>Redon / Rinor / Granit / Leanda</strong><br>Prepared for Professor Valon Raca. Repository: <a href="'+repo+'">redoni28/dardanian-devs-skillswap</a>.')+
  callout('Example journey','Arta finds Dren\'s JavaScript offer and proposes a future session. Dren accepts only if the phase, actor, time and both students\' bookings allow it. Both see the saved status. A student can teach and learn; these are session roles, not account subclasses.')+
  `<div class="columns"><div><h2>Scope and changes from Part 1</h2>${table(['Area','Implemented decision'],[
    ['Core workflows','Edit profile; publish/edit/archive offers; search/filter; request, accept/decline, cancel and complete sessions.'],
    ['Technology','Plain JavaScript, Node.js 24+ HTTP server and built-in SQLite replace proposed Spring/Thymeleaf/JPA/PostgreSQL. No npm packages needed to run.'],
    ['Identity and data','Three seeded students and a demo selector replace login. Category is fixed text. This does not fulfill the planned account/authentication requirement.'],
    ['Time and scope','ISO timestamps; display/form uses the browser time zone. No fixed campus zone, payments, credits, chat, ratings or matching.'],
  ])}</div><div><h2>Architecture and responsibility</h2>${table(['Part','Job'],[
    ['Browser Controller / View','Coordinate events and HTTP / display forms, cards and supplied totals. app.js creates and connects objects.'],
    ['server.mjs / service','Map HTTP to operations / validate fields, ownership and booking use cases. The browser does not call server functions directly.'],
    ['Request / States','Delegate allowed actions and phase transitions. A saved label restores the matching State object.'],
    ['SkillSwapStore','Own queries, constraints and write transactions. Archive retains request history.'],
  ])}<h2>Run and review</h2><pre>cd app\nnode server.mjs\n# Open http://127.0.0.1:3000/\nnode --test\nnode tools/check-uml.mjs</pre>${p(`<strong>Submission links:</strong> <a href="${repo}/tree/main/defense/uml/implementation">Final UML and editable sources</a>; <a href="${repo}/blob/main/defense/reports/SWEN383_P2_DardanianDevs_Illustrated.pdf">illustrated evidence</a>; <a href="${repo}/blob/main/defense/reports/SWEN383_P2_Presentation.pdf">presentation</a>; <a href="${repo}/commits/main/">commit history</a>. This five-page PDF is the single course-portal upload.`)}</div></div>`+
  `<div class="disclosure"><strong>AI disclosure.</strong> OpenAI Codex assisted implementation, UML refinement, tests, report drafting and presentation preparation. The team is responsible for understanding and defending the resulting choices.</div>`));

summary.push(sheet(title('02','REFINEMENT AND EVALUATION','Addressing the Part 1 feedback')+
  p('The old class view showed domain entities, while sequences used undeclared controllers, services and repositories. The new main view models actual receivers and called operations. Module functions, callback objects and structural contracts are labeled explicitly.')+
  table(['Current diagram (click to view)','Part 1 comparison','Refinement'],diagrams.map(d=>[`<a href="${repo}/blob/main/defense/uml/implementation/${d.file}.svg">${d.id} / ${d.title}</a>`,d.old,d.change]),'diagram-index')+
  `<div class="columns"><div><h2>Validation / ${date}</h2>${validation}</div><div><h2>Principles, smells and limitations</h2>${p('<strong>GRASP/SRP:</strong> coordination, rendering, rules and storage have distinct homes. The service is Information Expert for dashboard totals; State supplies polymorphic phase behavior. Small update/search contracts reduce dependencies.')}${p('<strong>Remaining costs:</strong> more classes and indirect calls; Controller knows page IDs; service/store cover several related use cases. These are growth risks, not proof of a God Object. No authentication, cross-browser push, 1,000-listing benchmark or production-readiness claim.')}${p('<strong>Part 1 risks:</strong> R1 now uses service + State; R2 uses SQLite check-and-save transactions; R3 centralizes SQL in the store. Planned Service Layer/Repository/Unit of Work are not our three GoF additions.')}</div></div>`+
  `<div class="references"><strong>Evidence and references.</strong> Full UML: defense/uml/implementation (editable PlantUML, SVG, PNG, method index). Pattern before/after: defense/pattern-evidence.md. Test outputs: defense/. Raca, SWEN383: W7 slides 17-22 (Decorator), W10 slides 8-12 (Observer), W11 slides 16-22 (State). Part 1 report: docs/SWEN383_P1_DardanianDevs.pdf.</div>`));

const stateContext=excerpt('app/session-request.mjs','  allowedActions(actorId, now)', '    this.state.changeStatus(action, actorId, now);',1);
const stateGuard=excerpt('app/session-states.mjs','  changeStatus(action, actorId, now)', '    this.transition(action);',1);
const statePending=excerpt('app/session-states.mjs','    const next = { accept:', '    this.request.setState(new next(this.request));');
const stateClient=excerpt('app/service.mjs','      const request = new SessionRequest(row);','      request.changeStatus(action, actorId, this.now());');
summary.push(sheet(title('03','BEHAVIORAL PATTERN','State: let the current phase decide')+
  p('<strong>Before:</strong> the request branched on a mutable status string. <strong>After:</strong> it holds a State and delegates the same operations. The booking workflow stays the same; responsibility placement changes.')+
  `<div class="pattern-top"><div><img class="compact" src="data:image/svg+xml;base64,${Buffer.from(compact.state).toString('base64')}" alt="Selected State class view"></div><div>${table(['Role','Our participant and responsibility'],[
    ['Context','SessionRequest holds state, derives status and delegates operations.'],['State','SessionState defines the shared operation/guard and holds its request.'],['ConcreteState','PendingState, AcceptedState and three terminal states supply phase behavior.'],['Client','SkillSwapService creates/uses the Context; it does not choose the next State.'],
  ])}${p('<strong>Example:</strong> Pending permits a tutor to accept before start. The State creates AcceptedState; the service then checks overlaps and saves. A conflict discards the temporary object and leaves the database PENDING.')}</div></div>`+
  `<div class="codegrid">${card('Context / delegation',stateContext)}${card('State / inherited guard',stateGuard)}${card('ConcreteState / Pending transition',statePending)}${card('Client / use the Context',stateClient,'Participant checks, overlap query and persistence surround this excerpt.')}</div>`+
  `<div class="evaluation"><strong>Decision and cost.</strong> Phase rules stay together and use polymorphism. Part 1 deliberately preferred the smaller conditional version; it remains reasonable. State adds classes and navigation. Adding a phase can also change mappings, transitions and the database constraint. <strong>Why not Strategy?</strong> These are lifecycle phases with legal transitions, not user-selected algorithms. <strong>Evidence:</strong> actual baseline vs State across 375 action attempts; pending-to-accepted-to-completed and restoration tests.</div>`,{kind:'patternpage'}));

const observerSubject=excerpt('app/public/dashboard-sessions.js','  publish(snapshot)','    for (const observer of this.observers)',1);
const observerObjects=excerpt('app/public/app.js','const sessionListObserver','const sessionSummaryObserver');
const observerSetup=excerpt('app/public/app.js','const sessionViews =','sessionViews.subscribe(sessionSummaryObserver)');
const observerPublish=excerpt('app/public/SkillSwapController.js','    this.view.renderDashboard(data);','    this.sessionViews.publish(data);');
summary.push(sheet(title('04','BEHAVIORAL PATTERN','Observer: one update, two reactions')+
  p('<strong>Before:</strong> dashboard drawing called both display functions directly. <strong>After:</strong> the Controller publishes a saved snapshot, and the Subject notifies two registered objects through update(snapshot).')+
  `<div class="pattern-top"><div><img class="compact" src="data:image/svg+xml;base64,${Buffer.from(compact.observer).toString('base64')}" alt="Selected Observer class and object view"></div><div>${table(['Role','Our participant and responsibility'],[
    ['Subject','DashboardSessions stores subscribers and calls update() on each.'],['Observer','The update(snapshot) method contract; no abstract Observer class.'],['ConcreteObserver','sessionListObserver and sessionSummaryObserver are object literals.'],['Client','app.js creates the Subject and registers the observer objects once.'],
  ])}${p('<strong>Application flow:</strong> the service computes totals; the Controller publishes the response after checking freshness; the observers ask the View to draw cards and supplied counts. These supporting responsibilities are not extra Observer roles.')}</div></div>`+
  `<div class="codegrid">${card('Subject / notify subscribers',observerSubject)}${card('Observer contract + ConcreteObservers',observerObjects)}${card('Client / startup registration',observerSetup)}${card('Integration / Controller triggers publication',observerPublish,'Before this, refreshDashboard fetches data and rejects stale responses.')}</div>`+
  `<div class="evaluation"><strong>Decision and cost.</strong> A new independent display can subscribe without editing notification logic. For only two fixed displays, direct calls were simpler. Execution is indirect and synchronous; one failing observer stops later ones. This is one-page coordination, not cross-browser push. <strong>Why not Command?</strong> We distribute an update to listeners; we do not represent queued/undoable actions. <strong>Evidence:</strong> browser request/accept/switch walkthrough checks cards, totals and pending badge; integration tests check summary isolation.</div>`,{kind:'patternpage'}));

const concreteSearch=excerpt('app/service.mjs','export class ListingSearch','export class SkillSwapService',-2);
const timingMethod=excerpt('app/timed-listing-search.mjs','  search(query, category)','      this.record(performance.now() - startedAt);',2);
const decoratorSetup=excerpt('app/server.mjs','  const listingSearch =','  const search =');
summary.push(sheet(title('05','STRUCTURAL PATTERN','Decorator: add optional search timing')+
  p('<strong>Before:</strong> '+code('const search = new ListingSearch(store);')+' <strong>After:</strong> optionally wrap that object. Both expose search(query, category); timing does not change filtering or make search faster.')+
  `<div class="pattern-top"><div><img class="compact" src="data:image/svg+xml;base64,${Buffer.from(compact.decorator).toString('base64')}" alt="Selected Decorator class view"></div><div>${table(['Role','Our participant and responsibility'],[
    ['Component','Shared search(query, category) contract, not a separate base class.'],['ConcreteComponent','ListingSearch validates filters and asks the store for active matches.'],['Decorator','TimedListingSearch holds wrapped and delegates the same operation.'],['ConcreteDecorator','The same class adds measurement; one wrapper combines these two roles.'],['Client','Server setup optionally wraps; the HTTP handler uses the configured search.'],
  ])}</div></div>`+
  `<div class="codegrid decoratorcode">${card('Component + ConcreteComponent',concreteSearch)}${card('Decorator + ConcreteDecorator / timed search',timingMethod)}${card('Client / choose the configured Component',decoratorSetup,'The handler calls search.search(query, category) in either configuration.')}</div>`+
  `<div class="evaluation"><strong>Decision and cost.</strong> Timing stays separate from search rules and can be disabled. One wrapper is extra navigation; an inline timer would use fewer lines. The recording callback must not throw or it could replace the search outcome. <strong>Why not Adapter or Proxy?</strong> We add measurement through the same operation, rather than translate an interface or control access. <strong>Evidence:</strong> timing on/off returns equal results and validation errors, with finite recorded durations. Full page latency and the 1,000-listing target remain unmeasured.</div>`,{kind:'patternpage'}));

const full=[];
full.push(sheet(title('01','PROJECT DESCRIPTION','SkillSwap: implemented design and scope')+
  p('A campus application for free, voluntary one-to-one peer learning. <strong>Dardanian Devs: Redon / Rinor / Granit / Leanda.</strong> Prepared for Professor Valon Raca, SWEN383.')+
  callout('The example journey','Arta searches active offers and requests a future session on Dren\'s JavaScript listing. Dren can accept or decline. Acceptance checks both students\' accepted bookings, including their teaching and learning roles. Both dashboards show the saved result; the tutor can record completion after the end.')+
  `<h2>What Part 2 carries forward</h2>${p('The original project remains skill offers, session proposals, booking decisions and history. A learner/tutor is a role within a session; there are no separate user subclasses. Archiving hides an offer while retaining existing requests. This report explains how the implementation changed the proposed structure, rather than presenting a different application.')}`+
  table(['Part 1 proposal','Current implementation and implication'],[
    ['Java/Spring, Thymeleaf, JPA, PostgreSQL','Plain browser JavaScript, Node built-in HTTP and SQLite. One local application and relational storage; no package installation needed to run.'],
    ['Accounts, registration, authenticated sessions','Three seeded students selected at the top of the page. Profiles are editable; login and impersonation protection are not implemented.'],
    ['Category entity / domain classes','Fixed category strings; student/listing data are stored records. SessionRequest is a runtime Context; State classes implement its lifecycle.'],
    ['Ordered participant-row locks in PostgreSQL','SQLite BEGIN IMMEDIATE encloses loading, checks and saving. This is a different concurrency mechanism, not equivalent API naming.'],
    ['Configured campus time zone','Dates are exchanged as ISO timestamps, stored as epoch milliseconds and displayed in the browser time zone, labeled on the request form.'],
  ])+
  `<h2>Boundaries and setup</h2>${p('No payments, credits, ratings, chat, built-in video, matching, group sessions or recurring bookings. Pending requests do not reserve time. Intervals are half-open: a session ending at 14:00 can be followed by one starting at 14:00.')}`+
  `<pre>cd app\nnode server.mjs\n# Open http://127.0.0.1:3000/ with Node.js 24 or newer.</pre>`+
  p('The server creates data/skillswap.db and seeds three students/four offers. Changes survive restart. Use the Node server, not VS Code Live Server. The normal application is bound to localhost.')+
  `<div class="disclosure"><strong>AI disclosure.</strong> OpenAI Codex assisted implementation, diagram refinement, tests, report drafting and presentation preparation. Individual contribution claims must reflect the real Git history. The team is responsible for the submitted work.</div>`,{full:true,label:'ILLUSTRATED COMPANION'}));

full.push(sheet(title('02','ARCHITECTURE AND EVALUATION','Clear responsibilities, explicit tradeoffs')+
  table(['Layer / module','Responsibility'],[
    ['app.js / Controller / View','Startup creates objects. Controller binds events and calls the API. View presents forms, offers, sessions and supplied totals.'],
    ['server.mjs','Named HTTP callback reads requests, routes actions and serializes results/errors. The browser/server boundary is HTTP transport.'],
    ['SkillSwapService','Validates fields and use cases, checks selected actors and ownership, coordinates persistence, and computes dashboard totals.'],
    ['SessionRequest / SessionState subclasses','Context delegates allowed actions and changes. Each phase supplies behavior and legal next States; saved labels restore objects.'],
    ['SkillSwapStore','Runs SQL queries and transactions; uses database foreign keys, status constraints and end-after-start checks.'],
  ])+
  `<h2>Original risks, implemented responses</h2>${table(['Part 1 risk','Implemented response','Cost or limit'],riskRows)}`+
  p('The service is a Service Layer and the store centralizes data access. We did not implement the proposed separate repository interfaces or an ORM Unit of Work. The applied GoF patterns are State, Observer and Decorator; they do not replace database conflict protection.')+
  `<h2>Principles and potential smells</h2>${principles}`+
  p('Mixed browser responsibilities were reduced by splitting coordination from display and moving totals to the service. Additional classes and Observer indirection are real costs. The service/store have several related responsibilities; their present size alone is not evidence of a God Object. Split further only when independent reasons to change emerge. A claim that the design is optimal would be stronger than this evidence supports.'),{full:true,label:'ARCHITECTURE AND EVALUATION'}));

full.push(sheet(title('03','UML REFINEMENT','What changed in every diagram')+
  p('Part 1\'s class diagram was a domain view. Its sequences also introduced two controllers, two services and three repositories that had no class boxes or operation declarations. The professor\'s feedback was therefore about consistency between structural and behavioral views.')+
  table(['Current view','Baseline','Change and reason'],diagrams.map(d=>[`${d.id} / ${d.title}`,d.old,d.change]))+
  callout('The rule now applied','Each modeled software receiving operation must exist in the code and appear in the main class view, directly or through inheritance. Actors, replies, conditions, transaction notes and references to other sequences are not new application methods.')+
  p('The check verifies 130 software calls across nine sequences and 60 distinct receiving operations. It checks names/membership, not argument types or execution order. We separately reviewed guards, callback setup, HTTP boundaries and check/save ordering. The original diagrams remain the Part 1 baseline; the proposals folder is an unadopted alternative, not this implementation.'),{full:true,label:'UML CHANGE INDEX'}));

for (const d of diagrams) {
  const path=`defense/uml/implementation/${d.file}.svg`, a=await asset(path);
  const width=Math.max(841.89,a.width*.68+64);
  full.push(sheet(title(d.id,'REFINED UML',d.title)+
    p(`<strong>Baseline:</strong> ${d.old}. <strong>Refinement:</strong> ${d.change}`)+
    await picture(path,d.title,'diagram')+
    `<div class="diagram-explanation"><h2>What changed and why</h2>${p(d.detail)}<h2>Read the flow</h2>${p(d.flow)}${callout('Important limit or rule',d.note)}<p class="source">Source: defense/uml/implementation/${d.file}.puml. Full-resolution SVG/PNG and the method index are alongside it.</p></div>`,{full:true,width,label:`IMPLEMENTATION UML / ${d.id}`}));
}

function guideSections(name) {
  const text=readFileSync(resolve(root,`defense/patterns/${name}.md`),'utf8');
  const split=text.split(/^## /m), map=new Map();
  for(const part of split.slice(1)){const i=part.indexOf('\n');map.set(part.slice(0,i).trim(),part.slice(i+1).trim());}
  return { intro:split[0].replace(/^# .*\n/,'').trim(), map };
}
async function guideHtml(text) {
  let html=marked.parse(text);
  const matches=[...html.matchAll(/<img src="([^"]+)" alt="([^"]*)"[^>]*>/g)];
  for(const match of matches){
    const path=resolve(root,'defense/patterns',match[1]);
    const buffer=readFileSync(path);
    html=html.replace(match[0],`<img class="role-image" src="data:image/png;base64,${buffer.toString('base64')}" alt="${match[2]}">`);
  }
  // Guides are in defense/patterns; report source is in defense.
  html=html.replace(/href="(?!https?:|#)([^"]+)"/g,(_,href)=>`href="${esc('patterns/'+href)}"`);
  return html;
}
for(const [index,name] of ['state','observer','decorator'].entries()) {
  const {intro,map}=guideSections(name), display=name[0].toUpperCase()+name.slice(1);
  const figure=await asset(`defense/images/${name}-class.svg`);
  const width=Math.max(841.89,figure.width*.64+64);
  const clsTitle=[...map.keys()].find(k=>k.startsWith('Our class'));
  full.push(sheet(title(`P${index+1}`,'PATTERN ROLES',`${display}: participants and design decision`)+
    await guideHtml(intro)+`<h2>Before and after</h2>`+await guideHtml(map.get('Before and after'))+
    `<h2>The roles in our implementation</h2>`+await guideHtml(map.get('Pattern roles'))+
    await picture(`defense/images/${name}-class.svg`,`${display} class view`,'diagram')+
    `<h2>How to read the class view</h2>`+await guideHtml(map.get(clsTitle).replace(/!\[[^\]]*\]\([^)]*\)/g,''))+
    `<h2>Why it fits, and what it costs</h2>`+await guideHtml(map.get('Why it fits, and what it costs')),
    {full:true,width,label:`${display.toUpperCase()} / ROLE CLASS VIEW`}));
  const roleSections=[...map.entries()].filter(([heading])=>/code$/.test(heading)||heading==='How the app triggers notification'||heading.startsWith('Supporting responsibility'));
  for(const [heading,body] of roleSections) {
    if(name==='state'&&heading==='ConcreteState code'){
      const split=body.indexOf('![Actual ConcreteState code: AcceptedState');
      if(split<0)throw new Error('Missing State code split.');
      for(const [suffix,part] of [['PendingState',body.slice(0,split)],['Accepted and terminal phases',body.slice(split)]]) {
        full.push(sheet(title(display.toUpperCase(),'CONCRETESTATE CODE',suffix)+await guideHtml(part),{full:true,label:'STATE / CONCRETESTATE'}));
      }
    }else full.push(sheet(title(display.toUpperCase(),'ROLE-BASED CODE',heading)+await guideHtml(body),{full:true,label:`${display.toUpperCase()} / CODE AND EXPLANATION`}));
  }
  const flow=[...map.entries()].find(([heading])=>heading.startsWith('Follow one'));
  full.push(sheet(title(display.toUpperCase(),'EVALUATION AND DEFENSE','Follow the calls and explain the choice')+
    `<h2>${esc(flow[0])}</h2>`+await guideHtml(flow[1])+
    `<h2>What to say in the defense</h2>`+await guideHtml(map.get('What I can say in the defense'))+
    `<h2>Alternatives and questions</h2>`+await guideHtml(map.get('Questions the professor may ask')),
    {full:true,label:`${display.toUpperCase()} / EVALUATION`}));
}

full.push(sheet(title('FINAL','VALIDATION AND REFERENCES','Evidence, limits and how to reproduce')+
  `<h2>Checks executed ${date}</h2>${validation}`+
  p('The four HTTP/SQLite integration tests cover participant/time guards, summaries, cross-role booking conflicts, timing transparency, listing/profile edits, archiving and persistence across restart. The two State tests compare the preserved baseline with the refactor and check phase restoration. The 375 action attempts are a finite test matrix, not proof over every input.')+
  p('The browser walkthrough covers student switching, search, request/accept/cancel, profile and offer forms, supplied summary rendering, mobile width, blocked storage and wrong-server guidance. It runs a temporary in-memory app, leaving the user\'s saved demonstration database unchanged.')+
  `<h2>Reproduce</h2><pre>cd app\nnode --test\nnode tools/check-uml.mjs\nnode server.mjs</pre>`+
  p('Saved outputs: defense/test-results.txt, uml-check-results.txt and browser-check-results.txt. Browser automation is optional report tooling; the application itself needs only Node.js 24+. Completion boundaries are exercised with a controlled clock in automated tests.')+
  `<h2>Limits we do not claim to have solved</h2>${p('Demo identity is not authentication. Observer has no cross-browser push. Timing does not establish the Part 1 full-page target on 1,000 listings. The concurrency test covers competing HTTP actions on one local server; multi-process contention and production load are not established. No fault-injected save-failure test or formal accessibility audit is claimed.')}`+
  `<h2>Sources and deliverable map</h2><ol><li>Raca, Valon. SWEN383 W1: Course Intro and Good Design, slides 6 and 9-11. Part 2 requirements, repository submission, AI disclosure and defense.</li><li>Dardanian Devs. SWEN383 Project Part 1, 13 October 2026. Baseline report and UML in docs/.</li><li>Raca. W7 Structural Patterns I, slides 17-22: Decorator participants, class diagram and code.</li><li>Raca. W10 Behavioral Patterns I, slides 8-12: Observer roles, class diagram and code.</li><li>Raca. W11 Behavioral Patterns II, slides 16-22: State roles, class diagram, code and tradeoffs.</li><li>Project source, tests and diagrams: <a href="${repo}">${repo}</a>. defense/pattern-evidence.md and defense/uml/implementation contain the detailed evidence.</li></ol>`+
  callout('Submission package','The five-page report is the concise version matching the course-slide length. This expanded illustrated companion preserves readable diagrams, all role-based code images and explanations. Code remains runnable source in the repository; screenshots are supporting evidence, not a replacement.'),{full:true,label:'VALIDATION AND REFERENCES'}));

const style=`
*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#e4edf1;color:#183648;font:10.4pt/1.3 'Segoe UI',Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;background:white;border-top:5pt solid #007f8b;margin:18pt auto;padding:20pt 30pt 30pt;break-after:page;box-shadow:0 2pt 12pt #17354522;overflow:visible}.page:last-child{break-after:auto}header{display:flex;justify-content:space-between;align-items:center;font-size:8pt;color:#486477;margin-bottom:13pt}header strong{color:#007f8b;font-size:9pt}header span{text-align:right}.eyebrow{font-weight:700;letter-spacing:.6pt;color:#007f8b;font-size:9pt;margin:0 0 5pt}h1{font-size:23pt;line-height:1.1;margin:0 0 10pt;color:#173545;letter-spacing:-.3pt}h2{font-size:12pt;line-height:1.2;color:#007f8b;margin:10pt 0 5pt}h3{font-size:10pt;line-height:1.2;margin:0 0 3pt}p{margin:5pt 0 8pt}a{color:#007582;text-decoration:underline;text-underline-offset:2pt}code{font: .94em Consolas,monospace;background:#edf4f6;padding:0 2pt}pre{font:8.8pt/1.15 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;margin:0;padding:6pt;background:#f0f5f7;border-left:2pt solid #007f8b}pre code{background:none;padding:0}table{border-collapse:collapse;width:100%;font-size:9.5pt;line-height:1.22;margin:4pt 0 7pt}th{background:#173545;color:white;text-align:left;font-weight:700}th,td{padding:5pt 6pt;border:1px solid #cedde5;vertical-align:top}tbody tr:nth-child(even){background:#f2f7fa}.columns{display:grid;grid-template-columns:1fr 1fr;gap:16pt}.columns h2{margin-top:5pt}aside{background:#eaf5f7;border-left:3pt solid #007f8b;padding:8pt 10pt;margin:8pt 0}aside strong{color:#007582}aside p{margin:3pt 0 0}.disclosure,.references{font-size:8.5pt;color:#496576;border-top:1px solid #cedde5;padding-top:6pt;margin-top:7pt}.source{font-size:8pt;color:#526d7e;margin-bottom:3pt}.codegrid{display:grid;grid-template-columns:1fr 1fr;gap:7pt 12pt;margin:5pt 0 8pt}.codecard{min-width:0;border:1px solid #cfdee5;border-radius:3pt;padding:6pt}.codecard h3{color:#173545}.codecard pre{padding:4pt}.explain{font-size:8.5pt;color:#526b7b;margin-top:4pt}.pattern-top{display:grid;grid-template-columns:1fr 1fr;gap:14pt;align-items:start}.compact{width:100%;height:176pt;object-fit:contain}.pattern-top table{font-size:9pt;line-height:1.17}.pattern-top th,.pattern-top td{padding:4pt 5pt}.pattern-top p{font-size:9.1pt}.evaluation{font-size:9.2pt;line-height:1.25;border-left:3pt solid #007f8b;background:#edf5f7;padding:7pt 9pt}.patternpage h1{font-size:22pt}.patternpage main>p{font-size:10pt}.diagram-index{font-size:8.9pt;line-height:1.16}.diagram-index th,.diagram-index td{padding:4pt 5pt}.diagram-index td:first-child{width:28%}.diagram-index td:nth-child(2){width:18%}.validation{font-size:8.8pt;line-height:1.2}.summarypage{height:595.28pt}.summarypage footer{position:absolute;bottom:15pt;left:30pt;right:30pt}.summarypage header{margin-bottom:10pt}.summarypage .columns p{font-size:9.5pt}.summarypage .columns table{font-size:9pt}.summarypage .references{font-size:8pt}.summarypage .disclosure{font-size:8pt}
footer{display:flex;justify-content:space-between;border-top:1px solid #ccdce3;color:#526e7e;font-size:8pt;padding-top:7pt;margin-top:20pt}.fullpage{min-height:595.28pt;font-size:12pt;line-height:1.45}.fullpage h1{font-size:28pt}.fullpage h2{font-size:15pt;margin-top:18pt}.fullpage h3{font-size:13pt}.fullpage table{font-size:11pt;line-height:1.35}.fullpage th,.fullpage td{padding:8pt}.fullpage pre{font-size:11pt;line-height:1.35;padding:10pt}.fullpage .source{font-size:9.5pt}.fullpage .disclosure{font-size:10pt}.fullpage .diagram{display:block;width:100%;height:auto;margin:16pt 0;border:1px solid #d7e3e9}.fullpage .role-image{display:block;width:100%;height:auto;margin:14pt 0}.fullpage .diagram-explanation{max-width:1150pt}.fullpage .diagram-explanation p{margin-bottom:10pt}.fullpage li{margin:6pt 0}.fullpage footer{margin-top:24pt}
@page{margin:0;size:A4 landscape}@media print{body{background:white}.page{margin:0;box-shadow:none}a{color:#007582}header,footer{break-inside:avoid}}
.summarypage .compact{height:150pt}.decoratorcode .codecard:last-child{grid-column:1 / -1}.summarypage .diagram-index{margin-bottom:2pt}
.summarypage header{margin-bottom:6pt}.summarypage h1{margin-bottom:6pt}.summarypage .evaluation{padding-top:6pt;padding-bottom:6pt}
`;
function documentHtml(pages,label){return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SkillSwap - ${label}</title><style>${style}</style></head><body>${pages.join('\n')}</body></html>`;}
const summaryPath=resolve(here,'report.html'),fullPath=resolve(here,'illustrated-report.html');
writeFileSync(summaryPath,documentHtml(summary,'Part 2 concise report'));
writeFileSync(fullPath,documentHtml(full,'Part 2 full illustrated report'));

const executablePath=option('--chrome')||(['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync));
const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
try{
  for(const [html,pdfName,isFull] of [[summaryPath,'SWEN383_P2_DardanianDevs.pdf',false],[fullPath,'SWEN383_P2_DardanianDevs_Illustrated.pdf',true]]){
    const page=await browser.newPage({viewport:{width:1300,height:1000}});
    await page.goto(pathToFileURL(html).href);
    await page.locator('img').evaluateAll(async imgs=>{await Promise.all(imgs.map(img=>img.decode()));});
    await page.evaluate(()=>document.fonts.ready);
    const checks=await page.evaluate(({isFull})=>{
      const pages=[...document.querySelectorAll('.page')];
      const rules=[];
      return pages.map((node,i)=>{
        node.querySelector('.page-number').textContent=String(i+1).padStart(2,'0')+' / '+pages.length;
        let height;
        if(isFull){height=Math.ceil(node.getBoundingClientRect().height*.75)+2;node.style.height=height+'pt';node.style.page='full'+i;rules.push(`@page full${i}{size:${node.dataset.width}pt ${height}pt;margin:0}`);}
        const main=node.querySelector('main').getBoundingClientRect(),footer=node.querySelector('footer').getBoundingClientRect(),rect=node.getBoundingClientRect();
        const result={page:i+1,widthPt:Number(node.dataset.width),heightPt:height||595.28,contentBottom:main.bottom-rect.top,footerTop:footer.top-rect.top,overflow:main.bottom>footer.top-5};
        if(i===pages.length-1&&rules.length){const style=document.createElement('style');style.textContent=rules.join('\n');document.head.append(style);}
        return result;
      });
    },{isFull});
    const overflow=checks.filter(c=>c.overflow);
    writeFileSync(resolve(here,isFull?'illustrated-layout-check.json':'layout-check.json'),JSON.stringify(checks,null,2));
    if(overflow.length)throw new Error(`${pdfName}: content overlaps footer on pages ${overflow.map(c=>c.page).join(', ')}`);
    // Persist page dimensions and numbering so the editable HTML matches the PDF.
    writeFileSync(html,await page.content());
    const pdfPath=resolve(root,'defense/reports',pdfName);
    await page.pdf({path:pdfPath,preferCSSPageSize:true,printBackground:true,tagged:true,outline:true});
    if (resolve(output,pdfName) !== pdfPath) copyFileSync(pdfPath,resolve(output,pdfName));
    console.log(`${pdfName}: ${checks.length} designed pages; no content/footer overlap.`);
    await page.close();
  }
}finally{await browser.close();}
writeFileSync(resolve(here,'report-diagram-index.json'),JSON.stringify(diagrams,null,2));
