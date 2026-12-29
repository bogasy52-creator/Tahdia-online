import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('33.58.0 لوحة المدير: the overview loads visits, play stats and store movement instead of staying on «—»', () => {
  const ops = read('public/assets/js/admin-operations.js');
  assert.ok(ops.includes("(panel?[panel]:['daily','visits','sales']).filter(shown)"), 'the overview asks for its reports');
  assert.ok(ops.includes("panel=tabs.includes(e.detail)?e.detail:'';offsets.visits=offsets.sales=0;load();"), 'every tab change loads what is on screen');
  assert.ok(ops.includes('setTimeout(load,0);'), 'the first opening loads too');
  assert.ok(!/[^.s]offset=/.test(ops.replace(/offsets/g, '')), 'each list keeps its own page');
  assert.ok(ops.includes("'دخلوا '+data.total") && ops.includes("' · طلعوا '+data.left"));
  assert.ok(ops.includes("' · صُرف '+sums.coins+' عملة'"));
  const workspace = read('public/assets/js/admin-workspace.js');
  assert.ok(workspace.includes("['store','stability'].includes(section.dataset.adminSection)"), 'the visit log shows on the overview');
  const html = read('public/admin.html');
  const order = [...html.matchAll(/data-admin-section="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(order.slice(0, 3), ['overview', 'live', 'visits'], 'who is here, then who came and left');
});

test('33.58.0 the reports count who left and what the store took in', async () => {
  const presence = read('src/presence/presence-registry.js');
  assert.ok(presence.includes('const left=rows.filter(v=>v.end).length;') && presence.includes('total:rows.length,left,online:rows.length-left'));
  const ledger = read('src/diagnostics/store-ledger.js');
  assert.ok(ledger.includes('const sums={coins:0,sar:0,refunded:0};') && ledger.includes('total:data.length,sums,'));
  assert.ok(['33.58.0', '33.59.0', '33.59.2', '33.59.3', '33.59.4', '33.59.5', '33.59.6', '33.59.7', '33.59.8', '33.59.9', '33.59.10', '33.59.11', '33.59.12', '33.59.13', '33.59.14', '33.59.15', '33.59.16', '33.59.17', '33.59.18', '33.59.20', '33.59.21', '33.59.22', '33.59.23', '33.59.27', '33.59.28', '33.59.29', '33.59.30', '33.59.31', '33.59.32', '33.59.33', '33.59.34', '33.59.35', '33.59.36', '33.59.37', '33.59.38', '33.59.39', '33.59.40','33.59.41'].includes(JSON.parse(read('package.json')).version));
});
