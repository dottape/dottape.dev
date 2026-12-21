const origin = 'https://developers.dottape.dev';
const issuer = 'https://auth.dottape.dev';
const loginCookie = '__Host-dt_login';
const sessionCookie = '__Host-dt_session';
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const digest = async text => encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
const cookie = (name, value, seconds) => name + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + seconds;

function readCookie(request, name) {
  const part = (request.headers.get('Cookie') || '').split(';').map(v => v.trim()).find(v => v.startsWith(name + '='));
  const value = part?.slice(name.length + 1);
  return /^[\w-]{43}$/.test(value ?? '') ? value : null;
}

function redirect(url, ...cookies) {
  const headers = new Headers({Location: url});
  for (const value of cookies) headers.append('Set-Cookie', value);
  return new Response(null, {status: 303, headers});
}

export async function account(request, env) {
  if (request.method !== 'GET') return new Response(null, {status: 405});
  const {pathname, searchParams: params} = new URL(request.url);
  const db = env.DB;
  if (pathname === '/account/login') {
    const lang = ['it','fr','es'].includes(params.get('lang')) ? params.get('lang') : 'en';
    const consent = params.get('consent');
    const next = params.get('next');
    let destination = (lang === 'en' ? '/' : '/' + lang + '/') + 'apps/';
    if (/^[\w-]{1,128}$/.test(consent ?? '')) destination += '?consent=' + consent;
    if (/^\/(sandbox|production)\/oauth\/authorize\?[^#\s\\]+$/.test(next ?? '') && next.length <= 4096) destination = next;
    const token = random(), state = random(), verifier = random();
    await db.batch([
      ...['logins','sessions','consents'].map(table => db.prepare('DELETE FROM ' + table + ' WHERE expires <= unixepoch()')),
      db.prepare('INSERT INTO logins VALUES (?,?,?,?,?,unixepoch()+600)').bind(await digest(token),state,verifier,lang,destination),
    ]);
    const query = new URLSearchParams({
      response_type:'code', client_id:'developers-web', redirect_uri:origin + '/account/return',
      scope:'profile', state, code_challenge_method:'S256', code_challenge:await digest(verifier),
    });
    return redirect(issuer + '/oauth/authorize?' + query, cookie(loginCookie, token, 600));
  }
  if (pathname !== '/account/return') return new Response(null, {status: 404});
  const token = readCookie(request, loginCookie);
  if (!token || params.get('iss') !== issuer || params.getAll('state').length !== 1 || params.getAll('iss').length !== 1)
    return new Response(null, {status: 400});
  const row = await db.prepare('DELETE FROM logins WHERE id=? AND state=? AND expires>unixepoch() RETURNING *')
    .bind(await digest(token),params.get('state')).first();
  if (!row) return new Response(null, {status: 400});
  const clear = cookie(loginCookie,'',0);
  const code = params.get('code');
  if (params.has('error') || !code || params.getAll('code').length !== 1)
    return redirect((row.lang === 'en' ? '/' : '/' + row.lang + '/') + 'apps/', clear);
  const proof = await env.ISSUER.developersExchange({code, verifier:row.verifier},request.headers.get('CF-Connecting-IP'));
  if (!proof || proof.issuer !== issuer || !proof.subject || !proof.grantId) return new Response(null, {status: 403});
  const session = random();
  await db.prepare('INSERT INTO sessions(id,subject,alias,grantId,lang,expires) VALUES (?,?,?,?,?,unixepoch()+86400)')
    .bind(await digest(session),proof.subject,proof.alias,proof.grantId,row.lang).run();
  return redirect(row.destination, clear, cookie(sessionCookie,session,86400));
}

export async function activeSession(request, env) {
  const token = readCookie(request,sessionCookie);
  if (!token) return null;
  const row = await env.DB.prepare('SELECT subject,alias,grantId,lang FROM sessions WHERE id=? AND expires>unixepoch()')
    .bind(await digest(token)).first();
  if (!row || !await env.ISSUER.developersActive({subject:row.subject,grantId:row.grantId})) return null;
  return row;
}

export async function logout(request, env) {
  const token = readCookie(request,sessionCookie);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(await digest(token)).run();
  return Response.json({ok:true}, {headers:{'Set-Cookie':cookie(sessionCookie,'',0)}});
}
