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
test('starting collection has distinct stable IDs and editable soundtrack suggestions without invented quantities',async t=>{
  const {request}=setup(t);const state=await(await request('/api/state')).json();
  assert.equal(state.recipes.length,65);assert.equal(new Set(state.recipes.map(r=>r.id)).size,65);
  assert.equal(state.recipes.find(r=>r.id==='fiftini').page,42);
  assert.equal(state.recipes.filter(r=>r.ingredients.length).length,11);
  for(const recipe of state.recipes){if(!recipe.recipeSource)assert.deepEqual(recipe.ingredients,[]);assert.ok(recipe.song.title);assert.match(recipe.song.youtubeUrl,/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/);assert.equal(recipe.song.artist,'Taylor Swift');assert.equal(recipe.song.suggested,true);}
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
test('cocktails are editable without source pages or confirmation, with safe song links',async t=>{
  const {request,post}=setup(t);
  const data={id:'fiftini',name:'My Fiftini',ingredients:[{name:'Gin',amount:'30 ml'}],method:'Stir',notes:'A personal variation',song:{title:'A soundtrack',artist:'Any artist',url:'https://music.apple.com/us/song/a-song/123'}};
  for(const url of ['javascript:alert(1)','https://music.apple.com.evil.test/song/x'])assert.equal((await post('/api/recipes',{...data,song:{title:'A soundtrack',url}})).status,400);
  assert.equal((await post('/api/recipes',data)).status,200);
  const saved=(await(await request('/api/state')).json()).recipes.find(r=>r.id==='fiftini');
  assert.equal(saved.name,'My Fiftini');assert.equal(saved.notes,data.notes);assert.equal(saved.song.artist,'Any artist');assert.equal(saved.ingredients[0].amount,'30 ml');
});

test('favorites and pantry persist without crossing accounts',async t=>{
  const {post,request}=setup(t);
  await post('/api/favorites',{recipeId:'fiftini',value:true});await post('/api/favorites',{recipeId:'fiftini',value:true});
  await post('/api/pantry',{id:'bottle-1',name:'Shelf ingredient',quantity:'1 bottle'});
  const mine=await(await request('/api/state')).json();assert.deepEqual(mine.favorites,['fiftini']);assert.equal(mine.pantry.length,1);
  const theirs=await(await request('/api/state',{},'someone-else')).json();assert.deepEqual(theirs.favorites,[]);assert.deepEqual(theirs.pantry,[]);
});
test('catalogue expansion preserves an already-added cocktail and its journal references',async t=>{
  const {post,request,entry,env}=setup(t);
  const id='book-already-added';
  await env.DB.prepare('INSERT INTO recipes (user_id,id,data) VALUES (?,?,?)').bind('rhea',id,JSON.stringify({id,name:'Tim McStraw',page:32,ingredients:[{name:'Previously saved ingredient',amount:'Saved amount'}],confirmed:true})).run();
  const form=entry('existing-memory');form.set('recipeId',id);
  await request('/api/entries',{method:'POST',body:form});await post('/api/favorites',{recipeId:id,value:true});
  const state=await(await request('/api/state')).json();
  assert.equal(state.recipes.length,65);
  assert.equal(state.recipes.filter(r=>r.name==='Tim McStraw').length,1);
  assert.equal(state.recipes.find(r=>r.id===id).ingredients[0].amount,'Saved amount');
  assert.equal(state.entries[0].recipeId,id);assert.deepEqual(state.favorites,[id]);
});
test('catalogue matching never hides an ID already used by a journal entry',async t=>{
  const {post,request,entry,env}=setup(t);
  const form=entry('canonical-memory');form.set('recipeId','tim-mcstraw');await request('/api/entries',{method:'POST',body:form});
  await env.DB.prepare('INSERT INTO recipes (user_id,id,data) VALUES (?,?,?)').bind('rhea','book-second-version',JSON.stringify({id:'book-second-version',name:'Tim McStraw',page:32,ingredients:[],confirmed:true})).run();
  const state=await(await request('/api/state')).json();
  assert.ok(state.recipes.some(r=>r.id==='tim-mcstraw'));
  assert.ok(state.recipes.some(r=>r.id==='book-second-version'));
  assert.equal(state.entries[0].recipeId,'tim-mcstraw');
});
test('YouTube pairings accept specific video links without MusicKit configuration',async t=>{
  const {post,request}=setup(t);
  const recipe={id:'fiftini',name:'Fiftini',page:24,ingredients:[],confirmed:true,song:{title:'A personal soundtrack',youtubeUrl:'https://youtu.be/M7lc1UVf-VE?si=share'}};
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
    assert.equal((await post('/api/recipes',{...recipe,song:{title:'A soundtrack',youtubeUrl:url}})).status,400);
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

test('new drinks go into Others; matching names merge and never create empty-ingredient duplicates',async t=>{
  const {post,request}=setup(t);
  const first=await(await post('/api/recipes',{id:'new-one',name:'My Summer Drink',ingredients:[],notes:'First note'})).json();
  assert.equal(first.recipe.collection,'others');assert.equal(first.merged,false);
  const same=await(await post('/api/recipes',{id:'new-two',name:'my summer drink!',ingredients:[],notes:'Second note'})).json();
  assert.equal(same.merged,true);assert.equal(same.recipe.id,first.recipe.id);assert.match(same.recipe.notes,/First note/);assert.match(same.recipe.notes,/Second note/);
  await post('/api/recipes',{id:'new-three',name:'Another new drink',ingredients:[]});
  const state=await(await request('/api/state')).json();assert.equal(state.recipes.length,67);
  const seeded=await(await post('/api/recipes',{id:'new-fiftini',name:'Fiftini',ingredients:[]})).json();assert.equal(seeded.recipe.id,'fiftini');assert.equal(seeded.merged,true);
});
test('complete ingredient matches record alternate names in notes, with unit normalization',async t=>{
  const {post,request}=setup(t);
  const ingredients=[{name:'Gin',amount:'5 cl'},{name:'Lime juice',amount:'25 ml'}];
  const first=await(await post('/api/recipes',{id:'new-one',name:'Lime Time',ingredients,method:'Shake with ice'})).json();
  const second=await(await post('/api/recipes',{id:'new-two',name:'Citrus Hour',ingredients:[{name:'lime juice',amount:'25 millilitres'},{name:'GIN',amount:'50 ml'}],method:'Shake with ice'})).json();
  assert.equal(second.merged,true);assert.equal(second.recipe.id,first.recipe.id);assert.deepEqual(second.recipe.aliases,['Citrus Hour']);assert.match(second.recipe.notes,/Also called “Citrus Hour”/);
  const state=await(await request('/api/state')).json();assert.equal(state.recipes.length,66);assert.equal(state.recipes.find(r=>r.id===first.recipe.id).name,'Lime Time');
  const changed=await(await post('/api/recipes',{id:'new-three',name:'Stronger Citrus',ingredients:[{name:'Gin',amount:'75 ml'},{name:'Lime juice',amount:'25 ml'}]})).json();assert.equal(changed.merged,false);
});
test('explicit alternate names are idempotent, searchable and cannot cross journals',async t=>{
  const {post,request}=setup(t);const data={id:'new-name',name:'My birthday martini',sameAsId:'fiftini',ingredients:[],notes:'Birthday favorite'};
  for(let n=0;n<2;n++)assert.equal((await post('/api/recipes',data)).status,200);
  const mine=(await(await request('/api/state')).json()).recipes.find(r=>r.id==='fiftini');assert.deepEqual(mine.aliases,['My birthday martini']);assert.equal(mine.notes.split('Also called').length,2);
  const byAlias=await(await post('/api/recipes',{id:'by-alias',name:'My birthday martini',ingredients:[]})).json();assert.equal(byAlias.recipe.id,'fiftini');
  const theirs=(await(await request('/api/state',{},'someone-else')).json()).recipes.find(r=>r.id==='fiftini');assert.deepEqual(theirs.aliases,[]);
  await post('/api/recipes',{...mine,notes:'Edited notes'});const after=(await(await request('/api/state')).json()).recipes.find(r=>r.id==='fiftini');assert.match(after.notes,/Edited notes/);assert.match(after.notes,/My birthday martini/);
});
test('concurrent alternate names retain both notes',async t=>{
  const {post,request}=setup(t);
  const results=await Promise.all(['Party pour','Weekend pour'].map((name,n)=>post('/api/recipes',{id:'name-'+n,name,sameAsId:'fiftini',ingredients:[]})));
  assert.deepEqual(results.map(r=>r.status),[200,200]);
  const saved=(await(await request('/api/state')).json()).recipes.find(r=>r.id==='fiftini');assert.deepEqual(new Set(saved.aliases),new Set(['Party pour','Weekend pour']));assert.match(saved.notes,/Party pour/);assert.match(saved.notes,/Weekend pour/);
});
test('seed soundtracks fill empty old overrides while personal music stays intact',async t=>{
  const {env,request,post}=setup(t);await env.DB.prepare('INSERT INTO recipes (user_id,id,data) VALUES (?,?,?)').bind('rhea','fiftini',JSON.stringify({id:'fiftini',name:'Fiftini',ingredients:[],notes:'Keep me',song:{title:'',url:'',youtubeUrl:''}})).run();
  let saved=(await(await request('/api/state')).json()).recipes.find(r=>r.id==='fiftini');assert.equal(saved.song.title,'Fifteen');assert.equal(saved.notes,'Keep me');
  await post('/api/recipes',{...saved,song:{title:'My choice',artist:'Another artist',youtubeUrl:'https://youtu.be/M7lc1UVf-VE'}});
  saved=(await(await request('/api/state')).json()).recipes.find(r=>r.id==='fiftini');assert.equal(saved.song.title,'My choice');
});
test('deleting one of several pours only removes that pour and its photos',async t=>{
  const {request,entry,objects}=setup(t);
  for(const id of ['keep-first','remove-middle','keep-last'])assert.equal((await request('/api/entries',{method:'POST',body:entry(id,true)})).status,201);
  assert.equal((await request('/api/entries/remove-middle',{method:'DELETE'})).status,200);
  const state=await(await request('/api/state')).json();assert.deepEqual(new Set(state.entries.map(e=>e.id)),new Set(['keep-first','keep-last']));assert.equal(state.photos.length,2);assert.equal(objects.size,2);assert.equal(state.recipes.length,65);
  assert.equal((await request('/api/photos/keep-first')).status,200);assert.equal((await request('/api/photos/remove-middle')).status,404);
});

test('new source details fill empty old recipes while preserving custom recipes, notes and journal entries',async t=>{
  const {env,request,entry}=setup(t);
  const id='tim-mcstraw';
  await env.DB.prepare('INSERT INTO recipes (user_id,id,data) VALUES (?,?,?)').bind('rhea',id,JSON.stringify({id,name:'Tim McStraw',ingredients:[],method:'',glass:'',notes:'Keep this note',aliases:['Party pour']})).run();
  const form=entry('keep-memory');form.set('recipeId',id);await request('/api/entries',{method:'POST',body:form});
  let state=await(await request('/api/state')).json();let saved=state.recipes.find(r=>r.id===id);
  assert.equal(state.recipes.length,65);assert.equal(saved.ingredients.length,4);assert.equal(saved.ingredients[0].name,'Bourbon');assert.match(saved.method,/ice-filled/);assert.equal(saved.glass,'Old-fashioned glass');assert.equal(saved.notes,'Keep this note');assert.deepEqual(saved.aliases,['Party pour']);assert.equal(state.entries[0].id,'keep-memory');
  const custom={...saved,ingredients:[{name:'My bourbon',amount:'45 ml'}],method:'My own method',glass:'My glass'};
  await env.DB.prepare('UPDATE recipes SET data = ? WHERE user_id = ? AND id = ?').bind(JSON.stringify(custom),'rhea',id).run();
  state=await(await request('/api/state')).json();saved=state.recipes.find(r=>r.id===id);
  assert.deepEqual(saved.ingredients,custom.ingredients);assert.equal(saved.method,custom.method);assert.equal(saved.glass,custom.glass);assert.equal(saved.notes,'Keep this note');assert.equal(state.entries[0].id,'keep-memory');
});

test('deleting an added cocktail removes its pours, photos and favorite while preserving other drinks and journals',async t=>{
  const {post,request,entry,objects}=setup(t);
  const create={id:'new-delete',name:'My deletable cocktail',ingredients:[],notes:'A personal recipe'};
  const added=(await(await post('/api/recipes',create)).json()).recipe;
  const otherOwner=(await(await post('/api/recipes',create,'someone-else')).json()).recipe;assert.equal(otherOwner.id,added.id);
  const keep=(await(await post('/api/recipes',{id:'new-keep',name:'My keeper',ingredients:[]})).json()).recipe;
  for(const [id,recipeId,user] of [['remove-one',added.id,'rhea'],['remove-two',added.id,'rhea'],['keep-pour',keep.id,'rhea'],['remove-one',added.id,'someone-else']]){
    const form=entry(id,true);form.set('recipeId',recipeId);assert.equal((await request('/api/entries',{method:'POST',body:form},user)).status,201);
  }
  const attach=new FormData();attach.set('id','extra-delete-photo');attach.set('entryId','remove-one');attach.set('photo',new Blob([png]),'another.png');
  assert.equal((await request('/api/photos',{method:'POST',body:attach})).status,201);
  await post('/api/favorites',{recipeId:added.id,value:true});await post('/api/favorites',{recipeId:keep.id,value:true});await post('/api/favorites',{recipeId:added.id,value:true},'someone-else');
  await post('/api/pantry',{id:'keep-bottle',name:'My gin',quantity:'1 bottle'});assert.equal(objects.size,5);
  const response=await request('/api/recipes/'+added.id,{method:'DELETE'});assert.equal(response.status,200);assert.equal((await response.json()).deleted,true);
  const mine=await(await request('/api/state')).json();assert.equal(mine.recipes.length,66);assert.ok(!mine.recipes.some(r=>r.id===added.id));assert.ok(mine.recipes.some(r=>r.id===keep.id));
  assert.deepEqual(mine.entries.map(e=>e.id),['keep-pour']);assert.equal(mine.photos.length,1);assert.deepEqual(mine.favorites,[keep.id]);assert.equal(mine.pantry.length,1);
  const theirs=await(await request('/api/state',{},'someone-else')).json();assert.ok(theirs.recipes.some(r=>r.id===added.id));assert.equal(theirs.entries.length,1);assert.equal(theirs.photos.length,1);assert.deepEqual(theirs.favorites,[added.id]);assert.equal(objects.size,2);
  assert.equal((await request('/api/photos/remove-one')).status,404);assert.equal((await request('/api/photos/remove-one',{},'someone-else')).status,200);assert.equal((await request('/api/photos/keep-pour')).status,200);
  const repeated=await request('/api/recipes/'+added.id,{method:'DELETE'});assert.equal(repeated.status,200);assert.equal((await repeated.json()).deleted,false);
  const stale=entry('stale-save');stale.set('recipeId',added.id);assert.equal((await request('/api/entries',{method:'POST',body:stale})).status,404);
});

test('cocktail deletion requires its owner, the same origin, and a personally added drink',async t=>{
  const {post,request,entry}=setup(t);
  const added=(await(await post('/api/recipes',{id:'new-private',name:'Only my cocktail',ingredients:[]})).json()).recipe;
  const path='/api/recipes/'+added.id;
  assert.equal((await request(path,{method:'DELETE'},null)).status,401);
  assert.equal((await request(path,{method:'DELETE',headers:{origin:'https://other.test'}})).status,403);
  const nonOwner=await request(path,{method:'DELETE'},'someone-else');assert.equal(nonOwner.status,200);assert.equal((await nonOwner.json()).deleted,false);
  assert.ok((await(await request('/api/state')).json()).recipes.some(r=>r.id===added.id));
  await post('/api/favorites',{recipeId:'fiftini',value:true});await request('/api/entries',{method:'POST',body:entry('protected',true)});
  assert.equal((await request('/api/recipes/fiftini',{method:'DELETE'})).status,403);
  const state=await(await request('/api/state')).json();assert.equal(state.recipes.length,66);assert.equal(state.entries.length,1);assert.equal(state.photos.length,1);assert.deepEqual(state.favorites,['fiftini']);
});

test('failed cocktail deletion rolls back all database changes and keeps its photo bytes',async t=>{
  const {post,request,entry,env,objects}=setup(t);
  const added=(await(await post('/api/recipes',{id:'new-failure',name:'Keep if deletion fails',ingredients:[]})).json()).recipe;
  const form=entry('rollback-pour',true);form.set('recipeId',added.id);await request('/api/entries',{method:'POST',body:form});await post('/api/favorites',{recipeId:added.id,value:true});
  const original=env.DB.batch;
  env.DB.batch=statements=>original([...statements.slice(0,2),env.DB.prepare('DELETE FROM deliberately_missing_table'),...statements.slice(2)]);
  assert.equal((await request('/api/recipes/'+added.id,{method:'DELETE'})).status,500);env.DB.batch=original;
  const state=await(await request('/api/state')).json();assert.ok(state.recipes.some(r=>r.id===added.id));assert.equal(state.entries.length,1);assert.equal(state.photos.length,1);assert.deepEqual(state.favorites,[added.id]);assert.equal(objects.size,1);assert.equal((await request('/api/photos/rollback-pour')).status,200);
});
