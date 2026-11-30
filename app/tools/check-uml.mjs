import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { SkillSwapController } from '../public/SkillSwapController.js';
import { SkillSwapView } from '../public/SkillSwapView.js';
import { DashboardSessions } from '../public/dashboard-sessions.js';
import { ListingSearch, SkillSwapService } from '../service.mjs';
import { SkillSwapStore } from '../store.mjs';
import { TimedListingSearch } from '../timed-listing-search.mjs';
import { SessionRequest } from '../session-request.mjs';
import { SessionState, PendingState, AcceptedState, DeclinedState, CancelledState, CompletedState } from '../session-states.mjs';

const folder = new URL('../../defense/uml/implementation/', import.meta.url);
const source = filename => readFileSync(new URL(`../${filename}`, import.meta.url), 'utf8');
const main = readFileSync(new URL('10-main-class.puml', folder), 'utf8');
const catalog = new Map();

function register(Class, filename) {
  const operations = new Set(['constructor']);
  let prototype = Class.prototype;
  while (prototype && prototype !== Object.prototype) {
    for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(prototype))) {
      if (typeof descriptor.value === 'function') operations.add(name);
    }
    prototype = Object.getPrototypeOf(prototype);
  }
  catalog.set(Class.name, { operations, filename });
}

for (const [Class, filename] of [
  [SkillSwapController, 'public/SkillSwapController.js'], [SkillSwapView, 'public/SkillSwapView.js'],
  [DashboardSessions, 'public/dashboard-sessions.js'], [ListingSearch, 'service.mjs'],
  [SkillSwapService, 'service.mjs'], [SkillSwapStore, 'store.mjs'],
  [TimedListingSearch, 'timed-listing-search.mjs'], [SessionRequest, 'session-request.mjs'],
  [SessionState, 'session-states.mjs'], [PendingState, 'session-states.mjs'],
  [AcceptedState, 'session-states.mjs'], [DeclinedState, 'session-states.mjs'],
  [CancelledState, 'session-states.mjs'], [CompletedState, 'session-states.mjs'],
]) register(Class, filename);

assert.match(source('public/SkillSwapController.js'), /this\.saveEditor\s*=\s*async\s+form\s*=>/);
catalog.get('SkillSwapController').operations.add('saveEditor');
const serverFunctions = ['createSkillSwapServer', 'handleRequest', 'readForm', 'json'];
for (const name of serverFunctions) assert.match(source('server.mjs'), new RegExp(`function\\s+${name}\\(`));
catalog.set('ServerModule', { filename: 'server.mjs', operations: new Set(serverFunctions) });
for (const name of ['sessionListObserver', 'sessionSummaryObserver']) {
  assert.match(source('public/app.js'), new RegExp(`const ${name} = \\{ update: snapshot =>`));
}
for (const name of ['ObserverContract', 'ListObserver', 'SummaryObserver']) {
  catalog.set(name, { filename: 'public/app.js', operations: new Set(['update']) });
}
catalog.set('SearchContract', { filename: 'service.mjs', operations: new Set(['search']) });

// Check the class view against actual prototypes, inherited methods, and named callbacks.
const drawn = new Map();
let current;
for (const line of main.split(/\r?\n/)) {
  const declaration = line.match(/^\s*(?:abstract\s+)?(?:class|interface)\s+(?:"[^"]+"\s+as\s+)?(\w+).*?\{?$/);
  if (declaration) {
    current = declaration[1];
    drawn.set(current, new Set());
  } else if (line.trim() === '}') current = undefined;
  const operation = line.match(/^\s*\+\s*(\w+)\(/);
  if (current && operation) {
    const actual = catalog.get(current);
    assert.ok(actual?.operations.has(operation[1]), `Main class view: ${current}.${operation[1]} is not implemented.`);
    drawn.get(current).add(operation[1]);
  }
}
const parents = new Map([...main.matchAll(/^(\w+)\s*<\|--\s*(\w+)/gm)].map(match => [match[2], match[1]]));
function drawnOperation(className, method) {
  return drawn.get(className)?.has(method) || (parents.has(className) && drawnOperation(parents.get(className), method));
}

let calls = 0;
let diagrams = 0;
const entries = [];
for (const filename of readdirSync(folder).filter(name => /^0\d-.*\.puml$/.test(name)).sort()) {
  diagrams++;
  const uml = readFileSync(new URL(filename, folder), 'utf8');
  const participants = new Map();
  for (const match of uml.matchAll(/^participant\s+"([^"]+)"\s+as\s+(\w+)/gm)) {
    const className = match[1].includes(' : ') ? match[1].split(' : ').at(-1) : 'ServerModule';
    assert.ok(catalog.has(className), `${filename}: unknown software participant ${className}.`);
    participants.set(match[2], className);
  }
  for (const match of uml.matchAll(/^[ \t]*(?:\w+|\[)\s*->\s*(\w+)\s*:\s*(.+)$/gm)) {
    const className = participants.get(match[1]);
    if (!className) continue; // Human actors and return messages are not method contracts.
    const create = match[2].startsWith('<<create>>');
    const call = match[2].match(/^(?:<<create>>\s*)?(\w+)\(/);
    assert.ok(call, `${filename}: software message needs an operation: ${match[2]}`);
    const method = create ? 'constructor' : call[1];
    if (create) assert.equal(call[1], className, `${filename}: wrong constructor receiver.`);
    assert.ok(catalog.get(className).operations.has(method), `${filename}: ${className}.${method} is missing from source.`);
    assert.ok(drawnOperation(className, method), `${filename}: ${className}.${method} is missing from the main class view.`);
    calls++;
    entries.push([filename, className, method, catalog.get(className).filename]);
  }
}

const unique = [...new Map(entries.map(entry => [`${entry[1]}.${entry[2]}`, entry])).values()];
const report = '# Sequence-to-code method index\n\n'
  + `Checked ${calls} software call arrows across ${diagrams} sequence diagrams against the current code and main class view.\n\n`
  + 'The checker verifies names and membership, not execution order or complete correctness. Order, guards, transactions, and HTTP boundaries are reviewed against the code separately.\n\n'
  + '| Receiving type/module | Operation | Source | Example sequence |\n| --- | --- | --- | --- |\n'
  + unique.map(([diagram, type, method, filename]) => `| ${type} | \`${method}()\` | [${filename}](../../../app/${filename}) | [${diagram}](${diagram}) |`).join('\n') + '\n';
writeFileSync(new URL('method-index.md', folder), report);
console.log(`UML check passed: ${calls} software calls, ${diagrams} sequences, ${unique.length} distinct receiver operations.`);
