import { validCallback } from './callback.mjs';
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const stage = z.enum(['sandbox', 'production']);
const clientAction = z.strictObject({ id, stage });
const callback = sandbox => z.string().max(512).refine(value => validCallback(value, sandbox));
const fail = (c, error, status) => c.json({ error }, status);
const ok = (c, result = {}) => c.json({ ok: true, ...result });
const app = new OpenAPIHono({ defaultHook: (result, c) => {
  if (!result.success) return fail(c, 'invalid', 400);
} });
app.onError((error, c) => error.status === 400 ? fail(c, 'invalid', 400) : fail(c, 'unavailable', 503));
app.notFound(c => fail(c, 'not_found', 404));
app.use('/manage/*', async (c, next) => {
  c.header('Cache-Control', 'no-store');
  if (!c.env.session && !(c.req.method === 'GET' && c.req.path === '/manage/session')) return fail(c, 'unauthorized', 401);
  if (c.req.method === 'POST' && c.req.header('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return fail(c, 'invalid', 415);
  }
  return next();
});

function action(name, schema, handle) {
  app.openapi(createRoute({
    method: 'post', path: '/manage/' + name,
    request: { body: { required: true, content: { 'application/json': { schema } } } },
    responses: { 200: { description: 'Operation completed' } },
  }), c => handle(c, c.req.valid('json')));
}

async function newKey(stage) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const hex = data => Array.from(data, b => b.toString(16).padStart(2, '0')).join('');
  const key = 'dt_' + stage + '_' + hex(bytes);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return { key, hash: hex(new Uint8Array(digest)) };
}

function pendingConsent(db, subject, id) {
  return db.prepare(`SELECT t.id, a.name, c.stage, c.callback FROM consents t
    JOIN clients c ON c.client_id=t.client_id JOIN apps a ON a.id=c.app_id
    WHERE t.id=? AND t.subject=? AND t.expires>unixepoch() AND c.enabled=1
      AND (c.stage='production' OR a.owner=t.subject OR EXISTS (
        SELECT 1 FROM sandbox_testers WHERE app_id=a.id AND subject=t.subject
      ))`).bind(id, subject).first();
}

app.openapi(createRoute({
  method: 'get', path: '/manage/session', request: { query: z.strictObject({ consent: id.optional() }) },
  responses: { 200: { description: 'Current developer session and visible clients' } },
}), async c => {
  const { env, session } = c.env;
  if (!session) return c.json({ user: null });
  const { subject, alias } = session;
  const { consent } = c.req.valid('query');
  const owned = await env.DB.prepare(`SELECT a.id, a.name, a.stage, a.purpose,
    (SELECT json_group_array(username ORDER BY username) FROM sandbox_testers WHERE app_id=a.id) AS testers,
    s.client_id AS sid, s.callback AS scb, s.enabled AS se, s.key_hash IS NOT NULL AS sk,
    p.client_id AS pid, p.callback AS pcb, p.enabled AS pe, p.key_hash IS NOT NULL AS pk
    FROM apps a JOIN clients s ON s.app_id=a.id AND s.stage='sandbox'
    LEFT JOIN clients p ON p.app_id=a.id AND p.stage='production'
    WHERE a.owner=? ORDER BY a.created DESC, a.id`).bind(subject).all();
  const apps = owned.results.map(({ id, name, stage, purpose, testers, sid, scb, se, sk, pid, pcb, pe, pk }) => ({
    id, name, stage, purpose: purpose ?? '', testers: JSON.parse(testers),
    sandbox: { clientId: sid, callback: scb, enabled: Boolean(se), hasKey: Boolean(sk) },
    production: pcb ? { clientId: pid, callback: pcb, enabled: Boolean(pe), hasKey: Boolean(pk) } : null,
  }));
  return c.json({ user: { alias }, apps, organizations: session.organizations ?? [],
    consent: consent ? await pendingConsent(env.DB, subject, consent) : null });
});

action('tester', z.strictObject({
  id, username: z.string().regex(/^[a-z][a-z0-9_]{2,23}$/), add: z.boolean(),
}), async (c, {id,username,add}) => {
  const { env, session } = c.env;
  const { DB } = env;
  if (!add) {
    const [removed] = await DB.batch([
      DB.prepare(`DELETE FROM sandbox_testers WHERE app_id=? AND username=?
        AND EXISTS(SELECT 1 FROM apps WHERE id=? AND owner=?)`).bind(id,username,id,session.subject),
      DB.prepare(`DELETE FROM consents WHERE client_id IN
        (SELECT client_id FROM clients c JOIN apps a ON a.id=c.app_id WHERE a.id=? AND a.owner=? AND c.stage='sandbox')
        AND subject NOT IN (SELECT subject FROM sandbox_testers WHERE app_id=?) AND subject<>?`)
        .bind(id,session.subject,id,session.subject),
    ]);
    return removed.meta.changes ? ok(c) : fail(c,'not_found',404);
  }
  const owner = await DB.prepare(`SELECT 1 FROM apps a JOIN clients c ON c.app_id=a.id
    WHERE a.id=? AND a.owner=? AND c.stage='sandbox' AND c.enabled=1`).bind(id,session.subject).first();
  if (!owner) return fail(c,'not_found',404);
  const subject = await env.ISSUER.developersTester({subject:session.subject,grantId:session.grantId,username});
  if (!subject) return fail(c,'not_found',404);
  if (subject === session.subject) return fail(c,'conflict',409);
  const inserted = await DB.prepare(`INSERT INTO sandbox_testers(app_id,subject,username,membership)
    SELECT a.id,?,?,? FROM apps a JOIN clients c ON c.app_id=a.id
    WHERE a.id=? AND a.owner=? AND c.stage='sandbox' AND c.enabled=1
    ON CONFLICT DO NOTHING`).bind(subject,username,crypto.randomUUID(),id,session.subject).run();
  return inserted.meta.changes ? ok(c) : fail(c,'conflict',409);
});

action('create', z.strictObject({ name: z.string().trim().min(2).max(60), callback: callback(true) }),
  async (c, { name, callback }) => {
    const { env, session, oauth } = c.env;
    const db = env.DB;
    const id = crypto.randomUUID();
    // Reserve capacity before asking the OAuth provider to create a client.
    const [, reserved] = await db.batch([
      db.prepare(`DELETE FROM apps WHERE owner=? AND stage='sandbox' AND created<unixepoch()-300
        AND NOT EXISTS (SELECT 1 FROM clients WHERE app_id=apps.id)`).bind(session.subject),
      db.prepare(`INSERT INTO apps (id,owner,name,stage,purpose)
        SELECT ?,?,?,'sandbox','' WHERE (SELECT COUNT(*) FROM apps WHERE owner=?)<20`)
        .bind(id, session.subject, name, session.subject),
    ]);
    if (!reserved.meta.changes) return fail(c, 'limit', 409);
    try {
      const { key, hash } = await newKey('sandbox');
      const clientId = await oauth.createClient(env, 'sandbox', name, callback);
      if (!clientId) throw new Error('Client unavailable');
      await db.prepare(`INSERT INTO clients (app_id,stage,client_id,callback,enabled,key_hash)
        VALUES (?,'sandbox',?,?,1,?)`).bind(id, clientId, callback, hash).run();
      return ok(c, { key });
    } catch (error) {
      await db.prepare('DELETE FROM apps WHERE id=? AND NOT EXISTS (SELECT 1 FROM clients WHERE app_id=?)')
        .bind(id, id).run();
      throw error;
    }
  });

action('request', z.strictObject({ id, callback: callback(false), purpose: z.string().trim().min(10).max(500) }),
  async (c, { id, callback, purpose }) => {
    const { env: { DB }, session } = c.env;
    const [, request] = await DB.batch([
      DB.prepare(`INSERT INTO clients (app_id,stage,callback,enabled)
        SELECT a.id,'production',?,0 FROM apps a JOIN clients s ON s.app_id=a.id AND s.stage='sandbox'
        WHERE a.id=? AND a.owner=? AND a.stage IN ('sandbox','rejected') AND s.enabled=1
        ON CONFLICT(app_id,stage) DO UPDATE SET callback=excluded.callback
        WHERE clients.client_id IS NULL AND clients.review_lock IS NULL`).bind(callback, id, session.subject),
      DB.prepare(`UPDATE apps SET stage='pending', purpose=?, revision=? WHERE id=? AND owner=?
        AND stage IN ('sandbox','rejected')
        AND EXISTS (SELECT 1 FROM clients WHERE app_id=apps.id AND stage='sandbox' AND enabled=1)
        AND EXISTS (SELECT 1 FROM clients WHERE app_id=apps.id AND stage='production'
          AND callback=? AND client_id IS NULL AND review_lock IS NULL)`).bind(purpose, crypto.randomUUID(), id, session.subject, callback),
    ]);
    return request.meta.changes ? ok(c) : fail(c, 'conflict', 409);
  });

// Called only through the private backoffice binding. Never expose the inventory to a portal session.
export async function inventory({ DB }, page = 1) {
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(page * 25)) throw new RangeError('Invalid page');
  const [count, rows] = await DB.batch([
    DB.prepare("SELECT COUNT(*) AS total FROM clients WHERE stage='sandbox'"),
    DB.prepare(`SELECT a.id, a.name, a.stage, a.purpose, a.revision,
      s.client_id AS sandboxId, s.callback AS sandboxCallback, s.enabled AS sandboxEnabled,
      p.client_id AS clientId, p.callback, p.enabled AS productionEnabled
      FROM apps a JOIN clients s ON s.app_id=a.id AND s.stage='sandbox'
      LEFT JOIN clients p ON p.app_id=a.id AND p.stage='production'
      ORDER BY (a.stage='pending') DESC, a.created DESC, a.id LIMIT 25 OFFSET ?`).bind((page - 1) * 25),
  ]);
  return { total: count.results[0].total, apps: rows.results.map(row => ({
    ...row, sandboxEnabled: Boolean(row.sandboxEnabled), productionEnabled: Boolean(row.productionEnabled),
  })) };
}

const decisionInput = z.strictObject({ id, approve: z.boolean(), revision: z.uuid(), reviewer: id.nullable() });

export async function decide(env, oauth, input) {
  const parsed = decisionInput.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { id, approve, revision, reviewer } = parsed.data;
  const db = env.DB;
  // Only one operator can provision a revision. A crashed Worker releases its lease after two minutes.
  const claim = await db.prepare(`UPDATE clients SET review_lock=unixepoch() || ':' || ?
    WHERE app_id=? AND stage='production' AND client_id IS NULL AND enabled=0
    AND (review_lock IS NULL OR CAST(review_lock AS INTEGER)<unixepoch()-120)
    AND EXISTS (SELECT 1 FROM apps WHERE id=? AND owner IS NOT ? AND stage='pending' AND revision=?)
    RETURNING review_lock, callback, (SELECT name FROM apps WHERE id=?) AS name`)
    .bind(crypto.randomUUID(), id, id, reviewer, revision, id).first();
  if (!claim) return { ok: false };
  try {
    const clientId = approve ? await oauth.createClient(env, 'production', claim.name, claim.callback) : null;
    if (approve && !clientId) throw new Error('Client unavailable');
    const stage = approve ? 'production' : 'rejected';
    const [decision] = await db.batch([
      db.prepare(`INSERT INTO decisions (app_id,revision,approved,reviewer)
        SELECT a.id, a.revision, ?, ? FROM apps a JOIN clients c ON c.app_id=a.id
        WHERE a.id=? AND a.revision=? AND a.stage='pending' AND a.owner IS NOT ?
        AND c.stage='production' AND c.review_lock=?`)
        .bind(Number(approve), reviewer, id, revision, reviewer, claim.review_lock),
      db.prepare(`UPDATE apps SET stage=? WHERE id=? AND owner IS NOT ? AND stage='pending' AND revision=?
        AND EXISTS (SELECT 1 FROM clients WHERE app_id=? AND stage='production' AND review_lock=?)`)
        .bind(stage, id, reviewer, revision, id, claim.review_lock),
      db.prepare(`UPDATE clients SET client_id=?, enabled=?, review_lock=NULL
        WHERE app_id=? AND stage='production' AND review_lock=?
        AND EXISTS (SELECT 1 FROM apps WHERE id=? AND stage=? AND revision=? AND owner IS NOT ?)`)
        .bind(clientId, Number(approve), id, claim.review_lock, id, stage, revision, reviewer),
    ]);
    return { ok: decision.meta.changes === 1 };
  } catch {
    await db.prepare("UPDATE clients SET review_lock=NULL WHERE app_id=? AND stage='production' AND review_lock=?")
      .bind(id, claim.review_lock).run();
    return { ok: false };
  }
}

for (const name of ['rotate', 'disable']) {
  action(name, clientAction, async (c, { id, stage }) => {
    const { env, session } = c.env;
    const enabled = name === 'rotate';
    const { key, hash } = enabled ? await newKey(stage) : { hash: null };
    const updated = await env.DB.prepare(`UPDATE clients SET key_hash=?, enabled=?
      WHERE app_id=? AND stage=? AND enabled=1 AND client_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM apps WHERE id=? AND owner=?)`)
      .bind(hash, Number(enabled), id, stage, id, session.subject).run();
    return updated.meta.changes ? ok(c, enabled ? { key } : {}) : fail(c, 'conflict', 409);
  });
}

action('consent', z.strictObject({ id, accept: z.boolean() }), async (c, { id, accept }) => {
  const { env, session, oauth } = c.env;
  if (!await pendingConsent(env.DB, session.subject, id)) return fail(c, 'conflict', 409);
  const redirect = await oauth.consent(env, session, id, accept);
  return redirect ? ok(c, { redirect }) : fail(c, 'conflict', 409);
});

export function manage(request, env, session, oauth) {
  return app.fetch(request, { env, session, oauth });
}
