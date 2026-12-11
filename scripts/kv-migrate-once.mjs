/**
 * Apply a one-time content migration to a site's KV namespace.
 *
 * Some changes to a site are content, not code: a new owner's name and
 * phone numbers, a price per km, a handful of new tours. The site reads
 * those from KV, and KV wins over the JSON bundled in the build — so a
 * deploy alone never shows them. This applies them once, after the deploy,
 * and records that it did:
 *
 *   MIGRATION_FILE      path to a JSON file { id, steps: [...] }
 *   KV_NAMESPACE_TITLE  (or DEST_KV_TITLE) the site's own namespace
 *   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
 *   DRY_RUN=true        read and report, write nothing
 *
 * The marker key `migration:<id>` is written last. While it exists the
 * migration is skipped, so anything the operator changes in the admin
 * afterwards stays as they left it — a redeploy never puts it back.
 *
 * Each step names a key and a list of operations on its value:
 *
 *   { "op": "merge", "path": "modifiers", "value": { ... } }
 *       deep-merge an object over the value at path ("" is the whole value)
 *   { "op": "mapArray", "path": "vehicleTypes", "by": "key",
 *     "set": { ... }, "items": { "<by value>": { ... } } }
 *       deep-merge `set` over every element, then items[element[by]] over it
 *   { "op": "appendMissing", "path": "", "by": "title", "items": [ ... ] }
 *       append each item whose `by` value is not in the array yet
 *
 * A value stored as { record: ... } is changed inside its record and written
 * back the same way. A key that is not stored is left alone (the site then
 * uses its bundled JSON, which ships with the same change).
 */
import { readFileSync } from 'node:fs';

const API = 'https://api.cloudflare.com/client/v4';
const token = (process.env.CLOUDFLARE_API_TOKEN || '').trim();
const account = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
const title = process.env.DEST_KV_TITLE || process.env.KV_NAMESPACE_TITLE;
const file = process.env.MIGRATION_FILE;
const dryRun = process.env.DRY_RUN === 'true';
const log = (message) => console.log(`[kv-migrate] ${message}`);

const cf = (path, init = {}) =>
  fetch(`${API}/accounts/${account}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, ...(init.headers || {}) } });

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

const deepMerge = (base, patch) => {
  if (!isObject(base) || !isObject(patch)) return patch;
  const out = { ...base };
  for (const [key, value] of Object.entries(patch)) out[key] = isObject(value) && isObject(base[key]) ? deepMerge(base[key], value) : value;
  return out;
};

const getAt = (value, path) => (path ? path.split('.').reduce((node, key) => (node == null ? node : node[key]), value) : value);

const setAt = (value, path, next) => {
  if (!path) return next;
  const [head, ...rest] = path.split('.');
  const container = isObject(value) ? value : {};
  return { ...container, [head]: setAt(container[head], rest.join('.'), next) };
};

const apply = (value, op) => {
  const target = getAt(value, op.path || '');
  switch (op.op) {
    case 'merge':
      return { value: setAt(value, op.path || '', deepMerge(isObject(target) ? target : {}, op.value)), note: `merged ${Object.keys(op.value).join(', ')}` };
    case 'mapArray': {
      if (!Array.isArray(target)) return { value, note: `${op.path || '(root)'} is not a list — skipped` };
      const mapped = target.map((item) => {
        let next = op.set ? deepMerge(item, op.set) : item;
        const extra = op.items?.[item?.[op.by]];
        if (extra) next = deepMerge(next, extra);
        return next;
      });
      return { value: setAt(value, op.path || '', mapped), note: `updated ${mapped.length} item(s)` };
    }
    case 'appendMissing': {
      if (!Array.isArray(target)) return { value, note: `${op.path || '(root)'} is not a list — skipped` };
      const present = new Set(target.map((item) => String(item?.[op.by] ?? '').trim().toLowerCase()));
      const added = op.items.filter((item) => !present.has(String(item?.[op.by] ?? '').trim().toLowerCase()));
      return { value: setAt(value, op.path || '', [...target, ...added]), note: `appended ${added.length} of ${op.items.length}` };
    }
    default:
      throw new Error(`unknown op ${op.op}`);
  }
};

const main = async () => {
  if (!file) throw new Error('MIGRATION_FILE is required');
  if (!token || !account || !title) throw new Error('CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID and KV_NAMESPACE_TITLE are required');
  const migration = JSON.parse(readFileSync(file, 'utf8'));
  if (!migration.id || !Array.isArray(migration.steps)) throw new Error(`${file} needs an id and steps`);

  let namespace = null;
  for (let page = 1; !namespace; page += 1) {
    const body = await (await cf(`/storage/kv/namespaces?per_page=100&page=${page}`)).json();
    if (!body.success) throw new Error(JSON.stringify(body.errors));
    namespace = body.result.find((ns) => ns.title === title) ?? null;
    if (body.result.length < 100) break;
  }
  if (!namespace) throw new Error(`no namespace titled ${title}`);
  const valuePath = (key) => `/storage/kv/namespaces/${namespace.id}/values/${encodeURIComponent(key)}`;

  const marker = `migration:${migration.id}`;
  const done = await cf(valuePath(marker));
  if (done.ok) {
    log(`${migration.id} already applied (${await done.text()}) — nothing to do`);
    return;
  }
  if (done.status !== 404) throw new Error(`reading ${marker}: HTTP ${done.status}`);

  const put = async (key, value) => {
    if (dryRun) return;
    const form = new FormData();
    form.append('value', typeof value === 'string' ? value : JSON.stringify(value));
    form.append('metadata', '{}');
    const body = await (await cf(valuePath(key), { method: 'PUT', body: form })).json();
    if (!body.success) throw new Error(`writing ${key}: ${JSON.stringify(body.errors)}`);
  };

  // Read everything first: a key that cannot be read stops the run before anything is written.
  const loaded = [];
  for (const step of migration.steps) {
    const response = await cf(valuePath(step.key));
    if (response.status === 404) {
      log(`${step.key}: not stored — left to the bundled data`);
      continue;
    }
    if (!response.ok) throw new Error(`reading ${step.key}: HTTP ${response.status}`);
    const text = await response.text();
    let stored;
    try {
      stored = JSON.parse(text);
    } catch {
      throw new Error(`${step.key} is not JSON — refusing to touch it`);
    }
    loaded.push({ step, stored });
  }

  for (const { step, stored } of loaded) {
    const wrapped = isObject(stored) && 'record' in stored;
    let value = wrapped ? stored.record : stored;
    for (const op of step.ops) {
      const result = apply(value, op);
      value = result.value;
      log(`${step.key}: ${op.op} ${op.path || '(root)'} — ${result.note}`);
    }
    await put(step.key, wrapped ? { ...stored, record: value } : value);
  }

  await put(marker, JSON.stringify({ appliedAt: new Date().toISOString(), commit: process.env.BUILD_COMMIT || null }));
  log(dryRun ? `${migration.id}: dry run, nothing written` : `${migration.id}: applied`);
};

main().catch((error) => {
  console.error(`[kv-migrate] ${error.message}`);
  process.exit(1);
});
