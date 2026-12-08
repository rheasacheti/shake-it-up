import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { createDatabase } from '../scripts/local-storage.mjs';

const origin='https://journal.test';
const png=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB9kAAAAASUVORK5CYII=','base64'));
function setup(t) {
  const DB=createDatabase();t.after(()=>DB.close());const objects=new Map();
  const BUCKET={async put(key,bytes){objects.set(key,bytes);},async get(key){return objects.has(key)?{body:objects.get(key)}:null;},async delete(keys){for(const key of Array.isArray(keys)?keys:[keys])objects.delete(key);}};
  const env={DB,BUCKET};
  function request(path,options={},user='rhea'){
    const headers=new Headers(options.headers);
    if(user)headers.set('oai-authenticated-user-id',user);
    if(options.method&&options.method!=='GET'&&!headers.has('origin'))headers.set('origin',origin);
    return worker.fetch(new Request(origin+path,{...options,headers}),env);
  }
  function post(path,data,user='rhea'){return request(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)},user);}
  function entry(id='pour-1',photo=false){const form=new FormData();for(const [key,value] of Object.entries({id,recipeId:'fiftini',date:'2026-12-08',note:'A little memory',rating:'5'}))form.set(key,value);if(photo)form.set('photo',new Blob([png],{type:'image/png'}),'cocktail.png');return form;}
  return {request,post,entry,env,objects};
}

test('API requires an authenticated visitor and rejects cross-origin changes',async t=>{
  const {request,entry}=setup(t);
  assert.equal((await request('/api/state',{},null)).status,401);
  assert.equal((await request('/api/entries',{method:'POST',headers:{origin:'https://elsewhere.test'},body:entry()})).status,403);
});
test('full book catalogue preserves source pages without inventing recipes or song pairings',async t=>{
  const {request}=setup(t);const state=await(await request('/api/state')).json();
  assert.equal(state.recipes.length,65);assert.equal(state.book.total,65);
  assert.equal(new Set(state.recipes.map(r=>r.id)).size,65);
  assert.equal(state.recipes.find(r=>r.id==='fiftini').page,42);
  assert.equal(state.recipes.filter(r=>r.titleNeedsReview).length,1);
  assert.equal(state.recipes.find(r=>r.titleNeedsReview).page,120);
  for(const recipe of state.recipes){assert.deepEqual(recipe.ingredients,[]);assert.equal(recipe.song.title,'');assert.equal(recipe.confirmed,false);}
});
test('logging is durable, idempotent and isolated by user',async t=>{
  const {request,entry}=setup(t);
  assert.equal((await request('/api/entries',{method:'POST',body:entry()})).status,201);
  assert.equal((await request('/api/entries',{method:'POST',body:entry()})).status,200);
  const mine=await(await request('/api/state')).json();assert.equal(mine.entries.length,1);assert.equal(mine.entries[0].rating,5);
  const theirs=await(await request('/api/state',{},'someone-else')).json();assert.equal(theirs.entries.length,0);
});
test('photo logs save once; attaching a photo does not create another pour',async t=>{
  const {request,entry}=setup(t);
  assert.equal((await request('/api/entries',{method:'POST',body:entry('photo-pour',true)})).status,201);
  assert.equal((await request('/api/entries',{method:'POST',body:entry('photo-pour',true)})).status,200);
  const attach=new FormData();attach.set('id','photo-2');attach.set('entryId','photo-pour');attach.set('photo',new Blob([png]),'second.png');
  assert.equal((await request('/api/photos',{method:'POST',body:attach})).status,201);
  const state=await(await request('/api/state')).json();assert.equal(state.entries.length,1);assert.equal(state.photos.length,2);
  assert.equal((await request('/api/photos/photo-2')).status,200);
  assert.equal((await request('/api/photos/photo-2',{},'someone-else')).status,404);
});
test('photo writes cannot target another visitor’s entry',async t=>{
  const {request,entry}=setup(t);await request('/api/entries',{method:'POST',body:entry()});
  const data=new FormData();data.set('id','bad-photo');data.set('entryId','pour-1');data.set('photo',new Blob([png]),'x.png');
  assert.equal((await request('/api/photos',{method:'POST',body:data},'someone-else')).status,404);
});
test('invalid dates and disguised files cannot create entries',async t=>{
  const {request,entry,objects}=setup(t);
  const invalid=entry();invalid.set('date','2026-02-30');assert.equal((await request('/api/entries',{method:'POST',body:invalid})).status,400);
  const badFile=entry();badFile.set('photo',new Blob(['<svg onload="alert(1)"/>'],{type:'image/jpeg'}),'fake.jpg');
  assert.equal((await request('/api/entries',{method:'POST',body:badFile})).status,400);
  assert.equal((await(await request('/api/state')).json()).entries.length,0);assert.equal(objects.size,0);
});
test('recipe transcription needs a source page and confirmation, with safe song links',async t=>{
  const {request,post}=setup(t);
  const data={id:'fiftini',name:'Fiftini',page:24,ingredients:[{name:'Printed ingredient',amount:'Printed quantity'}],method:'Printed method',confirmed:true,song:{title:'Book song',url:'https://music.apple.com/us/song/book-song/123'}};
  assert.equal((await post('/api/recipes',{...data,confirmed:false})).status,400);
  assert.equal((await post('/api/recipes',{...data,page:0})).status,400);
  assert.equal((await post('/api/recipes',{...data,name:'Invented alternate title'})).status,400);
  assert.equal((await post('/api/recipes',{...data,song:{title:'Book song',url:'javascript:alert(1)'}})).status,400);
  assert.equal((await post('/api/recipes',{...data,song:{title:'Book song',url:'https://music.apple.com.evil.test/song/x'}})).status,400);
  assert.equal((await post('/api/recipes',data)).status,200);
  assert.equal((await(await request('/api/state')).json()).recipes.find(r=>r.id==='fiftini').ingredients[0].amount,'Printed quantity');
});
test('favorites and pantry persist without crossing accounts',async t=>{
  const {post,request}=setup(t);
  await post('/api/favorites',{recipeId:'fiftini',value:true});await post('/api/favorites',{recipeId:'fiftini',value:true});
  await post('/api/pantry',{id:'bottle-1',name:'Shelf ingredient',quantity:'1 bottle'});
  const mine=await(await request('/api/state')).json();assert.deepEqual(mine.favorites,['fiftini']);assert.equal(mine.pantry.length,1);
  const theirs=await(await request('/api/state',{},'someone-else')).json();assert.deepEqual(theirs.favorites,[]);assert.deepEqual(theirs.pantry,[]);
});
test('catalogue expansion preserves an already-added cocktail and its journal references',async t=>{
  const {post,request,entry}=setup(t);
  const id='book-already-added';
  assert.equal((await post('/api/recipes',{id,name:'Tim McStraw',page:32,ingredients:[{name:'Previously saved ingredient',amount:'Saved amount'}],confirmed:true})).status,200);
  const form=entry('existing-memory');form.set('recipeId',id);
  await request('/api/entries',{method:'POST',body:form});await post('/api/favorites',{recipeId:id,value:true});
  const state=await(await request('/api/state')).json();
  assert.equal(state.recipes.length,65);
  assert.equal(state.recipes.filter(r=>r.name==='Tim McStraw').length,1);
  assert.equal(state.recipes.find(r=>r.id===id).ingredients[0].amount,'Saved amount');
  assert.equal(state.entries[0].recipeId,id);assert.deepEqual(state.favorites,[id]);
});
test('catalogue matching never hides an ID already used by a journal entry',async t=>{
  const {post,request,entry}=setup(t);
  const form=entry('canonical-memory');form.set('recipeId','tim-mcstraw');await request('/api/entries',{method:'POST',body:form});
  await post('/api/recipes',{id:'book-second-version',name:'Tim McStraw',page:32,ingredients:[],confirmed:true});
  const state=await(await request('/api/state')).json();
  assert.ok(state.recipes.some(r=>r.id==='tim-mcstraw'));
  assert.ok(state.recipes.some(r=>r.id==='book-second-version'));
  assert.equal(state.entries[0].recipeId,'tim-mcstraw');
});
test('YouTube pairings accept specific video links without MusicKit configuration',async t=>{
  const {post,request}=setup(t);
  const recipe={id:'fiftini',name:'Fiftini',page:24,ingredients:[],confirmed:true,song:{title:'A song confirmed from the book',youtubeUrl:'https://youtu.be/M7lc1UVf-VE?si=share'}};
  assert.equal((await post('/api/recipes',recipe)).status,200);
  const state=await(await request('/api/state')).json();
  const saved=state.recipes.find(r=>r.id==='fiftini');
  assert.equal(saved.song.youtubeUrl,'https://www.youtube.com/watch?v=M7lc1UVf-VE');
  assert.equal(saved.song.url,'');
  assert.equal((await(await request('/api/music/config')).json()).configured,false);
});
test('YouTube validation rejects unsafe domains, embeds as HTML, and non-video links',async t=>{
  const {post}=setup(t);
  const recipe={id:'fiftini',name:'Fiftini',page:24,ingredients:[],confirmed:true};
  for(const url of ['javascript:alert(1)','https://www.youtube.com.evil.test/watch?v=M7lc1UVf-VE','https://www.youtube.com/playlist?list=123','https://youtu.be/not-an-id','<iframe src="https://youtube.com"></iframe>']){
    assert.equal((await post('/api/recipes',{...recipe,song:{title:'Book song',youtubeUrl:url}})).status,400);
  }
  const noTitle=await post('/api/recipes',{...recipe,song:{youtubeUrl:'https://www.youtube.com/watch?v=M7lc1UVf-VE'}});
  assert.equal(noTitle.status,400);
});
test('deleting a memory removes its photos, never its recipe or someone else’s data',async t=>{
  const {request,entry,objects}=setup(t);await request('/api/entries',{method:'POST',body:entry('delete-me',true)});
  await request('/api/entries/delete-me',{method:'DELETE'},'someone-else');assert.equal(objects.size,1);
  await request('/api/entries/delete-me',{method:'DELETE'});assert.equal(objects.size,0);
  const state=await(await request('/api/state')).json();assert.equal(state.entries.length,0);assert.equal(state.photos.length,0);assert.equal(state.recipes.length,65);
});
test('a failed transaction cleans up uploaded photos and does not leave a partial pour',async t=>{
  const {request,entry,env,objects}=setup(t);
  env.DB.batch=async()=>{throw new Error('Database unavailable');};
  assert.equal((await request('/api/entries',{method:'POST',body:entry('failed',true)})).status,500);
  assert.equal(objects.size,0);
  assert.equal(await env.DB.prepare('SELECT id FROM entries').first(),null);
});
test('missing Apple Music setup is reported honestly; signing keys stay server-side',async t=>{
  const {request,env}=setup(t);
  assert.deepEqual(await(await request('/api/music/config')).json(),{configured:false,developerToken:null});
  const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const pkcs8=await crypto.subtle.exportKey('pkcs8',pair.privateKey);
  env.APPLE_TEAM_ID='test-team';env.APPLE_KEY_ID='test-key';env.APPLE_MUSIC_PRIVATE_KEY='-----BEGIN PRIVATE KEY-----\n'+Buffer.from(pkcs8).toString('base64')+'\n-----END PRIVATE KEY-----';
  const config=await(await request('/api/music/config')).json();assert.equal(config.configured,true);
  assert.equal(JSON.stringify(config).includes('PRIVATE KEY'),false);
  const [header,payload,sig]=config.developerToken.split('.');
  assert.equal(JSON.parse(Buffer.from(payload,'base64url')).iss,'test-team');
  assert.ok(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pair.publicKey,Buffer.from(sig,'base64url'),new TextEncoder().encode(header+'.'+payload)));
});
