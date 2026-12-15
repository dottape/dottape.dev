import { language } from '../i18n/languages';
import { discussionText } from './discussion-text';
import { nodeText } from './node-text';

const lang = language(location.pathname);
const t = nodeText(lang), auth = discussionText(lang);
const endpoint = '/api/registry/v1/applications';
const byId = (id: string) => document.getElementById(id)!;
const form = (id: string) => byId(id) as HTMLFormElement;
const feedback = byId('feedback');
const errors: Record<string,string> = {
  invalid:t.invalid, origin:t.invalid, forbidden:t.forbidden, expired:t.expired, conflict:t.conflict,
  unavailable:t.unavailable, rate_limited:auth.rate_limited, unauthorized:auth.unauthorized,
  invalid_code:auth.invalid_code, invalid_alias:auth.rules, invalid_email:auth.invalid_email,
  proof:t.proof, profile:t.profile, pricing:t.pricing, health:t.health, demo:t.file, range:t.range,
};
type Application = {
  id:string; revision:number; name:string; origin:string; status:'pending'|'review'|'approved'|'withdrawn'|'rejected'|'revoked'|'expired';
  expires:number; challengeUntil:number; pricing:object|null; reason:string|null; contact?:string;
};
type State = { page:number; more:boolean; githubLogin:boolean; user:null|{alias:string;moderator:boolean}; applications:Application[]; queue:Application[];
  demo:{url:string; archive:string; bytes:number; etag:string} };
type Receipt = {verified?:boolean;id?:string;challenge?:string;url?:string};
let busy = false;

async function request<T>(url:string, body?:object):Promise<T> {
  const response = await fetch(url,{ method:body ? 'POST' : 'GET', cache:'no-store', credentials:'same-origin',
    headers:body ? {'Content-Type':'application/json'} : {}, body:body ? JSON.stringify(body) : undefined, redirect:'error' });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? 'unavailable');
  return result;
}
const session = (action:string, fields:object={}) => request<Receipt>('/api/community/'+action+'?rfc=0006',{...fields,lang});
const text = (tag:string,content:string) => {
  const el=document.createElement(tag);
  el.textContent=content;
  return el;
};
const button = (label:string,run:()=>void) => {
  const el=document.createElement('button');
  el.type='button';
  el.textContent=label;
  el.onclick=run;
  return el;
};
function copyable(content:string) {
  const block=text('code',content);
  const copy=button(t.copy,async()=>{
    try { await navigator.clipboard.writeText(content); copy.textContent=t.copied; }
    catch { window.getSelection()?.selectAllChildren(block); }
  });
  const wrapper = document.createElement('div');
  wrapper.className='buttons';
  wrapper.append(block,copy);
  return wrapper;
}
function clearPrivate() {
  byId('pages').replaceChildren();
  byId('mine').replaceChildren();
  byId('queue').replaceChildren();
  byId('alias').textContent='';
  byId('account').hidden=true;
}
function renderRecord(item:Application, reviewer:boolean, state:State, receipt?:Receipt) {
  const article = document.createElement('article');
  const controls = document.createElement('div');
  controls.className='buttons';
  const date = (ms:number) => new Date(ms).toLocaleString(lang);
  article.append(text('h3',item.name+' · '+t[item.status]),text('code',item.origin));
  if (item.expires && ['pending','approved','review'].includes(item.status)) article.append(text('p',t.expires+' · '+date(item.expires)));
  if (reviewer && item.contact) article.append(text('p',item.contact));
  if (item.pricing) article.append(text('pre',JSON.stringify(item.pricing,null,2)));
  if (item.reason) article.append(text('p',errors[item.reason] ?? auth.failed));
  const add = (action:string, label:string, confirm=false) => {
    const control=button(label,()=>{
      if (confirm && !window.confirm(item.origin+' · '+label+'\n'+t.confirm)) return;
      void run(async()=>{
        if (action==='verify' || action==='challenge') article.querySelector('[data-secret]')?.remove();
        const result = await request<Receipt>(endpoint,{action,id:item.id,revision:item.revision});
        const message = await load(result);
        if (result.verified===false) return (message || auth.failed)+' '+t.remove;
        return action==='verify' ? t.remove : t.updated;
      });
    });
    controls.append(control);
    if (action==='challenge') {
      const ms=item.expires-14*60000-Date.now();
      if (ms>0) {
        control.disabled=true;
        setTimeout(()=>control.disabled=false,ms);
      }
    }
  };
  if (reviewer) {
    if (!state.applications.some(app=>app.id===item.id)) {
      if (item.status==='review') { add('approve',auth.approve,true); add('reject',auth.reject,true); }
      if (item.status==='approved') add('revoke',t.revoke,true);
    }
  } else if (item.status==='pending') {
    const {archive,bytes,etag,url}=state.demo;
    const link=document.createElement('a');
    link.href=url;
    link.download='node-check.tape';
    link.textContent=t.download+' · '+bytes+' B ↓';
    article.append(text('p','01 · '+t.demo),link,copyable('public/'+archive+'.tape'),copyable('published/'+archive+'.json'),
      copyable(JSON.stringify({sha256:archive,bytes,etag})),text('p','02 · '+t.token));
    if (item.challengeUntil>Date.now()) {
      if (receipt?.id===item.id && receipt.challenge) {
        const secret = copyable(receipt.challenge);
        secret.dataset.secret='';
        article.append(secret);
        setTimeout(()=>secret.remove(),item.challengeUntil-Date.now());
      }
      article.append(text('p',t.remove));
      add('verify',t.verify);
      add('challenge',t.replace,true);
    } else add('challenge',t.challenge);
    article.append(text('p',t.cooldown));
  }
  if (!reviewer && ['review','pending','approved'].includes(item.status)) add('withdraw',t.withdraw,true);
  article.append(controls);
  return article;
}
async function load(receipt?:Receipt,page=0) {
  const state = await request<State>(endpoint+(page ? '?page='+page : ''));
  byId('retry').hidden=true;
  byId('login').hidden=!!state.user;
  byId('github').hidden=!state.githubLogin;
  clearPrivate();
  if (!state.user) return '';
  byId('account').hidden=false;
  byId('alias').textContent=state.user.alias;
  byId('moderation').hidden=!state.user.moderator;
  for (const [id,items] of [['mine',state.applications],['queue',state.user.moderator ? state.queue : []]] as const) {
    const list=byId(id);
    if (!items.length) list.append(text('p',t.none));
    for (const item of items) list.append(renderRecord(item,id==='queue',state,receipt));
  }
  const navigate = (page:number) => run(async()=>{ await load(undefined,page); return t.updated; });
  if (state.page) byId('pages').append(button(t.previous,()=>navigate(state.page-1)));
  if (state.more) byId('pages').append(button(t.next,()=>navigate(state.page+1)));
  const reason=state.applications.find(app=>app.id===receipt?.id)?.reason;
  return reason ? errors[reason] ?? auth.failed : '';
}
async function run(action:()=>Promise<string>) {
  if (busy) return;
  busy=true;
  const buttons = document.querySelectorAll<HTMLButtonElement>('main button:enabled');
  buttons.forEach(el=>el.disabled=true);
  feedback.textContent=t.wait;
  try { feedback.textContent=await action(); }
  catch (error) {
    const key=error instanceof Error ? error.message : '';
    if (key==='unauthorized') clearPrivate();
    try { await load(); } catch { clearPrivate(); byId('retry').hidden=false; }
    feedback.textContent=Object.hasOwn(errors,key) ? errors[key] : auth.failed;
  } finally {
    buttons.forEach(el=>el.disabled=false);
    busy=false;
    if (feedback.textContent) feedback.focus();
  }
}
for (const id of ['reload','retry']) byId(id).onclick=()=>run(async()=>{ await load(); return t.updated; });
byId('github').onclick=()=>run(async()=>{
  const {url}=await session('github',{returnTo:'nodes'});
  if (!url || new URL(url).origin!=='https://github.com') throw new Error('unavailable');
  location.assign(url);
  return '';
});
byId('logout').onclick=()=>run(async()=>{
  await session('logout');
  clearPrivate();
  form('apply').reset();
  await load();
  return '';
});
const codeForm=form('request-code'), loginForm=form('confirm-code');
const fields = (el:HTMLFormElement)=>Object.fromEntries(new FormData(el));
byId('change').onclick=()=>{
  loginForm.hidden=true;
  codeForm.hidden=false;
  loginForm.reset();
  codeForm.querySelector('input')?.focus();
};
codeForm.onsubmit=event=>{
  event.preventDefault();
  void run(async()=>{
    await session('code',fields(codeForm));
    codeForm.hidden=true;
    loginForm.hidden=false;
    loginForm.querySelector('input')?.focus();
    return '';
  });
};
loginForm.onsubmit=event=>{
  event.preventDefault();
  void run(async()=>{
    await session('verify',{...fields(codeForm),...fields(loginForm)});
    codeForm.reset();
    loginForm.reset();
    loginForm.hidden=true;
    codeForm.hidden=false;
    await load();
    return t.updated;
  });
};
form('apply').onsubmit=event=>{
  event.preventDefault();
  void run(async()=>{
    const result=await request<Receipt>(endpoint,{action:'apply',...fields(form('apply')),consent:true});
    form('apply').reset();
    await load(result);
    return t.updated;
  });
};
window.addEventListener('pagehide',clearPrivate);
window.addEventListener('pageshow',event=>{ if (event.persisted) location.reload(); });
void run(async()=>{ await load(); return ''; });
