import test from 'node:test';
import assert from 'node:assert/strict';
import {createVercelHandler} from '../server/vercel-app.mjs';
import {createPostgresBucket} from '../server/neon-storage.mjs';
import {createDatabase} from '../scripts/local-storage.mjs';

const origin='https://cocktails.vercel.app';
function setup(t,options={}){
  const DB=createDatabase();t.after(()=>DB.close());
  const env={JOURNAL_PASSWORD:'my-private-journal-passphrase',DATABASE_URL:'postgresql://unused-in-tests',...options.env};
  let now=1800000000,calls=0;
  const handler=createVercelHandler({env,clock:()=>now,storageFactory:async()=>{calls++;return {DB,BUCKET:createPostgresBucket(DB)};}});
  function request(path,options={}){return handler.fetch(new Request(origin+path,options));}
  async function login(password=env.JOURNAL_PASSWORD,extra={}){
    return request('/login',{method:'POST',headers:{origin,...extra},body:new URLSearchParams({password})});
  }
  function cookie(response){return response.headers.get('set-cookie')?.split(';')[0];}
  return {DB,env,request,login,cookie,advance:n=>now+=n,calls:()=>calls};
}
test('Vercel strips spoofed hosted identity and requires a signed session',async t=>{
  const s=setup(t);const response=await s.request('/api/state',{headers:{'oai-authenticated-user-id':'journal-owner'}});
  assert.equal(response.status,401);assert.equal((await response.json()).signIn,'/login');assert.equal(s.calls(),0);
});
test('Vercel login sets secure cookie and exposes private journal only after authentication',async t=>{
  const s=setup(t);const login=await s.login();assert.equal(login.status,303);
  const cookie=login.headers.get('set-cookie');for(const flag of ['__Host-shake-session=','HttpOnly','Secure','SameSite=Strict'])assert.ok(cookie.includes(flag));
  const response=await s.request('/api/state',{headers:{cookie:s.cookie(login)}});assert.equal(response.status,200);
  const state=await response.json();assert.equal(state.recipes.length,65);assert.equal(state.signOut,'/api/auth/logout');
});
test('a 12-character journal passphrase can log in while shorter configuration stays locked',async t=>{
  const accepted=setup(t,{env:{JOURNAL_PASSWORD:'test-pass123'}});
  const login=await accepted.login();assert.equal(login.status,303);
  assert.equal((await accepted.request('/api/state',{headers:{cookie:accepted.cookie(login)}})).status,200);
  const rejected=setup(t,{env:{JOURNAL_PASSWORD:'test-pass12'}});
  const response=await rejected.request('/login');assert.equal(response.status,503);
  assert.ok((await response.text()).includes('at least 12 characters'));assert.equal(rejected.calls(),0);
});
test('invalid, tampered and expired sessions are rejected',async t=>{
  const s=setup(t);assert.equal((await s.login('incorrect')).status,401);
  const session=s.cookie(await s.login());
  assert.equal((await s.request('/api/state',{headers:{cookie:session+'changed'}})).status,401);
  s.advance(31*24*60*60);
  assert.equal((await s.request('/api/state',{headers:{cookie:session}})).status,401);
});
test('Vercel login rejects cross-origin requests and rate limits repeated failures',async t=>{
  const s=setup(t);
  assert.equal((await s.login('incorrect',{origin:'https://other.test'})).status,403);
  for(let n=0;n<10;n++)assert.equal((await s.login('incorrect')).status,401);
  assert.equal((await s.login()).status,429);
  s.advance(901);assert.equal((await s.login()).status,303);
});
test('unconfigured Vercel deployment gives actionable setup without writing temporary data',async t=>{
  const s=setup(t,{env:{DATABASE_URL:''}});const response=await s.request('/login');assert.equal(response.status,503);
  const html=await response.text();
  assert.ok(html.includes('Neon Postgres'));assert.ok(html.includes('Your passphrase has not been checked'));
  assert.ok(html.includes('Check setup again'));assert.equal(html.includes('name="password"'),false);
  const attemptedLogin=await s.login();assert.equal(attemptedLogin.status,503);
  assert.equal(attemptedLogin.headers.has('set-cookie'),false);assert.equal(s.calls(),0);
});
test('Vercel rewrite preserves API routing and private photo storage survives requests',async t=>{
  const s=setup(t);const cookie=s.cookie(await s.login());
  const form=new FormData();form.set('id','vercel-pour');form.set('recipeId','fiftini');form.set('date','2026-12-08');
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB9kAAAAASUVORK5CYII=','base64');
  form.set('photo',new Blob([png]),'pour.png');
  const save=await s.request('/api/index?route=entries',{method:'POST',headers:{origin,cookie},body:form});assert.equal(save.status,201);
  const state=await(await s.request('/api/index?route=state',{headers:{cookie}})).json();assert.equal(state.entries.length,1);assert.equal(state.photos.length,1);
  const photo=await s.request('/api/photos/vercel-pour',{headers:{cookie}});assert.equal(photo.status,200);assert.deepEqual(Buffer.from(await photo.arrayBuffer()),png);
  const anonymous=await s.request('/api/photos/vercel-pour');assert.equal(anonymous.status,401);
});
test('Vercel logout expires the browser session cookie',async t=>{
  const s=setup(t);const cookie=s.cookie(await s.login());
  const response=await s.request('/api/auth/logout',{method:'POST',headers:{origin,cookie}});assert.equal(response.status,200);assert.ok(response.headers.get('set-cookie').includes('Max-Age=0'));
});
