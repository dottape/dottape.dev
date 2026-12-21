import { z } from '@hono/zod-openapi';
import { currentUser, githubLogin } from '../community/auth.mjs';
import { readBody } from '../community/index.mjs';
import { candidateOrigin, demo } from '../../docs/registry/candidate.mjs';

const applicationRevision = z.object({ id: z.string().regex(/^[a-f0-9-]{36}$/), revision: z.int() });
const minute = 60000, day = 1440*minute;
const fail = (status,error) => Response.json({error},{status});
const success = extra => Response.json({ok:true,...extra});
const columns = 'id,revision,origin,name,status,expires,challenge_until AS challengeUntil,reason,pricing,checked';
const hex = data => Array.from(new Uint8Array(data), b=>b.toString(16).padStart(2,'0')).join('');

export async function expireApplications(env, now=Date.now()) {
  if (!['on','paused'].includes(env.NODE_INTAKE) || !env.REGISTRY) return;
  const db = env.REGISTRY;
  await db.batch([
    db.prepare(`UPDATE node_applications SET status='expired',closed=?,revision=revision+1,
      challenge_hash=NULL,challenge_until=NULL,checking=NULL WHERE status IN ('pending','review','approved') AND expires<=?`).bind(now,now),
    db.prepare('DELETE FROM node_applications WHERE closed<=?').bind(now-30*day),
  ]);
}

async function list(env,user,now,page) {
  const offset = page*40;
  const view = {page,more:false,user:null,applications:[],queue:[],demo,githubLogin:githubLogin(env)};
  if (!user) return Response.json(view);
  const db = env.REGISTRY;
  view.user = {alias:user.alias,moderator:user.moderator};
  const item = row => ({...row,pricing:row.pricing && JSON.parse(row.pricing),
    status:!row.closed && row.expires<=now ? 'expired' : row.status});
  const mine = await db.prepare(`SELECT ${columns},closed FROM node_applications
    WHERE account=? ORDER BY closed IS NULL DESC,issued DESC,id LIMIT 41 OFFSET ?`).bind(user.id,offset).all();
  view.more = mine.results.length>40;
  view.applications = mine.results.slice(0,40).map(item);
  if (user.moderator) {
    const queue = await db.prepare(`SELECT ${columns},account FROM node_applications
      WHERE status IN ('review','approved') AND expires>? AND account<>?
      ORDER BY status='review' DESC,expires,id LIMIT 41 OFFSET ?`).bind(now,user.id,offset).all();
    if (queue.results.length>40) { view.more=true; queue.results.pop(); }
    const ids = [...new Set(queue.results.map(r=>r.account))];
    if (ids.length) {
      const contacts = await env.DB.prepare(`SELECT id,email FROM user WHERE emailVerified=1 AND id IN (${ids.map(()=>'?')})`).bind(...ids).all();
      const names = new Map(contacts.results.map(r=>[r.id,r.email]));
      view.queue = queue.results.map(({account,...row})=>({...item(row),contact:names.get(account) ?? null}));
    }
  }
  return Response.json(view);
}

async function issue(env,user,input,now) {
  const db = env.REGISTRY;
  const challenge = hex(crypto.getRandomValues(new Uint8Array(32)));
  const digest = hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(challenge)));
  const expires = now+15*minute;
  if (input.action==='challenge') {
    const updated = await db.prepare(`UPDATE node_applications SET revision=revision+1,issued=?,attempts=attempts+1,
      challenge_hash=?,challenge_until=?,expires=?,checking=NULL,reason=NULL
      WHERE id=? AND account=? AND revision=? AND status='pending' AND expires>?
      AND issued<=? AND attempts<6 AND (checking IS NULL OR checking<=?) RETURNING id`)
      .bind(now,digest,expires,expires,input.id,user.id,input.revision,now,now-minute,now-minute).first();
    return updated ? success({id:updated.id,challenge}) : fail(409,'conflict');
  }
  const origin = candidateOrigin(input.origin);
  const name = typeof input.name==='string' ? input.name.trim().normalize('NFC') : '';
  if (!origin || !/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,63}$/u.test(name) || input.consent!==true) return fail(400,'invalid');
  const id = crypto.randomUUID();
  await expireApplications(env,now);
  const inserted = await db.prepare(`INSERT OR IGNORE INTO node_applications
    (id,account,origin,name,status,created,expires,challenge_hash,challenge_until,issued)
    SELECT ?,?,?,?,'pending',?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM services WHERE origin=? AND purpose='node')
    AND (SELECT count(*) FROM node_applications WHERE account=? AND created>?)<5
    AND (SELECT count(*) FROM node_applications WHERE origin=? AND created>?)<10 RETURNING id`)
    .bind(id,user.id,origin,name,now,expires,digest,expires,now,origin,user.id,now-day,origin,now-day).first();
  if (inserted) return success({id,challenge});
  const current = await db.prepare(`SELECT id FROM node_applications WHERE origin=? AND account=?
    AND status IN ('pending','review','approved')`).bind(origin,user.id).first();
  return current ? success({id:current.id}) : fail(409,'conflict');
}

async function verify(env,user,input,now) {
  const db = env.REGISTRY;
  // Claim the attempt before any egress. A crashed probe can only be retried
  // with a new token. Never trust a result after withdrawal or reissue.
  const row = await db.prepare(`UPDATE node_applications SET checking=?,revision=revision+1
    WHERE id=? AND account=? AND revision=? AND status='pending' AND checking IS NULL
      AND challenge_until>? AND challenge_hash IS NOT NULL
      AND (SELECT count(*) FROM node_applications WHERE checking>?)<4
    RETURNING origin,challenge_hash,revision,challenge_until`)
    .bind(now,input.id,user.id,input.revision,now,now-minute).first();
  if (!row) return fail(409,'conflict');
  let result;
  try {
    const response = await env.NODE_VERIFIER.fetch('https://admission.internal/check',{
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({origin:row.origin,challengeHash:row.challenge_hash}), signal:AbortSignal.timeout(25000),
    });
    if (response.ok) result=await response.json();
  } catch { /* No upstream content or exceptions enter the private record. */ }
  const done = Date.now();
  const passed = result?.ok===true && !!result.pricing && done<row.challenge_until;
  const reason = ['proof','profile','pricing','health','demo','range'].includes(result?.reason) ? result.reason : 'unavailable';
  const updated = await db.prepare(`UPDATE node_applications SET challenge_hash=NULL,challenge_until=NULL,
    checking=NULL,revision=revision+1,status=?,pricing=?,reason=?,checked=?,expires=?
    WHERE id=? AND account=? AND revision=? AND status='pending' AND checking=? RETURNING id`)
    .bind(passed?'review':'pending',passed?JSON.stringify(result.pricing):null,passed?null:reason,done,
      passed?done+7*day:row.challenge_until,input.id,user.id,row.revision,now).first();
  if (!updated) return fail(409,'conflict');
  return done>=row.challenge_until ? fail(409,'expired') : success({id:updated.id,verified:passed});
}

async function decide(env,user,input,now) {
  const {action,id,revision}=input, db=env.REGISTRY;
  if (action==='withdraw') {
    const closed = await db.prepare(`UPDATE node_applications SET status='withdrawn',revision=revision+1,
      closed=?,closed_by=?,challenge_hash=NULL,challenge_until=NULL,checking=NULL WHERE id=? AND account=?
      AND revision=? AND status IN ('pending','review','approved') AND expires>? RETURNING id`)
      .bind(now,user.id,id,user.id,revision,now).first();
    return closed ? success() : fail(409,'conflict');
  }
  if (!user.moderator || !['approve','reject','revoke'].includes(action)) return fail(403,'forbidden');
  const params=[id,revision,user.id,now];
  if (action==='revoke') {
    const closed=await db.prepare(`UPDATE node_applications SET status='revoked',revision=revision+1,closed=?,closed_by=?
      WHERE id=? AND revision=? AND account<>? AND expires>? AND status='approved' RETURNING id`)
      .bind(now,user.id,...params).first();
    return closed ? success() : fail(409,'conflict');
  }
  const approve=action==='approve';
  if (approve) {
    const row=await db.prepare("SELECT account FROM node_applications WHERE id=? AND status='review'").bind(id).first();
    if (!row || !await env.DB.prepare('SELECT id FROM user WHERE id=? AND emailVerified=1').bind(row.account).first())
      return fail(409,'conflict');
  }
  const decided=await db.prepare(`UPDATE node_applications SET status=?,reviewer=?,decided=?,revision=revision+1,
    expires=?,closed=?,closed_by=? WHERE id=? AND revision=? AND account<>? AND expires>? AND status='review'
    AND checked IS NOT NULL AND pricing IS NOT NULL RETURNING id`)
    .bind(approve?'approved':'rejected',user.id,now,approve?now+30*day:now,approve?null:now,approve?null:user.id,...params).first();
  return decided ? success() : fail(409,'conflict');
}

async function handle(request,env) {
  if (!['on','paused'].includes(env.NODE_INTAKE) || !env.NODE_LIMIT || !env.REGISTRY || !env.DB ||
      !env.MODERATOR_EMAIL || !env.BETTER_AUTH_SECRET) return fail(503,'unavailable');
  const url = new URL(request.url);
  if (url.origin!==(env.COMMUNITY_ORIGIN || 'https://dottape.dev') || (url.search && (request.method!=='GET' || !/^\?page=\d{1,6}$/.test(url.search))) ||
      request.headers.get('Sec-Fetch-Site')==='cross-site') return fail(403,'origin');
  if (!['GET','POST'].includes(request.method)) return fail(405,'invalid');
  if (request.method==='POST' && request.headers.get('Origin')!==url.origin) return fail(403,'origin');
  const user=await currentUser(request,env);
  if (user && !await env.DB.prepare('SELECT id FROM user WHERE id=? AND emailVerified=1').bind(user.id).first())
    return fail(403,'forbidden');
  const now=Date.now();
  if (request.method==='GET') return list(env,user,now,Number(url.searchParams.get('page') || 0));
  if (!user) return fail(401,'unauthorized');
  if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json') return fail(415,'invalid');
  const input=await readBody(request);
  if (!input || (input.action!=='apply' && !applicationRevision.safeParse(input).success)) return fail(400,'invalid');
  if (!(await env.NODE_LIMIT.limit({key:'operator:'+user.id})).success) return fail(429,'rate_limited');
  if ((env.NODE_INTAKE!=='on' || !env.NODE_VERIFIER) && !['withdraw','revoke','reject'].includes(input.action))
    return fail(503,'unavailable');
  if (['apply','challenge'].includes(input.action)) return issue(env,user,input,now);
  if (input.action==='verify') return verify(env,user,input,now);
  return decide(env,user,input,now);
}

export async function applications(request,env) {
  let response;
  try { response=await handle(request,env); }
  catch { response=fail(503,'unavailable'); }
  response.headers.set('Cache-Control','private, no-store');
  response.headers.set('X-Robots-Tag','noindex, nofollow');
  response.headers.set('X-Content-Type-Options','nosniff');
  response.headers.set('Cross-Origin-Resource-Policy','same-origin');
  return response;
}
