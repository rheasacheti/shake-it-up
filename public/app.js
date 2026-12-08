const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = {
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  camera:'<path d="M8 5 6 8H3v12h18V8h-3l-2-3Z"/><circle cx="12" cy="13" r="4"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  music:'<path d="M9 18V5l12-2v13M9 8l12-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="16" rx="3" ry="3"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  play:'<path d="m9 5 11 7-11 7Z"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  edit:'<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || ''}</svg>`;
const state = { recipes:[], entries:[], photos:[], favorites:[], pantry:[], loaded:false };
let view = 'collection', filter = 'all', search = '', modalRecipe = null, modalKind = '', returnFocus = null;
let music = null, musicInit = null, musicConfigured = false, playing = false, activeTrack = null, playbackGeneration = 0;
let youtube = null, youtubeInit = null, youtubeReady = false, youtubeVideoId = '';
let preferredProvider = 'youtube', activeProvider = 'youtube';
let autoplay = true;
try { autoplay = localStorage.getItem('shake-autoplay') !== 'false'; } catch {}
try { preferredProvider = localStorage.getItem('shake-provider') === 'apple' ? 'apple' : 'youtube'; } catch {}
const modal = $('#modal');

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function dateLabel(date) { return new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'}).format(new Date(date+'T12:00:00')); }
function normalize(value) { return value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' '); }
function entriesFor(id) { return state.entries.filter(e=>e.recipeId === id); }
function photosFor(id) { const ids = new Set(entriesFor(id).map(e=>e.id)); return state.photos.filter(p=>ids.has(p.entryId)); }
function recipeFor(id) { return state.recipes.find(r=>r.id===id); }
function hasPairing(recipe) { return !!(recipe.song.title && (recipe.song.url || recipe.song.youtubeUrl)); }
function appleMusicAppLink(value) {
  try {
    const url=new URL(value);
    if(url.protocol!=='https:'||url.hostname!=='music.apple.com'||url.username||url.password||url.port||!/^\/[a-z]{2}\/(song|album)\//i.test(url.pathname))return '';
    url.hash='';
    return url.href.replace(/^https:/,'music:');
  } catch { return ''; }
}
function haveIngredient(name) { return state.pantry.some(i=>normalize(i.name)===normalize(name)); }
function canMake(recipe) { return recipe.ingredients.length > 0 && recipe.ingredients.every(i=>haveIngredient(i.name)); }
function toast(message,error=false,action=null) {
  const el=document.createElement('div');el.className='toast'+(error?' error':'');
  const text=document.createElement('span');text.textContent=message;el.append(text);
  if(action){const button=document.createElement('button');button.type='button';button.className='toast-undo';button.textContent=action.label;button.dataset.action='undo-entry';button.dataset.id=action.entryId;el.append(button);}
  $('#toasts').append(el);setTimeout(()=>el.remove(),action?12000:6500);
}
async function api(path, options = {}) {
  const response = await fetch(path,{credentials:'same-origin',...options});
  let result;
  try { result = await response.json(); } catch { throw new Error('Your journal could not be reached. Try again.'); }
  if (!response.ok) { const error = new Error(result.error || 'Your change could not be saved.'); error.status = response.status; throw error; }
  return result;
}
function post(path,data) { return api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}); }
async function refresh() {
  const data = await api('/api/state'); Object.assign(state,data,{loaded:true}); render();
}
async function load() {
  try {await refresh();updateMusicStatus();prepareMusicAvailability().catch(()=>{});}
  catch(error){$('#result-count').textContent='Your cocktails';$('#content').innerHTML=`<div class="load-error"><p>${esc(error.message)}</p><button class="button button-blue" data-action="retry">Try again</button></div>`;}
}
async function prepareMusicAvailability(){
  const config=await api('/api/music/config');musicConfigured=config.configured;
  if(!musicConfigured&&preferredProvider==='apple'){preferredProvider='youtube';try{localStorage.setItem('shake-provider','youtube');}catch{}}
  updateMusicStatus();if(modalKind==='settings')settingsModal();
}
function isOther(recipe){return recipe.collection==='others';}
function latestEntryFor(id){return entriesFor(id).sort((a,b)=>(b.createdAt||b.date).localeCompare(a.createdAt||a.date))[0];}

// These are decorative glass illustrations, never presented as cocktail photos.
function art(index = 0) {
  const palettes = [['#f6e8b9','#d9a637','#f4d27a'],['#f0dfed','#b785b5','#d8b0d6'],['#e7e8f1','#a15266','#ca7e8d'],['#e5eddf','#90a873','#c8d5a9'],['#f6e2d5','#d78f5b','#f1bb8b'],['#f1e0e3','#c76a7c','#ecabba'],['#e4eddd','#9daf65','#c7d79a'],['#f2e4df','#d78574','#edb2a0'],['#e3e7ef','#ac9474','#dbbe99'],['#e9e1f0','#a58ab6','#cbb3df']];
  const [bg,dark,light] = palettes[index%palettes.length];
  const tall = index%3===0, coupe = index%3===1;
  let glass;
  if(tall) glass=`<path d="m145 60 7 122q32 10 64 0l7-122Z" fill="#fff" opacity=".55"/><path d="m152 85 6 91q26 9 52 0l5-91Z" fill="${light}"/><path d="m145 60 7 122q32 10 64 0l7-122Z" stroke="${dark}" stroke-width="2" fill="none"/><ellipse cx="184" cy="60" rx="39" ry="8" stroke="${dark}" stroke-width="2" fill="#fff" opacity=".6"/><path d="m164 95 21-3 3 20-21 3Zm27 34 17 4-4 20-17-4Z" fill="#fff" opacity=".5"/><path d="m207 73 19-40" stroke="${dark}" stroke-width="3"/><circle cx="149" cy="72" r="18" fill="${dark}"/><circle cx="149" cy="72" r="14" fill="${bg}"/><path d="M149 58v28m-14-14h28m-24-10 20 20m0-20-20 20" stroke="${dark}" stroke-width="1"/>`;
  else if(coupe) glass=`<path d="M126 67h116q-1 52-53 55v62h29v6h-69v-6h29v-62q-51-3-52-55Z" fill="#fff" opacity=".57"/><path d="M132 77h104q-8 40-52 40t-52-40Z" fill="${light}"/><path d="M126 67h116q-1 52-58 55v62m-35 6h69" stroke="${dark}" stroke-width="2" fill="none"/><ellipse cx="184" cy="67" rx="58" ry="6" stroke="${dark}" stroke-width="1.5" fill="#fff" fill-opacity=".5"/><path d="m202 53 33 48" stroke="${dark}" stroke-width="2"/><ellipse cx="218" cy="74" rx="9" ry="7" fill="${dark}" transform="rotate(45 218 74)"/>`;
  else glass=`<path d="M123 62h122l-57 68v54h30v6h-69v-6h30v-54Z" fill="#fff" fill-opacity=".55" stroke="${dark}" stroke-width="2"/><path d="m135 74 49 51 49-51Z" fill="${light}"/><path d="m210 52 25 38" stroke="${dark}" stroke-width="2"/><circle cx="223" cy="72" r="8" fill="${dark}"/><path d="m139 72 30 33" stroke="#fff" stroke-width="3" opacity=".8"/>`;
  return `<svg class="cocktail-art" viewBox="0 0 368 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="368" height="220" fill="${bg}"/><circle cx="185" cy="114" r="84" fill="#fff" opacity=".22"/><ellipse cx="184" cy="193" rx="62" ry="6" fill="${dark}" opacity=".12"/>${glass}<path d="m97 58 3 7 7 3-7 3-3 7-3-7-7-3 7-3Zm170 80 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="${dark}" opacity=".55"/></svg>`;
}
function mediaFor(recipe, extra = '') {
  const photo = photosFor(recipe.id)[0];
  return photo ? `<img class="photo ${extra}" src="${esc(photo.url)}" alt="Your ${esc(recipe.name)}" loading="lazy">` : art(recipe.index);
}
function card(recipe) {
  const made=entriesFor(recipe.id).length,photo=photosFor(recipe.id)[0],favorite=state.favorites.includes(recipe.id);
  return `<article class="cocktail-card"><div class="card-art-wrap"><button class="card-image" data-action="detail" data-id="${esc(recipe.id)}" aria-label="Open ${esc(recipe.name)}">${mediaFor(recipe)}${made?'<span class="made-badge">✓ Made it'+(made>1?' · '+made+' times':'')+'</span>':''}${!photo?'<span class="image-caption">Make it. Make it yours.</span>':''}</button><button class="favorite-button ${favorite?'favorited':''}" data-action="favorite" data-id="${esc(recipe.id)}" aria-label="${favorite?'Unfavorite':'Favorite'} ${esc(recipe.name)}" aria-pressed="${favorite}">${favorite?'♥':'♡'}</button></div><div class="card-body"><div class="card-meta"><span>${isOther(recipe)?'Others':'Cocktail'}</span></div><button class="title-button" data-action="detail" data-id="${esc(recipe.id)}"><h3>${esc(recipe.name)}</h3></button><div class="song-row">${icon('music')}<span>${recipe.song.title?esc(recipe.song.title):'Choose a soundtrack'}</span></div><div class="card-bottom"><button class="made-button" data-action="log" data-id="${esc(recipe.id)}">${icon('check')}${made?'Made it again':'Made it'}</button><button class="photo-button" data-action="photo" data-id="${esc(recipe.id)}" aria-label="Add a photo of ${esc(recipe.name)}">${icon('camera')} Add photo</button></div>${made?`<div class="card-undo"><button class="text-button" data-action="undo-latest" data-id="${esc(recipe.id)}">Undo latest “Made it”</button></div>`:''}</div></article>`;
}
function empty(title,body,button='',action='browse') {
  return `<div class="empty-state"><span class="empty-icon" aria-hidden="true">✧</span><h3>${esc(title)}</h3><p>${esc(body)}</p>${button?`<button class="button button-blue" data-action="${action}">${esc(button)}</button>`:''}</div>`;
}
function render() {
  if(!state.loaded)return;
  const unique=new Set(state.entries.map(e=>e.recipeId)).size;
  $('#unique-count').textContent=unique;$('#pour-count').textContent=state.entries.length;$('#photo-count').textContent=state.photos.length;$('#journal-count').textContent=state.entries.length;
  $('#progress-fill').style.width=Math.min(100,unique/Math.max(1,state.recipes.length)*100)+'%';
  $('#progress-label').textContent=unique?`${unique} cocktail${unique===1?'':'s'} tried`:'Your first pour is waiting';
  $$('.nav-link').forEach(el=>{el.classList.toggle('active',el.dataset.view===view);el.setAttribute('aria-current',el.dataset.view===view?'page':'false');});
  const collection=view==='collection'||view==='others';
  $('#collection-tools').hidden=!collection;$('#collection-caption').hidden=!collection;$('#hero').hidden=view!=='collection';
  $('#section-eyebrow').textContent={collection:'YOUR COCKTAILS',others:'OTHERS',journal:'THE MEMORIES',pantry:'THE INGREDIENTS'}[view];
  $('#section-title').textContent={collection:'Pick your next pour.',others:'Your next discoveries.',journal:'Good drinks. Great memories.',pantry:'A little shelf of possibilities.'}[view];
  const add=$('#add-button');add.dataset.action=view==='pantry'?'add-pantry':'add-recipe';add.innerHTML=view==='pantry'?'<span>＋</span> Add an ingredient':'<span>＋</span> Add a cocktail';add.hidden=view==='journal';
  const notice=$('#storage-notice');if(notice){notice.hidden=state.storageAvailable!==false;notice.textContent='Your cocktails are ready to browse. Saving will be available once storage is connected.';}
  if(collection)renderCollection();else if(view==='journal')renderJournal();else renderPantry();
}
function renderCollection() {
  $$('.filter').forEach(el=>{el.classList.toggle('active',el.dataset.filter===filter);el.setAttribute('aria-pressed',String(el.dataset.filter===filter));});
  const query=normalize(search);
  const recipes=state.recipes.filter(r=>{
    if(view==='others'&&!isOther(r))return false;
    const made=entriesFor(r.id).length>0;
    if(filter==='made'&&!made||filter==='unmade'&&made||filter==='favorites'&&!state.favorites.includes(r.id)||filter==='ready'&&!canMake(r))return false;
    return !query||normalize([r.name,...(r.aliases||[]),r.notes||'',r.song.title,r.song.artist||'',r.song.album,...r.ingredients.map(i=>i.name)].join(' ')).includes(query);
  });
  $('#result-count').textContent=`${recipes.length} cocktail${recipes.length===1?'':'s'}`;
  $('#collection-description').textContent=view==='others'?'Your own discoveries.':'Find your next favorite.';
  if(!recipes.length){
    $('#content').innerHTML=view==='others'&&!query&&filter==='all'?empty('Something new to shake.','Add cocktails from anywhere. If one already exists, its other name will go in the existing cocktail’s notes.','Add a cocktail','add-recipe')
    :filter==='ready'&&!search?empty('What’s on your bar cart?','Add your ingredients and cocktail recipes to see what you can make.','Open my bar cart','pantry')
    :empty(query?'No cocktails found.':filter==='favorites'?'Your favorites go here.':'Your next pour is waiting.',query?'Try another cocktail name, alternate name, ingredient, or song.':'Explore your collection and save the ones that catch your eye.','See all cocktails','clear-filters');
  }else $('#content').innerHTML=`<div class="collection-grid">${recipes.map(card).join('')}</div>`;
}
function renderJournal() {
  if(!state.entries.length) { $('#content').innerHTML = empty('The first of many memories.','Mark a cocktail as made, add a photo, and leave a little note. Your cocktail era starts with the first pour.','Explore the collection','browse'); return; }
  $('#content').innerHTML = `<div class="journal-list">${state.entries.map(entry=>{
    const recipe = recipeFor(entry.recipeId); if(!recipe) return '';
    const photos = state.photos.filter(p=>p.entryId===entry.id);
    return `<article class="journal-entry"><button class="journal-thumb" data-action="detail" data-id="${esc(recipe.id)}" aria-label="Open ${esc(recipe.name)}">${photos[0]?`<img class="journal-thumb" src="${esc(photos[0].url)}" alt="Your ${esc(recipe.name)}" loading="lazy">`:art(recipe.index)}</button><div class="journal-entry-info"><span class="date">${esc(dateLabel(entry.date))}</span><h3>${esc(recipe.name)}</h3>${entry.rating?`<div class="stars" aria-label="${entry.rating} out of 5 stars">${'★'.repeat(entry.rating)}${'☆'.repeat(5-entry.rating)}</div>`:''}${entry.note?`<p class="note">${esc(entry.note)}</p>`:''}<div class="entry-actions"><button class="text-button" data-action="entry-photo" data-id="${esc(entry.id)}">${icon('camera')}${photos.length?'Add another photo':'Add a photo'}</button>${hasPairing(recipe)?`<button class="text-button" data-action="play" data-id="${esc(recipe.id)}">${icon('music')}Play the pairing</button>`:''}</div>${photos.length>1?`<div class="photo-gallery">${photos.map(p=>`<a href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Open cocktail photo"><img src="${esc(p.url)}" alt="Your ${esc(recipe.name)}" loading="lazy"></a>`).join('')}</div>`:''}</div><button class="icon-button delete-entry" data-action="delete-entry" data-id="${esc(entry.id)}" aria-label="Delete this journal entry">${icon('trash')}</button></article>`;
  }).join('')}</div>`;
}
function renderPantry() {
  const ready = state.recipes.filter(canMake);
  $('#content').innerHTML = `<div class="pantry-layout"><div class="pantry-panel"><h3>On your shelf</h3><p>The ingredients you already have at home.</p>${state.pantry.length?state.pantry.map(i=>`<div class="pantry-item"><span aria-hidden="true">♧</span><div><strong>${esc(i.name)}</strong>${i.quantity?`<p>${esc(i.quantity)}</p>`:''}</div><button class="icon-button" data-action="remove-pantry" data-id="${esc(i.id)}" aria-label="Remove ${esc(i.name)}">${icon('close')}</button></div>`).join(''):'<div class="pantry-empty">A good cocktail starts with a few good ingredients. Add your bottles, mixers, and garnishes here.</div>'}<button class="button button-soft" data-action="add-pantry">＋ Add an ingredient</button></div><div class="pantry-panel"><h3>Ready to shake</h3><p>Exact ingredient names are compared with your shelf. Quantities are yours to check before mixing.</p>${ready.length?ready.map(r=>`<p><button class="text-button" data-action="detail" data-id="${esc(r.id)}">${esc(r.name)}</button></p>`).join(''):'<div class="info-banner">Your matches will appear here once your cocktail recipes and bar cart are filled in.</div>'}</div></div>`;
}

function setView(next,scroll = false) {
  view = next; history.replaceState(null,'','#'+next); render();
  if(scroll) $('#workspace').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function openModal(title,eyebrow,body,kind) {
  returnFocus = document.activeElement; modalKind = kind;
  $('#modal-content').innerHTML = `<div class="modal-header"><div><p class="eyebrow">${esc(eyebrow)}</p><h2 id="modal-title">${esc(title)}</h2></div><button class="icon-button" data-action="close" aria-label="Close dialog">${icon('close')}</button></div><div class="modal-body">${body}</div>`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function closeModal() { modal.close(); modalKind=''; returnFocus?.focus?.(); }
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
modal.addEventListener('cancel',()=>{modalKind='';});

function showDetail(recipe) {
  modalRecipe=recipe;
  const entries=entriesFor(recipe.id),photos=photosFor(recipe.id);
  const ingredients=recipe.ingredients.map(i=>`<li><span class="ingredient-name">${esc(i.name)}${haveIngredient(i.name)?'<span class="on-shelf">On your shelf</span>':''}</span> <span>${esc(i.amount)}</span></li>`).join('');
  const artist=recipe.song.artist||(!isOther(recipe)?'Taylor Swift':'');
  openModal(recipe.name,isOther(recipe)?'OTHERS':'YOUR COCKTAILS',`<div class="detail-art">${mediaFor(recipe)}</div><div class="detail-title-row"><span class="card-meta">${entries.length?'Made '+entries.length+' time'+(entries.length===1?'':'s'):'Ready for your first pour'}</span><button class="text-button" data-action="edit-recipe" data-id="${esc(recipe.id)}">${icon('edit')}Edit cocktail</button></div><div class="detail-actions"><button class="button button-blue" data-action="log" data-id="${esc(recipe.id)}">${icon('check')}${entries.length?'Made it again':'Made it'}</button><button class="button button-outline" data-action="photo" data-id="${esc(recipe.id)}">${icon('camera')}Add photo</button></div><section class="detail-section"><h3>Ingredients${recipe.glass?' · '+esc(recipe.glass):''}</h3>${ingredients?`<ul class="ingredients-list">${ingredients}</ul>`:'<p class="modal-subtitle">Ingredient details haven’t been added yet.</p>'}</section>${recipe.method?`<section class="detail-section"><h3>The method</h3><p class="method">${esc(recipe.method)}</p></section>`:''}<section class="detail-section"><h3>Notes & other names</h3>${recipe.notes?`<p class="method">${esc(recipe.notes)}</p>`:'<p class="modal-subtitle">Your little tips and alternate names go here.</p>'}<button class="text-button" data-action="add-alias" data-id="${esc(recipe.id)}">＋ Add another name</button></section><section class="detail-section"><h3>The soundtrack</h3>${recipe.song.title?`<div class="song-detail"><span aria-hidden="true">♫</span><div><strong>${esc(recipe.song.title)}</strong><p>${esc([artist,recipe.song.album].filter(Boolean).join(' · '))}${recipe.song.suggested?' · Suggested pairing':''}</p></div>${hasPairing(recipe)?`<button class="icon-button" data-action="play" data-id="${esc(recipe.id)}" aria-label="Play ${esc(recipe.song.title)}">${icon('play')}</button>`:''}</div>${recipe.song.url?`<p class="song-links"><a class="button button-outline button-small" href="${esc(appleMusicAppLink(recipe.song.url))}" rel="noopener noreferrer">Open in Apple Music</a></p>`:''}`:'<p class="modal-subtitle">Choose a song for this cocktail.</p>'}</section>${photos.length?`<section class="detail-section"><h3>Your photos</h3><div class="photo-gallery">${photos.map(p=>`<a href="${esc(p.url)}" target="_blank" rel="noopener"><img src="${esc(p.url)}" alt="Your ${esc(recipe.name)}" loading="lazy"></a>`).join('')}</div></section>`:''}${entries.length?`<section class="detail-section"><h3>Your pours</h3>${entries.map(e=>`<div class="detail-log"><div class="pour-heading"><span><strong>${esc(dateLabel(e.date))}</strong>${e.rating?`<span class="stars" aria-label="${e.rating} out of 5 stars">${'★'.repeat(e.rating)}</span>`:''}</span><button class="text-button remove-pour" data-action="delete-entry" data-id="${esc(e.id)}">${icon('trash')}Remove this pour</button></div>${e.note?`<p>${esc(e.note)}</p>`:''}</div>`).join('')}</section>`:''}${deleteRecipeControl(recipe)}`,'detail');
}
function deleteRecipeControl(recipe){
  return isOther(recipe)?`<div class="recipe-delete"><button class="text-button" data-action="delete-recipe" data-id="${esc(recipe.id)}">${icon('trash')}Delete cocktail</button></div>`:'';
}
function confirmDeleteRecipe(recipe){
  if(!recipe||!isOther(recipe))return;
  const pours=entriesFor(recipe.id).length,photos=photosFor(recipe.id).length;
  const related=pours||photos?`This also removes ${pours} saved pour${pours===1?'':'s'} and ${photos} photo${photos===1?'':'s'}. `:'';
  openModal('Delete this cocktail?','YOUR COLLECTION',`<p>Delete <strong>${esc(recipe.name)}</strong> from your collection?</p><p class="modal-subtitle">${related}Its recipe, notes, and favorite will be removed. This can’t be undone.</p><div class="form-error" role="alert"></div><div class="form-actions"><button class="button button-outline" data-action="keep-recipe" data-id="${esc(recipe.id)}">Keep cocktail</button><button class="button button-danger" data-action="confirm-delete-recipe" data-id="${esc(recipe.id)}">Delete cocktail</button></div>`,'delete-recipe');
}
function ingredientRow(ingredient={name:'',amount:''}) {
  return `<div class="ingredient-input"><input name="ingredient-name" value="${esc(ingredient.name)}" maxlength="120" placeholder="Ingredient name" aria-label="Ingredient name"><input name="ingredient-amount" value="${esc(ingredient.amount)}" maxlength="120" placeholder="Exact amount / unit" aria-label="Exact ingredient amount"><button type="button" data-action="remove-ingredient" aria-label="Remove ingredient">×</button></div>`;
}
function editRecipe(recipe=null,aliasTarget=null) {
  const isNew=!recipe;
  recipe ||= {id:'new-'+crypto.randomUUID(),name:'',glass:'',ingredients:[],method:'',notes:'',collection:'others',song:{title:'',artist:'',album:'',url:'',youtubeUrl:''}};
  modalRecipe=recipe;
  const sameAs=isNew?`<label class="field"><span>Same cocktail, another name? <small>(optional)</small></span><select name="sameAsId"><option value="">This is a new cocktail</option>${state.recipes.map(r=>`<option value="${esc(r.id)}" ${r.id===aliasTarget?'selected':''}>${esc(r.name)}</option>`).join('')}</select><small>Choose an existing cocktail to save this name in its notes.</small></label>`:'';
  openModal(isNew?'Add a cocktail.':recipe.name,isNew?'SOMETHING NEW':'MAKE IT YOURS',`<form id="recipe-form" data-new="${isNew}"><label class="field"><span>Cocktail name</span><input name="name" required maxlength="150" value="${esc(recipe.name)}" placeholder="What’s it called?"></label>${sameAs}<label class="field"><span>Glass <small>(optional)</small></span><input name="glass" maxlength="100" value="${esc(recipe.glass)}" placeholder="Your glass of choice"></label><h3 class="form-section-title">Ingredients</h3><div id="ingredient-rows">${(recipe.ingredients.length?recipe.ingredients:[{name:'',amount:''}]).map(ingredientRow).join('')}</div><button class="text-button" type="button" data-action="add-ingredient">＋ Add ingredient</button><label class="field"><span>Method</span><textarea name="method" maxlength="8000" rows="4" placeholder="How do you make it?">${esc(recipe.method)}</textarea></label><label class="field"><span>Notes</span><textarea name="notes" maxlength="12000" rows="3" placeholder="Tips, little changes, other names…">${esc(recipe.notes)}</textarea></label><h3 class="form-section-title">The soundtrack</h3><label class="field"><span>Song <small>(optional)</small></span><input name="song" maxlength="200" value="${esc(recipe.song.title)}" placeholder="A song for this pour"></label><div class="field-grid"><label class="field"><span>Artist <small>(optional)</small></span><input name="artist" maxlength="150" value="${esc(recipe.song.artist||(!isNew&&!isOther(recipe)?'Taylor Swift':''))}"></label><label class="field"><span>Album or recording <small>(optional)</small></span><input name="album" maxlength="200" value="${esc(recipe.song.album)}"></label></div><label class="field"><span>YouTube video link <small>(optional)</small></span><input name="youtubeUrl" type="url" maxlength="600" value="${esc(recipe.song.youtubeUrl)}" placeholder="https://www.youtube.com/watch?v=…"></label><label class="field"><span>Apple Music song link <small>(optional)</small></span><input name="url" type="url" maxlength="600" value="${esc(recipe.song.url)}" placeholder="https://music.apple.com/…"></label><div class="form-error" role="alert"></div><div class="form-actions"><button class="button button-outline" type="button" data-action="close">Cancel</button><button class="button button-blue" type="submit">Save cocktail</button></div></form>${!isNew?deleteRecipeControl(recipe):''}`,'recipe');
}
function confirmDeleteEntry(id){
  openModal('Remove this pour?','YOUR JOURNAL',`<p>This removes just this one dated entry and its photos. Your other pours and the cocktail stay saved.</p><div class="form-error" role="alert"></div><div class="form-actions"><button class="button button-outline" data-action="close">Keep it</button><button class="button button-danger" data-action="confirm-delete" data-id="${esc(id)}">Remove this pour</button></div>`,'delete');
}
async function undoPour(id){
  let entry=state.entries.find(e=>e.id===id);if(!entry){await refresh();entry=state.entries.find(e=>e.id===id);}
  if(!entry){toast('That pour has already been removed.');return;}
  if(entry.note||entry.rating||state.photos.some(p=>p.entryId===id)){confirmDeleteEntry(id);return;}
  await api('/api/entries/'+id,{method:'DELETE'});await refresh();
  if(modalKind==='detail')showDetail(recipeFor(entry.recipeId));toast('Removed that pour.');
}
function uploadField(required=false) {
  return `<label class="upload-zone">${icon('camera')}<strong>${required?'Choose your cocktail photo':'Add a photo of your pour'}</strong><small>JPG, PNG, or WebP · up to 4 MB</small><input type="file" name="photo" id="photo-input" accept="image/jpeg,image/png,image/webp" ${required?'required':''}></label><div id="photo-preview"></div>`;
}
function logRecipe(recipe) {
  modalRecipe=recipe;
  openModal('A pour to remember.',recipe.name,`<p class="modal-subtitle">A little entry in your cocktail era. ${hasPairing(recipe)?'Save it and cue its song pairing.':'You can choose a song from the cocktail details.'}</p><form id="log-form" data-id="${crypto.randomUUID()}"><label class="field"><span>When did you make it?</span><input name="date" type="date" value="${today()}" required></label><label class="field"><span>Your verdict <small>(optional)</small></span></label><div class="rating-input" role="group" aria-label="Rate this cocktail">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="rating" value="${n}" aria-label="${n} out of 5 stars">${n} ★</label>`).join('')}</div><label class="field"><span>A little note <small>(optional)</small></span><textarea name="note" maxlength="1500" rows="3" placeholder="Who you made it with, how it tasted, the occasion…"></textarea></label>${uploadField()}<div class="form-error" role="alert"></div><div class="form-actions"><button class="button button-outline" type="button" data-action="close">Cancel</button><button class="button button-blue" type="submit">${icon('check')}Made it</button></div></form>`,'log');
}
function photoModal(recipe,entryId) {
  modalRecipe=recipe;
  const entries=entriesFor(recipe.id);
  openModal('A picture of this era.',recipe.name,`<form id="photo-form" data-id="${crypto.randomUUID()}">${entries.length?`<label class="field"><span>Add this photo to</span><select name="entryId">${entries.map(e=>`<option value="${esc(e.id)}" ${e.id===entryId?'selected':''}>${esc(dateLabel(e.date))}${e.note?' · '+esc(e.note.slice(0,40)):''}</option>`).join('')}<option value="new">A new pour today</option></select><small>Adding a photo to an existing pour won’t count it twice.</small></label>`:'<input type="hidden" name="entryId" value="new"><p class="modal-subtitle">This will save your first pour of this cocktail, dated today.</p>'}${uploadField(true)}<div class="form-error" role="alert"></div><div class="form-actions"><button class="button button-outline" type="button" data-action="close">Cancel</button><button class="button button-blue" type="submit">Save photo</button></div></form>`,'photo');
}
function pantryModal() {
  openModal('A new addition to the shelf.','MY BAR CART',`<form id="pantry-form"><label class="field"><span>Ingredient name</span><input name="name" required maxlength="120" placeholder="Ingredient name"></label><label class="field"><span>How much do you have? <small>(optional)</small></span><input name="quantity" maxlength="100" placeholder="A bottle, a few sprigs, half a carton…"></label><div class="form-error" role="alert"></div><div class="form-actions"><button class="button button-outline" type="button" data-action="close">Cancel</button><button class="button button-blue" type="submit">Add to my bar cart</button></div></form>`,'pantry');
}
function settingsModal() {
  if(!musicConfigured&&preferredProvider==='apple')preferredProvider='youtube';
  const provider=musicConfigured?`<label class="field"><span>Play my pairings with</span><select id="provider-select"><option value="youtube" ${preferredProvider==='youtube'?'selected':''}>YouTube</option><option value="apple" ${preferredProvider==='apple'?'selected':''}>Apple Music</option></select></label>`:'<div class="song-detail"><span aria-hidden="true">♫</span><div><strong>YouTube</strong><p>A soundtrack for every pour.</p></div></div>';
  const apple=musicConfigured&&preferredProvider==='apple'?`<div class="song-detail"><span aria-hidden="true">♫</span><div><strong>Apple Music</strong><p>${music?.isAuthorized?'Connected':'Connect your Apple Music account'}</p></div><button class="button button-outline button-small" data-action="${music?.isAuthorized?'disconnect':'connect'}">${music?.isAuthorized?'Disconnect':'Connect'}</button></div>`:'';
  openModal('Set the mood.','YOUR COCKTAIL ERA',`${provider}${apple}<div class="toggle-row"><div><strong>A soundtrack with every pour</strong><p>Play the paired song when you log a cocktail or save a photo.</p></div><input class="toggle" type="checkbox" id="autoplay-toggle" aria-label="Automatically play the paired song" ${autoplay?'checked':''}></div><p class="modal-subtitle">If your browser pauses the music, tap Play in the player.</p><div class="form-error" id="music-error" role="alert"></div><details class="settings-details"><summary>Your collection</summary><p>New cocktails go into Others. Alternate names are saved in the matching cocktail’s notes.</p><p>Your journal and photos are saved for this browser. Keep its cookies to return to your entries. Export downloads your recipes, notes, and photo links.</p><button class="button button-outline" data-action="export">Export my journal</button></details>`,'settings');
}

async function initializeMusic() {
  if(music) return music;
  if(musicInit) return musicInit;
  musicInit=(async()=>{
    const config = await api('/api/music/config'); musicConfigured=config.configured;
    if(!config.configured) return null;
    if(!window.MusicKit) await new Promise((resolve,reject)=>{
      const script = document.createElement('script');script.src='https://js-cdn.music.apple.com/musickit/v3/musickit.js';script.async=true;
      let timer=setTimeout(()=>reject(new Error('Apple Music is taking too long to load. Try again.')),12000);
      const ready=()=>{clearTimeout(timer);resolve();};
      document.addEventListener('musickitloaded',ready,{once:true});
      script.onload=()=>{if(window.MusicKit)ready();}; script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('Apple Music could not load. Try again.'));};
      document.head.append(script);
    });
    await window.MusicKit.configure({developerToken:config.developerToken,app:{name:'Shake It Up',build:'1.0.0'}});
    music=window.MusicKit.getInstance();
    if(music.addEventListener) {
      music.addEventListener('authorizationStatusDidChange',()=>{updateMusicStatus();});
      music.addEventListener('playbackStateDidChange',()=>{
        if(activeProvider!=='apple')return;
        const states=window.MusicKit.PlaybackStates;
        if(states) {playing=music.playbackState===states.playing;renderPlayer();}
      });
    }
    updateMusicStatus();return music;
  })();
  try { return await musicInit; } finally { if(!music)musicInit=null; }
}
function updateMusicStatus() { $('#music-status').textContent=preferredProvider==='youtube'?'YouTube':music?.isAuthorized?'Music connected':'Apple Music'; }
async function connectMusic(button) {
  button.disabled=true;
  try {
    const instance=await initializeMusic();
    if(!instance) throw new Error('Apple Music isn’t available here. YouTube is ready to use.');
    await instance.authorize();updateMusicStatus();
    if(music.isAuthorized) {settingsModal();toast('Apple Music connected. Pick your next pour.');}
  } catch(error) {const target=$('#music-error');if(target)target.textContent=error.message;else toast(error.message,true);}
  finally {button.disabled=false;}
}
function renderPlayer(message) {
  const el=$('#mini-player'); if(!activeTrack) {el.hidden=true;el.classList.remove('youtube-active');return;}
  if(!$('#player-ui',el))el.innerHTML='<div class="player-layout"><div id="player-ui"></div><div id="youtube-shell" hidden></div></div>';
  el.hidden=false;
  const isYouTube=activeProvider==='youtube';
  el.classList.toggle('youtube-active',isYouTube);
  $('#youtube-shell').hidden=!isYouTube;
  const name=isYouTube?'YouTube':'Apple Music',url=isYouTube?activeTrack.song.youtubeUrl:appleMusicAppLink(activeTrack.song.url);
  // Update only controls. Replacing the iframe would interrupt the video.
  $('#player-ui').innerHTML=`<div class="player-inner"><span class="player-disc" aria-hidden="true">♫</span><div class="player-text"><strong>${esc(activeTrack.song.title)}</strong><p id="player-message">${esc(message || (playing?name+' · '+activeTrack.name:isYouTube?'Tap Play for this pour’s soundtrack':music?.isAuthorized?'Tap play for this pour’s soundtrack':'Open in Apple Music, or connect to play here'))}</p></div><a href="${esc(url)}" target="${isYouTube?'_blank':'_self'}" rel="noopener noreferrer">Open in ${name}</a>${isYouTube&&activeTrack.song.url?`<a href="${esc(appleMusicAppLink(activeTrack.song.url))}" rel="noopener noreferrer">Open in Apple Music</a>`:''}<button class="button button-blue button-small" data-action="${playing?'pause':'player-play'}">${icon(playing?'pause':'play')}${playing?'Pause':'Play'}</button><button class="icon-button" data-action="dismiss-player" aria-label="Dismiss player">${icon('close')}</button></div>`;
}
async function pausePlayers() {
  try{if(music)await music.pause();}catch{}
  try{if(youtube&&youtubeReady)youtube.pauseVideo();}catch{}
}
async function dismissPlayer(){
  ++playbackGeneration;await pausePlayers();
  if(youtube){youtube.destroy();youtube=null;youtubeReady=false;youtubeVideoId='';}
  activeTrack=null;playing=false;renderPlayer();
}
async function initializeYouTube() {
  if(window.YT?.Player)return;
  if(youtubeInit)return youtubeInit;
  youtubeInit=new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;
    const timer=setTimeout(()=>{script.remove();youtubeInit=null;reject(new Error('YouTube is taking too long to load.'));},12000);
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve();};
    script.onerror=()=>{clearTimeout(timer);script.remove();youtubeInit=null;reject(new Error('YouTube could not load.'));};
    document.head.append(script);
  });
  return youtubeInit;
}
async function playPairing(recipe,automatic=false) {
  if(!hasPairing(recipe)) {if(!automatic)toast('Add this cocktail’s exact song and a YouTube or Apple Music link first.');return;}
  if(automatic&&!autoplay)return;
  const provider=preferredProvider==='youtube'?(recipe.song.youtubeUrl?'youtube':'apple'):(recipe.song.url?'apple':'youtube');
  const wasSame=activeTrack?.id===recipe.id&&activeProvider===provider;
  const generation=++playbackGeneration;activeTrack=recipe;activeProvider=provider;playing=false;
  renderPlayer('Getting your soundtrack ready…');
  try {
    if(provider==='youtube') {
      if(music)try{await music.pause();}catch{}
      await initializeYouTube();if(generation!==playbackGeneration)return;
      const videoId=new URL(recipe.song.youtubeUrl).searchParams.get('v');
      if(youtube&&youtubeReady) {
        if(wasSame&&youtubeVideoId===videoId&&!automatic)youtube.playVideo();
        else{youtubeVideoId=videoId;youtube.loadVideoById(videoId);}
        renderPlayer('Tap Play if your browser asks.');return;
      }
      if(youtube){youtube.destroy();youtube=null;}
      youtubeVideoId=videoId;youtubeReady=false;
      $('#youtube-shell').innerHTML='<div id="youtube-mount"></div>';
      youtube=new window.YT.Player('youtube-mount',{
        host:'https://www.youtube-nocookie.com',width:'100%',height:'200',videoId,
        playerVars:{autoplay:1,playsinline:1,origin:location.origin},
        events:{
          onReady:event=>{youtubeReady=true;const iframe=event.target.getIframe();iframe.title='YouTube song pairing';iframe.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');if(generation===playbackGeneration&&activeProvider==='youtube')event.target.playVideo();else event.target.pauseVideo();},
          onStateChange:event=>{if(activeProvider!=='youtube'||!activeTrack)return;playing=event.data===window.YT.PlayerState.PLAYING;renderPlayer();},
          onAutoplayBlocked:()=>{if(activeProvider==='youtube'&&activeTrack){playing=false;renderPlayer('Tap Play in the video to start your soundtrack.');}},
          onError:()=>{if(activeProvider==='youtube'&&activeTrack){playing=false;renderPlayer('This video is unavailable here. Try another listening link below.');}}
        }
      });
      renderPlayer('Tap Play if your browser asks.');
      return;
    }
    if(youtube&&youtubeReady)youtube.pauseVideo();
    const instance=await initializeMusic();
    if(generation!==playbackGeneration)return;
    if(!instance || !instance.isAuthorized) {playing=false;renderPlayer();if(!automatic)settingsModal();return;}
    await instance.setQueue({url:recipe.song.url});
    if(generation!==playbackGeneration)return;
    await instance.play();playing=true;renderPlayer();
  } catch {playing=false;renderPlayer('Your pour is saved. Tap Play, or open the song directly.');}
}

document.addEventListener('click',async event=>{
  const button=event.target.closest('button[data-action],button[data-view],button[data-filter]');if(!button)return;
  if(button.dataset.view){setView(button.dataset.view);return;}
  if(button.dataset.filter){filter=button.dataset.filter;renderCollection();return;}
  const action=button.dataset.action,id=button.dataset.id,recipe=recipeFor(id);
  try {
    if(action==='close')closeModal();
    else if(action==='retry')load();
    else if(action==='browse'){if(modal.open)closeModal();setView('collection',true);}
    else if(action==='pantry')setView('pantry',true);
    else if(action==='clear-filters'){filter='all';search='';$('#search').value='';setView('collection');}
    else if(action==='detail')showDetail(recipe);
    else if(action==='log')logRecipe(recipe);
    else if(action==='photo')photoModal(recipe);
    else if(action==='entry-photo'){const entry=state.entries.find(e=>e.id===id);photoModal(recipeFor(entry.recipeId),id);}
    else if(action==='add-recipe')editRecipe();
    else if(action==='edit-recipe')editRecipe(recipe);
    else if(action==='add-alias')editRecipe(null,id);
    else if(action==='undo-latest'){const entry=latestEntryFor(id);if(entry)await undoPour(entry.id);}
    else if(action==='undo-entry')await undoPour(id);
    else if(action==='add-ingredient'){
      if($$('.ingredient-input').length>=40)return;
      $('#ingredient-rows').insertAdjacentHTML('beforeend',ingredientRow());$$('.ingredient-input').at(-1).querySelector('input').focus();
    }
    else if(action==='remove-ingredient')button.closest('.ingredient-input').remove();
    else if(action==='favorite'){
      const value=!state.favorites.includes(id);button.disabled=true;
      await post('/api/favorites',{recipeId:id,value});
      state.favorites=value?[...state.favorites,id]:state.favorites.filter(i=>i!==id);render();
    }
    else if(action==='add-pantry')pantryModal();
    else if(action==='remove-pantry'){button.disabled=true;await api('/api/pantry/'+id,{method:'DELETE'});await refresh();}
    else if(action==='delete-recipe')confirmDeleteRecipe(recipe);
    else if(action==='keep-recipe')showDetail(recipe);
    else if(action==='confirm-delete-recipe'){
      button.disabled=true;await api('/api/recipes/'+id,{method:'DELETE'});
      if(activeTrack?.id===id)await dismissPlayer();
      closeModal();modalRecipe=null;await refresh();toast('Cocktail deleted.');
    }
    else if(action==='delete-entry')confirmDeleteEntry(id);
    else if(action==='confirm-delete') {button.disabled=true;await api('/api/entries/'+id,{method:'DELETE'});closeModal();await refresh();toast('Journal entry removed.');}
    else if(action==='settings'||action==='music')settingsModal();
    else if(action==='connect')await connectMusic(button);
    else if(action==='disconnect'){button.disabled=true;await music.pause();await music.unauthorize();if(activeProvider==='apple'){++playbackGeneration;playing=false;}updateMusicStatus();settingsModal();renderPlayer();}
    else if(action==='play')await playPairing(recipe);
    else if(action==='player-play')await playPairing(activeTrack);
    else if(action==='pause'){await pausePlayers();playing=false;renderPlayer();}
    else if(action==='dismiss-player')await dismissPlayer();
    else if(action==='export'){
      const blob=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='shake-it-up-journal-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
    }
  }catch(error){toast(error.message,true);const target=$('.form-error',modal);if(target)target.textContent=error.message;}
  finally{button.disabled=false;}
});
$('#search').addEventListener('input',e=>{search=e.target.value;renderCollection();});
document.addEventListener('change',event=>{
  if(event.target.id==='provider-select'){preferredProvider=event.target.value;try{localStorage.setItem('shake-provider',preferredProvider);}catch{}updateMusicStatus();settingsModal();$('#provider-select')?.focus();}
  if(event.target.id==='autoplay-toggle'){autoplay=event.target.checked;try{localStorage.setItem('shake-autoplay',String(autoplay));}catch{}}
  if(event.target.id==='photo-input'){
    const file=event.target.files[0],preview=$('#photo-preview');preview.replaceChildren();
    if(!file)return;
    if(file.size>4*1024*1024){event.target.value='';toast('Choose a photo under 4 MB.',true);return;}
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){event.target.value='';toast('Choose a JPG, PNG, or WebP photo.',true);return;}
    const img=document.createElement('img');img.className='upload-preview';img.alt='Preview of your cocktail photo';const url=URL.createObjectURL(file);img.onload=()=>URL.revokeObjectURL(url);img.onerror=()=>URL.revokeObjectURL(url);img.src=url;preview.append(img);
  }
});

document.addEventListener('submit',async event=>{
  const form=event.target;if(!['recipe-form','log-form','photo-form','pantry-form'].includes(form.id))return;
  event.preventDefault();
  const submit=$('[type=submit]',form),errorBox=$('.form-error',form),data=new FormData(form);errorBox.textContent='';submit.disabled=true;
  const original=submit.innerHTML;submit.textContent='Saving…';
  try {
    if(form.id==='recipe-form'){
      const ingredients=$$('.ingredient-input',form).map(row=>({name:$('[name=ingredient-name]',row).value,amount:$('[name=ingredient-amount]',row).value})).filter(i=>i.name.trim()||i.amount.trim());
      if(ingredients.some(i=>!i.name.trim()))throw new Error('Add a name for each ingredient.');
      const isNew=form.dataset.new==='true';
      const recipe={...modalRecipe,name:data.get('name'),glass:data.get('glass'),ingredients,method:data.get('method'),notes:data.get('notes'),sameAsId:data.get('sameAsId')||null,song:{title:data.get('song'),artist:data.get('artist'),album:data.get('album'),url:data.get('url'),youtubeUrl:data.get('youtubeUrl')}};
      const response=await post('/api/recipes',recipe);closeModal();await refresh();
      if(isNew)setView(isOther(response.recipe)?'others':'collection');showDetail(recipeFor(response.recipe.id)||response.recipe);
      toast(response.merged?'Saved in '+response.recipe.name+'’s notes.':'Cocktail saved.');
    }
    else if(form.id==='pantry-form'){
      const name=String(data.get('name')).trim();
      const existing=state.pantry.find(i=>normalize(i.name)===normalize(name));
      await post('/api/pantry',{id:existing?.id||crypto.randomUUID(),name,quantity:data.get('quantity')});closeModal();await refresh();toast('Added to your bar cart.');
    }
    else {
      const recipe=modalRecipe;let madeEntryId=null;
      if(form.id==='log-form'){
        data.set('id',form.dataset.id);data.set('recipeId',recipe.id);
        const photo=data.get('photo');if(photo instanceof File&&!photo.size)data.delete('photo');
        const saved=await api('/api/entries',{method:'POST',body:data});madeEntryId=saved.id;
      } else {
        const photo=data.get('photo');if(!(photo instanceof File)||!photo.size)throw new Error('Choose a photo first.');
        data.set('id',form.dataset.id);
        if(data.get('entryId')==='new'){
          data.set('recipeId',recipe.id);data.set('date',today());data.set('note','');data.set('rating','0');
          const saved=await api('/api/entries',{method:'POST',body:data});madeEntryId=saved.id;
        }else await api('/api/photos',{method:'POST',body:data});
      }
      closeModal();toast(form.id==='photo-form'?'Photo saved. A little memory, bottled.':'Made it! One more memory in your cocktail era.',false,madeEntryId?{label:'Undo',entryId:madeEntryId}:null);
      // Music is a separate side effect: no music error can undo or retry a saved pour.
      void playPairing(recipe,true);
      try{await refresh();}catch{toast('Saved. Refresh the page to see your latest pour.');}
    }
  }catch(error){if(form.isConnected)errorBox.textContent=error.message;else toast(error.message,true);}
  finally{submit.disabled=false;submit.innerHTML=original;}
});

const initial=location.hash.slice(1);if(['collection','others','journal','pantry'].includes(initial))view=initial;
load();
