import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,createHash} from 'node:crypto';
import {createVercelHandler} from '../server/vercel-app.mjs';
import {createPostgresBucket} from '../server/neon-storage.mjs';
import {createDatabase} from '../scripts/local-storage.mjs';

const origin='https://cocktails.vercel.app';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB9kAAAAASUVORK5CYII=','base64');
function setup(t,options={}){
  const DB=createDatabase();t.after(()=>DB.close());
  const env={DATABASE_URL:'postgresql://unused-in-tests',...options.env};let now=1800000000,calls=0;
  const handler=createVercelHandler({env,clock:()=>now,storageFactory:async()=>{calls++;return {DB,BUCKET:createPostgresBucket(DB)};}});
  function request(path,options={}){return handler.fetch(new Request(origin+path,options));}
  function cookie(response){return response.headers.get('set-cookie')?.split(';')[0];}
  async function open(headers={}){return request('/api/state',{headers});}
  function entry(id='test-pour',photo=false){const form=new FormData();for(const [k,v]of Object.entries({id,recipeId:'fiftini',date:'2026-12-08'}))form.set(k,v);if(photo)form.set('photo',new Blob([png]),'pour.png');return form;}
  function legacyCookie(key,owner='journal-owner'){
    const payload=Buffer.from(JSON.stringify({owner,exp:now+86400})).toString('base64url');
    return '__Host-shake-session='+payload+'.'+createHmac('sha256',key).update(payload).digest('base64url');
  }
  return {DB,env,request,cookie,open,entry,legacyCookie,advance:n=>now+=n,calls:()=>calls};
}
test('collection opens directly without password and sets a secure private browser session',async t=>{
  const s=setup(t);const response=await s.open();assert.equal(response.status,200);
  const state=await response.json();assert.equal(state.recipes.length,65);assert.equal(state.storageAvailable,true);assert.equal(state.signIn,undefined);
  const cookie=response.headers.get('set-cookie');for(const flag of ['__Host-shake-visitor=','HttpOnly','Secure','SameSite=Strict'])assert.ok(cookie.includes(flag));
  const token=s.cookie(response).split('=')[1];
  const row=await s.DB.prepare('SELECT token_hash FROM visitor_sessions').first();
  assert.equal(row.token_hash,createHash('sha256').update(token).digest('hex'));assert.notEqual(row.token_hash,token);
});
test('external identity headers cannot access another browser or legacy journal',async t=>{
  const s=setup(t);const first=await s.open();const cookie=s.cookie(first);
  assert.equal((await s.request('/api/entries',{method:'POST',headers:{origin,cookie},body:s.entry()})).status,201);
  const owner=(await s.DB.prepare('SELECT user_id FROM visitor_sessions').first()).user_id;
  const second=await s.open({'oai-authenticated-user-id':owner});assert.equal((await second.json()).entries.length,0);
  assert.notEqual(s.cookie(second),cookie);
  assert.equal((await(await s.open({cookie})).json()).entries.length,1);
});
test('valid legacy sessions retain existing notes and photos without signing in again',async t=>{
  const key='legacy-secret-kept-in-vercel';const s=setup(t,{env:{JOURNAL_PASSWORD:key}});
  await s.DB.prepare('INSERT INTO entries (user_id,id,recipe_id,made_on,note,rating,created_at) VALUES (?,?,?,?,?,?,?)').bind('journal-owner','old-pour','fiftini','2026-12-01','Keep this memory',5,'2026-12-01T00:00:00Z').run();
  const token=s.legacyCookie(key);const response=await s.open({cookie:token});
  assert.equal((await response.json()).entries[0].note,'Keep this memory');
  const cookie=s.cookie(response);assert.ok(cookie.startsWith('__Host-shake-visitor='));
  assert.equal((await(await s.open({cookie})).json()).entries[0].id,'old-pour');
  assert.equal((await(await s.open({cookie:token+'invalid'})).json()).entries.length,0);
});
test('invalid or expired visitor tokens never access the previous journal',async t=>{
  const s=setup(t);const cookie=s.cookie(await s.open());
  await s.request('/api/entries',{method:'POST',headers:{origin,cookie},body:s.entry()});
  for(const invalid of [cookie+'bad','__Host-shake-visitor='+'x'.repeat(43)]){
    assert.equal((await s.request('/api/entries',{method:'POST',headers:{origin,cookie:invalid},body:s.entry('bad')})).status,401);
    assert.equal((await(await s.open({cookie:invalid})).json()).entries.length,0);
  }
  s.advance(366*86400);assert.equal((await(await s.open({cookie})).json()).entries.length,0);
});
test('cross-origin initialization and writes are rejected',async t=>{
  const s=setup(t);
  assert.equal((await s.open({origin:'https://other.test'})).status,403);
  assert.equal((await s.open({'sec-fetch-site':'cross-site'})).status,403);
  const cookie=s.cookie(await s.open());
  assert.equal((await s.request('/api/entries',{method:'POST',headers:{origin:'https://other.test',cookie},body:s.entry()})).status,403);
  assert.equal((await s.request('/api/entries',{method:'POST',headers:{cookie},body:s.entry()})).status,403);
  assert.equal((await s.request('/api/entries',{method:'POST',headers:{origin},body:s.entry()})).status,401);
});
test('old login links redirect straight to the app without a passphrase form',async t=>{
  const s=setup(t);for(const path of ['/login','/api/auth/login','/api/index?route=auth/login']){
    const response=await s.request(path);assert.equal(response.status,303);assert.equal(response.headers.get('location'),'/');assert.equal(response.headers.has('set-cookie'),false);
  }
});
test('without storage the collection still opens and writes fail clearly',async t=>{
  const s=setup(t,{env:{DATABASE_URL:''}});const response=await s.open();assert.equal(response.status,200);
  const state=await response.json();assert.equal(state.storageAvailable,false);assert.equal(state.recipes.length,65);assert.equal(response.headers.has('set-cookie'),false);
  const save=await s.request('/api/entries',{method:'POST',headers:{origin},body:s.entry()});assert.equal(save.status,503);assert.equal(s.calls(),0);
});
test('Vercel rewrite and persisted photos work across requests and remain private',async t=>{
  const s=setup(t);const cookie=s.cookie(await s.open());
  const save=await s.request('/api/index?route=entries',{method:'POST',headers:{origin,cookie},body:s.entry('vercel-pour',true)});assert.equal(save.status,201);
  const state=await(await s.request('/api/index?route=state',{headers:{cookie}})).json();assert.equal(state.entries.length,1);assert.equal(state.photos.length,1);
  const photo=await s.request('/api/photos/vercel-pour',{headers:{cookie}});assert.equal(photo.status,200);assert.deepEqual(Buffer.from(await photo.arrayBuffer()),png);
  assert.equal((await s.request('/api/photos/vercel-pour')).status,401);
  const other=s.cookie(await s.open());assert.equal((await s.request('/api/photos/vercel-pour',{headers:{cookie:other}})).status,404);
  await s.request('/api/entries/vercel-pour',{method:'DELETE',headers:{origin,cookie}});
  assert.equal((await s.request('/api/photos/vercel-pour',{headers:{cookie}})).status,404);
});
