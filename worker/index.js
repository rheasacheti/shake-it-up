import { BOOK, CATALOG } from './catalog.js';

// Build embeds public files here. Source stays dependency-free and reviewable.
const ASSETS = {};
const MAX_UPLOAD = 4 * 1024 * 1024;
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
export const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' https://js-cdn.music.apple.com https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.mzstatic.com; connect-src 'self' https://*.apple.com https://*.itunes.apple.com https://*.mzstatic.com https://www.youtube.com; media-src 'self' blob: https:; frame-src https://*.apple.com https://www.youtube.com https://www.youtube-nocookie.com; worker-src 'self' blob:; base-uri 'none'; form-action 'self'; object-src 'none'"
};

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function fail(status, message) { throw new HttpError(status, message); }
function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS }); }
function textField(value, max, label, required = false) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(400, `Check ${label}.`);
  return value.trim();
}
function validId(value) {
  if (typeof value !== 'string' || !/^[a-z0-9-]{1,90}$/i.test(value)) fail(400, 'Invalid record ID.');
  return value;
}
function appleUrl(value) {
  if (!value) return '';
  let url;
  try { url = new URL(value); } catch { fail(400, 'Use a full Apple Music song link.'); }
  const songPath = /\/(song|album)\//.test(url.pathname);
  if (url.protocol !== 'https:' || url.hostname !== 'music.apple.com' || url.username || url.password || url.port || !songPath) fail(400, 'Use an https://music.apple.com song link.');
  if (/\/album\//.test(url.pathname) && !/^\d+$/.test(url.searchParams.get('i') || '')) fail(400, 'Choose a song link, rather than a whole album.');
  url.hash = '';
  return url.href;
}
function youtubeUrl(value) {
  if (!value) return '';
  let url;
  try { url = new URL(value); } catch { fail(400, 'Use a full YouTube video link.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) fail(400, 'Use an https YouTube video link.');
  let id = '';
  if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
  else if (['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)) {
    if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
    else if (/^\/(shorts|embed)\//.test(url.pathname)) id = url.pathname.split('/')[2] || '';
  }
  if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) fail(400, 'Use a YouTube link to a specific video.');
  return 'https://www.youtube.com/watch?v=' + id;
}
async function readJson(request) {
  const body = await boundedBody(request, 40 * 1024);
  try { return JSON.parse(new TextDecoder().decode(body)); } catch { fail(400, 'The request could not be read.'); }
}
async function boundedBody(request, max) {
  if (Number(request.headers.get('content-length')) > max) fail(413, 'This file is too large. Choose a photo under 4 MB.');
  if (!request.body) fail(400, 'The request is empty.');
  const reader = request.body.getReader();
  const chunks = []; let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { await reader.cancel(); fail(413, 'This file is too large. Choose a photo under 4 MB.'); }
    chunks.push(value);
  }
  const out = new Uint8Array(size); let offset = 0;
  for (const part of chunks) { out.set(part, offset); offset += part.length; }
  return out;
}
async function multipart(request) {
  const bytes = await boundedBody(request, MAX_UPLOAD + 16 * 1024);
  try { return await new Response(bytes, { headers: { 'content-type': request.headers.get('content-type') || '' } }).formData(); }
  catch { fail(400, 'The photo could not be read.'); }
}
function nameKey(value) { return String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,''); }
function amountKey(value) {
  const fractions={'¼':'1/4','½':'1/2','¾':'3/4','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
  let out=String(value||'').trim().toLowerCase().replace(/(\d)\s*([¼½¾⅛⅜⅝⅞])/g,'$1 $2').replace(/[¼½¾⅛⅜⅝⅞]/g,c=>fractions[c]);
  out=out.replace(/(\d+)\s+(\d+)\/(\d+)/g,(_,whole,num,den)=>Number(den)?String(Number(whole)+Number(num)/Number(den)):_).replace(/(\d+)\/(\d+)/g,(_,num,den)=>Number(den)?String(Number(num)/Number(den)):_);
  out=out.replace(/\bmillilit(?:er|re)s?\b/g,'ml').replace(/\bcentilit(?:er|re)s?\b/g,'cl').replace(/\b(?:fluid\s*)?ounces?\b/g,'oz').replace(/\bfl\.?\s*oz\b/g,'oz').replace(/\bteaspoons?\b/g,'tsp').replace(/\btablespoons?\b/g,'tbsp').replace(/\s+/g,'');
  const metric=out.match(/^(\d*\.?\d+)(ml|cl|l)$/);if(metric)return (Number(metric[1])*({ml:1,cl:10,l:1000}[metric[2]]))+':ml';
  return out;
}
function ingredientKey(recipe) {
  if(!recipe.ingredients?.length||recipe.ingredients.some(i=>!i.name?.trim()||!i.amount?.trim()))return '';
  return JSON.stringify(recipe.ingredients.map(i=>[nameKey(i.name),amountKey(i.amount)]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
}
// Normalize the manually entered Dear John recipe when its saved card is read.
// This changes presentation only; the stored recipe and quantities remain intact.
function formatJohnIngredients(ingredients, defaults) {
  return ingredients.map(ingredient=>{
    let printed=defaults.find(i=>nameKey(i.name)===nameKey(ingredient.name));
    let amount=String(ingredient.amount||'').trim();
    if(!printed&&!amount){
      printed=defaults.find(i=>[i.amount,i.amount.split(' (')[0],i.amount.replace(/^1 dash$/,'dash')].some(value=>nameKey(ingredient.name)===nameKey(i.name+value)));
      if(printed)amount=printed.amount;
    }
    amount=amount.replace(/^(\d+(?:\.\d+)?|\d+\/\d+|[¼½¾⅛⅓⅔])\s*(oz|tsp|tbsp)\.?$/i,(_,value,unit)=>value+' '+unit.toLowerCase()+'.');
    if(nameKey(ingredient.name)==='angosturabittersoptional'&&/^(?:a\s+)?dash\.?$/i.test(amount))amount='1 dash';
    if(nameKey(ingredient.name)==='sodawater'&&!amount)amount='To top up';
    const unitKey=value=>String(value).toLowerCase().replace(/\s+/g,'').replace(/\.$/,'');
    if(printed&&unitKey(amount)===unitKey(printed.amount.split(' (')[0]))amount=printed.amount;
    return {...ingredient,name:printed?.name||ingredient.name,amount};
  });
}
function hydrated(recipe,printed=null) {
  const base=printed||CATALOG.find(r=>r.id===recipe.id||r.id===recipe.catalogId)||(recipe.collection!=='others'&&CATALOG.find(r=>nameKey(r.name)===nameKey(recipe.name)));
  // Notes and aliases may have saved a copy of an older default recording/link.
  const oldRevengeVideo=['EH70M5OeS4o','ziRR-doZAtg'].some(id=>recipe.song?.youtubeUrl==='https://www.youtube.com/watch?v='+id);
  const previousRevengeDefault=base?.id==='bitter-than-revenge'&&oldRevengeVideo&&(!recipe.song.url||recipe.song.url===base.song.url)&&['betterthanrevenge','betterthanrevengetaylorsversion'].includes(nameKey(recipe.song.title));
  const song=previousRevengeDefault?base.song:recipe.song?.title?recipe.song:(base?.song||{title:'',album:'',url:'',youtubeUrl:''});
  let ingredients=recipe.ingredients?.length?recipe.ingredients:(base?.ingredients||[]);
  let method=recipe.method||base?.method||'';
  if(base?.id==='dear-john-collins'){
    ingredients=formatJohnIngredients(ingredients,base.ingredients);
    method=method.replace(/\r\n?/g,'\n').split('\n').map(line=>line.trim()).filter(Boolean).join('\n').replace(/\bice filled highball glass\b/gi,'ice-filled highball glass');
  }
  return {...(base||{}),...recipe,collection:base?'book':'others',catalogId:base?.id||null,aliases:Array.isArray(recipe.aliases)?recipe.aliases:[],notes:recipe.notes||'',ingredients,method,glass:recipe.glass||base?.glass||'',song};
}
function validateRecipe(data, existing) {
  if (!data || typeof data !== 'object') fail(400, 'Check the cocktail details.');
  const id = validId(data.id),name = textField(data.name,150,'the cocktail name',true);
  const printed=CATALOG.find(r=>r.id===id||r.id===existing?.catalogId);
  const book=!!printed||existing?.collection==='book';
  let page='';
  if(book)page=existing?.page||printed?.page||'';
  if(!Array.isArray(data.ingredients)||data.ingredients.length>40)fail(400,'Check the ingredients.');
  const ingredients=data.ingredients.map(i=>({name:textField(i.name,120,'an ingredient name',true),amount:textField(i.amount,120,'an ingredient amount')}));
  const song=data.song||{},title=textField(song.title||'',200,'the song title');
  const url=appleUrl(textField(song.url||'',600,'the song link')),videoUrl=youtubeUrl(textField(song.youtubeUrl||'',600,'the YouTube link'));
  if((url||videoUrl)&&!title)fail(400,'Add the song title for this pairing.');
  return {id,name,page,collection:book?'book':'others',catalogId:printed?.id||existing?.catalogId||null,ingredients,method:textField(data.method||'',8000,'the method'),glass:textField(data.glass||'',100,'the glass'),notes:textField(data.notes||'',12000,'your notes'),aliases:existing?.aliases||[],song:{title,url,youtubeUrl:videoUrl,artist:textField(song.artist||'',150,'the artist'),album:textField(song.album||'',200,'the album or recording')},confirmed:existing?.confirmed||false,index:existing?.index??CATALOG.length,titleNeedsReview:false,titleSource:book?(printed&&!printed.titleNeedsReview?printed.titleSource:'Your copy of Shake It Up'):'Your collection'};
}
async function recipeFor(env,user,id) {
  const row=await env.DB.prepare('SELECT data FROM recipes WHERE user_id = ? AND id = ?').bind(user,id).first();
  return row?hydrated(JSON.parse(row.data)):CATALOG.find(r=>r.id===id);
}
function mergeCatalog(overrides,referenced) {
  const used=new Set();
  const recipes=CATALOG.map(printed=>{
    const stored=overrides.find(r=>r.id===printed.id)||(!referenced.has(printed.id)&&overrides.find(r=>r.collection!=='others'&&!used.has(r.id)&&!CATALOG.some(c=>c.id===r.id)&&nameKey(r.name)===nameKey(printed.name)));
    if(!stored)return printed;
    used.add(stored.id);
    return {...hydrated(stored,printed),titleNeedsReview:stored.confirmed?false:!!printed.titleNeedsReview};
  });
  recipes.push(...overrides.filter(r=>!used.has(r.id)).map(r=>hydrated(r)));
  return recipes;
}
async function userRecipes(env,user) {
  const results=await env.DB.batch([
    env.DB.prepare('SELECT data FROM recipes WHERE user_id = ?').bind(user),
    env.DB.prepare('SELECT recipe_id FROM entries WHERE user_id = ?').bind(user),
    env.DB.prepare('SELECT recipe_id FROM favorites WHERE user_id = ?').bind(user)
  ]);
  return mergeCatalog(results[0].results.map(r=>JSON.parse(r.data)),new Set([...results[1].results,...results[2].results].map(r=>r.recipe_id)));
}
function addNote(notes,value) {
  if(!value||notes.includes(value))return notes;
  const next=[notes,value].filter(Boolean).join('\n\n');
  if(next.length>24000)fail(400,'This cocktail has too many notes. Shorten them before adding more.');
  return next;
}
async function saveOverride(env,user,recipe) {
  for(let retry=0;retry<5;retry++){
    const row=await env.DB.prepare('SELECT data FROM recipes WHERE user_id = ? AND id = ?').bind(user,recipe.id).first();
    const latest=row?hydrated(JSON.parse(row.data)):await recipeFor(env,user,recipe.id);
    const aliases=latest?.aliases||recipe.aliases||[];
    let notes=recipe.notes||'';for(const alias of aliases)notes=addNote(notes,'Also called “'+alias+'”.');
    const saved={...recipe,aliases,notes},encoded=JSON.stringify(saved);
    const updated=row
      ? await env.DB.prepare('UPDATE recipes SET data = ? WHERE user_id = ? AND id = ? AND data = ? RETURNING data').bind(encoded,user,recipe.id,row.data).first()
      : await env.DB.prepare('INSERT INTO recipes (user_id,id,data) VALUES (?,?,?) ON CONFLICT(user_id,id) DO NOTHING RETURNING data').bind(user,recipe.id,encoded).first();
    if(updated)return saved;
  }
  fail(409,'This cocktail changed while saving. Please try again.');
}
async function addAlternateName(env,user,targetId,incoming) {
  for(let retry=0;retry<5;retry++){
    const row=await env.DB.prepare('SELECT data FROM recipes WHERE user_id = ? AND id = ?').bind(user,targetId).first();
    const target=row?hydrated(JSON.parse(row.data)):CATALOG.find(r=>r.id===targetId);
    if(!target)fail(404,'The existing cocktail could not be found.');
    const aliases=[...(target.aliases||[])];let notes=target.notes||'';
    const differentName=nameKey(target.name)!==nameKey(incoming.name);
    if(differentName&&!aliases.some(a=>nameKey(a)===nameKey(incoming.name))){if(aliases.length>=80)fail(400,'This cocktail has too many alternate names.');aliases.push(incoming.name);notes=addNote(notes,'Also called “'+incoming.name+'”.');}
    if(incoming.notes)notes=addNote(notes,differentName?'Notes for “'+incoming.name+'”: '+incoming.notes:incoming.notes);
    if(incoming.ingredients.length&&ingredientKey(incoming)!==ingredientKey(target)){
      notes=addNote(notes,'Recipe supplied as “'+incoming.name+'”:\n'+incoming.ingredients.map(i=>[i.amount,i.name].filter(Boolean).join(' ')).join('\n')+(incoming.method?'\n'+incoming.method:''));
    }else if(incoming.method&&nameKey(incoming.method)!==nameKey(target.method))notes=addNote(notes,'Preparation supplied as “'+incoming.name+'”:\n'+incoming.method);
    const recipe={...target,aliases,notes},encoded=JSON.stringify(recipe);
    const updated=row
      ? await env.DB.prepare('UPDATE recipes SET data = ? WHERE user_id = ? AND id = ? AND data = ? RETURNING data').bind(encoded,user,targetId,row.data).first()
      : await env.DB.prepare('INSERT INTO recipes (user_id,id,data) VALUES (?,?,?) ON CONFLICT(user_id,id) DO NOTHING RETURNING data').bind(user,targetId,encoded).first();
    if(updated)return recipe;
  }
  fail(409,'This cocktail changed while saving. Please try again.');
}
async function saveRecipe(env,user,data) {
  const existing=await recipeFor(env,user,validId(data.id));
  if(existing&&!data.sameAsId)return {recipe:await saveOverride(env,user,validateRecipe(data,existing)),merged:false};
  const candidate=validateRecipe({...data,collection:'others'},null);
  if(data.sameAsId)return {recipe:await addAlternateName(env,user,validId(data.sameAsId),candidate),merged:true};
  const recipes=await userRecipes(env,user),key=nameKey(candidate.name),ingredients=ingredientKey(candidate);
  const duplicate=recipes.find(r=>nameKey(r.name)===key||(r.aliases||[]).some(a=>nameKey(a)===key))||recipes.find(r=>ingredients&&ingredientKey(r)===ingredients&&(!candidate.method||!r.method||nameKey(candidate.method)===nameKey(r.method)));
  if(duplicate)return {recipe:await addAlternateName(env,user,duplicate.id,candidate),merged:true};
  const identity=ingredients?'ingredients:'+ingredients+':method:'+nameKey(candidate.method):'name:'+key;
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity));
  const suffix=Array.from(new Uint8Array(hash)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
  const recipe={...candidate,id:'extra-'+suffix,index:CATALOG.length+parseInt(suffix.slice(0,2),16)};
  const row=await env.DB.prepare('INSERT INTO recipes (user_id,id,data) VALUES (?,?,?) ON CONFLICT(user_id,id) DO NOTHING RETURNING data').bind(user,recipe.id,JSON.stringify(recipe)).first();
  if(!row)return {recipe:await addAlternateName(env,user,recipe.id,candidate),merged:true};
  return {recipe,merged:false};
}
function dateField(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(400, 'Choose a valid date.');
  const parsed = new Date(value + 'T12:00:00Z');
  if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) fail(400, 'Choose a valid date.');
  return value;
}
async function photoPayload(file) {
  if (!(file instanceof Blob) || !file.size) return null;
  if (file.size > MAX_UPLOAD) fail(413, 'Choose a photo under 4 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let type = '';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) type = 'image/jpeg';
  else if (bytes.length > 8 && bytes.slice(0, 8).every((b, i) => b === [137,80,78,71,13,10,26,10][i])) type = 'image/png';
  else if (new TextDecoder().decode(bytes.slice(0,4)) === 'RIFF' && new TextDecoder().decode(bytes.slice(8,12)) === 'WEBP') type = 'image/webp';
  if (!type) fail(400, 'Choose a JPG, PNG, or WebP photo.');
  return { bytes, type };
}
async function photoKey(user, id) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(user));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2,'0')).join('') + '/' + id;
}
function photoRecord(row) {
  return { id: row.id, entryId: row.entry_id, url: '/api/photos/' + row.id, createdAt: row.created_at };
}

let tokenCache = null;
function base64url(bytes) {
  const value = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : new Uint8Array(bytes);
  return btoa(String.fromCharCode(...value)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}
async function musicToken(env) {
  if (env.APPLE_MUSIC_DEVELOPER_TOKEN) return env.APPLE_MUSIC_DEVELOPER_TOKEN;
  if (!env.APPLE_TEAM_ID || !env.APPLE_KEY_ID || !env.APPLE_MUSIC_PRIVATE_KEY) return null;
  const now = Math.floor(Date.now()/1000);
  if (tokenCache && tokenCache.expires > now + 300) return tokenCache.token;
  const pem = env.APPLE_MUSIC_PRIVATE_KEY.replace(/\\n/g,'\n').replace(/-----[^-]+-----/g,'').replace(/\s/g,'');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), c=>c.charCodeAt(0)), { name:'ECDSA', namedCurve:'P-256' }, false, ['sign']);
  const input = base64url(JSON.stringify({ alg:'ES256', kid:env.APPLE_KEY_ID })) + '.' + base64url(JSON.stringify({ iss:env.APPLE_TEAM_ID, iat:now-30, exp:now+3600 }));
  const signature = await crypto.subtle.sign({name:'ECDSA', hash:'SHA-256'}, key, new TextEncoder().encode(input));
  const token = input + '.' + base64url(signature);
  tokenCache = { token, expires:now+3600 };
  return token;
}

async function api(request, env, url) {
  const user = request.headers.get('oai-authenticated-user-id');
  if (!user || user.length > 300) fail(401, 'Sign in to open your cocktail journal.');
  if (request.method !== 'GET') {
    if (request.headers.get('origin') !== url.origin) fail(403, 'Open the journal to make this change.');
  }
  if (!env.DB || !env.BUCKET) fail(503, 'Your journal is getting ready. Please try again shortly.');
  const path = url.pathname;
  if (path === '/api/state' && request.method === 'GET') {
    const result = await env.DB.batch([
      env.DB.prepare('SELECT data FROM recipes WHERE user_id = ?').bind(user),
      env.DB.prepare('SELECT * FROM entries WHERE user_id = ? ORDER BY made_on DESC, created_at DESC').bind(user),
      env.DB.prepare('SELECT * FROM photos WHERE user_id = ? ORDER BY created_at DESC').bind(user),
      env.DB.prepare('SELECT recipe_id FROM favorites WHERE user_id = ?').bind(user),
      env.DB.prepare('SELECT id, name, quantity FROM pantry WHERE user_id = ? ORDER BY name').bind(user)
    ]);
    const overrides = result[0].results.map(row => JSON.parse(row.data));
    const referenced = new Set([...result[1].results.map(r => r.recipe_id), ...result[3].results.map(r => r.recipe_id)]);
    const recipes = mergeCatalog(overrides, referenced);
    return json({ book: BOOK, recipes, entries: result[1].results.map(row => ({ id:row.id, recipeId:row.recipe_id, date:row.made_on, note:row.note, rating:row.rating, createdAt:row.created_at })), photos:result[2].results.map(photoRecord), favorites:result[3].results.map(r=>r.recipe_id), pantry:result[4].results });
  }
  if (path === '/api/recipes' && request.method === 'POST') {
    const data = await readJson(request);
    const result=await saveRecipe(env,user,data);
    return json(result);
  }
  if (path.startsWith('/api/recipes/') && request.method === 'DELETE') {
    const id=validId(path.slice('/api/recipes/'.length));
    const recipe=await recipeFor(env,user,id);
    if(!recipe)return json({ok:true,deleted:false});
    if(recipe.collection!=='others')fail(403,'Only cocktails you add to Others can be deleted.');
    const photos=await env.DB.prepare('SELECT object_key FROM photos WHERE user_id = ? AND entry_id IN (SELECT id FROM entries WHERE user_id = ? AND recipe_id = ?)').bind(user,user,id).all();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM photos WHERE user_id = ? AND entry_id IN (SELECT id FROM entries WHERE user_id = ? AND recipe_id = ?)').bind(user,user,id),
      env.DB.prepare('DELETE FROM entries WHERE user_id = ? AND recipe_id = ?').bind(user,id),
      env.DB.prepare('DELETE FROM favorites WHERE user_id = ? AND recipe_id = ?').bind(user,id),
      env.DB.prepare('DELETE FROM recipes WHERE user_id = ? AND id = ?').bind(user,id)
    ]);
    if(photos.results.length)await env.BUCKET.delete(photos.results.map(p=>p.object_key));
    return json({ok:true,deleted:true});
  }
  if (path === '/api/favorites' && request.method === 'POST') {
    const data = await readJson(request); const id = validId(data.recipeId);
    if (!await recipeFor(env,user,id)) fail(404,'Cocktail not found.');
    if (typeof data.value !== 'boolean') fail(400,'Choose a favorite state.');
    if (data.value) await env.DB.prepare('INSERT INTO favorites (user_id, recipe_id) VALUES (?, ?) ON CONFLICT(user_id, recipe_id) DO NOTHING').bind(user,id).run();
    else await env.DB.prepare('DELETE FROM favorites WHERE user_id = ? AND recipe_id = ?').bind(user,id).run();
    return json({ ok:true });
  }
  if (path === '/api/entries' && request.method === 'POST') {
    const form = await multipart(request);
    const id = validId(form.get('id')); const recipeId = validId(form.get('recipeId'));
    const date = dateField(form.get('date'));
    const note = textField(form.get('note') || '', 1500, 'your note');
    const rating = Number(form.get('rating') || 0);
    if (!Number.isInteger(rating) || rating < 0 || rating > 5) fail(400,'Choose a rating from 1 to 5.');
    if (!await recipeFor(env,user,recipeId)) fail(404,'Cocktail not found.');
    const exists = await env.DB.prepare('SELECT id FROM entries WHERE user_id = ? AND id = ?').bind(user,id).first();
    if (exists) return json({ id, created:false });
    const photo = await photoPayload(form.get('photo'));
    const now = new Date().toISOString(); const key = photo ? await photoKey(user,id) : null;
    if (photo) await env.BUCKET.put(key, photo.bytes, {httpMetadata:{contentType:photo.type}});
    const statements = [env.DB.prepare('INSERT INTO entries (user_id,id,recipe_id,made_on,note,rating,created_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(user_id,id) DO NOTHING').bind(user,id,recipeId,date,note,rating,now)];
    if (photo) statements.push(env.DB.prepare('INSERT INTO photos (user_id,id,entry_id,object_key,content_type,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id,id) DO NOTHING').bind(user,id,id,key,photo.type,now));
    try { await env.DB.batch(statements); } catch(error) { if (key) await env.BUCKET.delete(key); throw error; }
    return json({id, created:true},201);
  }
  if (path === '/api/photos' && request.method === 'POST') {
    const form = await multipart(request); const id = validId(form.get('id')); const entryId = validId(form.get('entryId'));
    const entry = await env.DB.prepare('SELECT id FROM entries WHERE user_id = ? AND id = ?').bind(user,entryId).first();
    if (!entry) fail(404,'Journal entry not found.');
    const exists = await env.DB.prepare('SELECT id FROM photos WHERE user_id = ? AND id = ?').bind(user,id).first();
    if (exists) return json({id,created:false});
    const photo = await photoPayload(form.get('photo')); if (!photo) fail(400,'Choose a photo first.');
    const key = await photoKey(user,id);
    await env.BUCKET.put(key, photo.bytes, {httpMetadata:{contentType:photo.type}});
    try { await env.DB.prepare('INSERT INTO photos (user_id,id,entry_id,object_key,content_type,created_at) VALUES (?,?,?,?,?,?)').bind(user,id,entryId,key,photo.type,new Date().toISOString()).run(); }
    catch(error) { await env.BUCKET.delete(key); throw error; }
    return json({id,created:true},201);
  }
  if (path.startsWith('/api/photos/') && request.method === 'GET') {
    const id = validId(path.slice('/api/photos/'.length));
    const row = await env.DB.prepare('SELECT * FROM photos WHERE user_id = ? AND id = ?').bind(user,id).first();
    if (!row) fail(404,'Photo not found.');
    const object = await env.BUCKET.get(row.object_key); if (!object) fail(404,'Photo not found.');
    return new Response(object.body,{headers:{'Content-Type':row.content_type,'Cache-Control':'private, max-age=3600','X-Content-Type-Options':'nosniff'}});
  }
  if (path.startsWith('/api/entries/') && request.method === 'DELETE') {
    const id = validId(path.slice('/api/entries/'.length));
    const photos = await env.DB.prepare('SELECT object_key FROM photos WHERE user_id = ? AND entry_id = ?').bind(user,id).all();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM photos WHERE user_id = ? AND entry_id = ?').bind(user,id),
      env.DB.prepare('DELETE FROM entries WHERE user_id = ? AND id = ?').bind(user,id)
    ]);
    // Delete records first: an interrupted cleanup can never reveal a stale photo.
    if (photos.results.length) await env.BUCKET.delete(photos.results.map(p=>p.object_key));
    return json({ok:true});
  }
  if (path === '/api/pantry' && request.method === 'POST') {
    const data = await readJson(request); const id = validId(data.id);
    const name = textField(data.name,120,'the ingredient name',true);
    const quantity = textField(data.quantity || '',100,'the quantity');
    await env.DB.prepare('INSERT INTO pantry (user_id,id,name,quantity) VALUES (?,?,?,?) ON CONFLICT(user_id,id) DO UPDATE SET name=excluded.name, quantity=excluded.quantity').bind(user,id,name,quantity).run();
    return json({ok:true});
  }
  if (path.startsWith('/api/pantry/') && request.method === 'DELETE') {
    const id = validId(path.slice('/api/pantry/'.length));
    await env.DB.prepare('DELETE FROM pantry WHERE user_id = ? AND id = ?').bind(user,id).run();
    return json({ok:true});
  }
  if (path === '/api/music/config' && request.method === 'GET') {
    const developerToken = await musicToken(env);
    return json({configured:!!developerToken, developerToken});
  }
  fail(404,'This page could not be found.');
}

export default {
  async fetch(request, env) {
    let response;
    try {
      const url = new URL(request.url);
      if (url.pathname.startsWith('/api/')) response = await api(request,env,url);
      else if (request.method === 'GET' || request.method === 'HEAD') {
        const asset = ASSETS[url.pathname === '/' ? '/index.html' : url.pathname];
        response = asset ? new Response(request.method === 'HEAD' ? null : asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-cache'}}) : new Response('Not found',{status:404});
      } else response = new Response('Method not allowed',{status:405});
    } catch(error) {
      response = json({error: error instanceof HttpError ? error.message : 'Your change could not be saved. Please try again.'}, error instanceof HttpError ? error.status : 500);
    }
    const headers = new Headers(response.headers);
    for (const [name,value] of Object.entries(SECURITY)) headers.set(name,value);
    return new Response(response.body,{status:response.status,headers});
  }
};
