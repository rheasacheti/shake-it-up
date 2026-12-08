import {createHash,createHmac,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import worker,{SECURITY} from '../worker/index.js';
import {BOOK,CATALOG} from '../worker/catalog.js';
import {connectNeon} from './neon-storage.mjs';

const COOKIE='__Host-shake-visitor';
const LEGACY_COOKIE='__Host-shake-session';
const SESSION_SECONDS=365*24*60*60;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
function secure(response){const headers=new Headers(response.headers);for(const [key,value] of Object.entries(SECURITY))headers.set(key,value);return new Response(response.body,{status:response.status,headers});}
function cookieValue(request,name){return (request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1);}
function digest(value){return createHash('sha256').update(value).digest('hex');}
function legacyOwner(request,env,now){
  const token=cookieValue(request,LEGACY_COOKIE),key=env.SESSION_SECRET||env.JOURNAL_PASSWORD;
  if(!token||!key||token.length>1000)return null;
  const [payload,signature,...extra]=token.split('.');if(!payload||!signature||extra.length)return null;
  const expected=createHmac('sha256',key).update(payload).digest('base64url');
  if(!timingSafeEqual(Buffer.from(digest(signature),'hex'),Buffer.from(digest(expected),'hex')))return null;
  try{const data=JSON.parse(Buffer.from(payload,'base64url'));return data.owner==='journal-owner'&&Number.isInteger(data.exp)&&data.exp>now?'journal-owner':null;}catch{return null;}
}
function publicCollection(){return {book:BOOK,recipes:CATALOG,entries:[],photos:[],favorites:[],pantry:[],storageAvailable:false};}

export function createVercelHandler({env=process.env,storageFactory=connectNeon,clock=()=>Math.floor(Date.now()/1000)}={}){
  let storagePromise;
  const connectionString=()=>env.DATABASE_URL||env.POSTGRES_URL;
  async function storage(){if(!storagePromise)storagePromise=storageFactory(connectionString()).catch(error=>{storagePromise=null;throw error;});return storagePromise;}
  return {
    async fetch(original){
      try{
        const url=new URL(original.url),route=url.searchParams.get('route');
        if(url.pathname==='/api/index'&&route){url.pathname='/api/'+route;url.searchParams.delete('route');}
        // Existing bookmarks and old open tabs go straight to the collection.
        if(url.pathname==='/login'||url.pathname==='/api/auth/login')return secure(new Response(null,{status:303,headers:{Location:'/','Cache-Control':'no-store'}}));
        const request=new Request(url,original);
        if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)return secure(json({error:'Open the journal to make this change.'},403));
        if(!connectionString())return secure(url.pathname==='/api/state'&&request.method==='GET'?json(publicCollection()):json({error:'Saving needs the journal database. Connect Neon in Vercel and redeploy.'},503));
        const {DB,BUCKET}=await storage(),now=clock();
        let user=null,newCookie=null;
        const token=cookieValue(request,COOKIE);
        if(token&&/^[A-Za-z0-9_-]{43}$/.test(token)){
          const session=await DB.prepare('SELECT user_id FROM visitor_sessions WHERE token_hash = ? AND expires_at > ?').bind(digest(token),now).first();
          user=session?.user_id||null;
        }
        if(!user){
          if(url.pathname!=='/api/state'||request.method!=='GET')return secure(json({error:'Refresh the page to open your journal.'},401));
          if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.has('origin')&&request.headers.get('origin')!==url.origin))return secure(json({error:'Open the journal to get started.'},403));
          // An authenticated old session keeps its existing journal and photos.
          user=legacyOwner(request,env,now)||'visitor-'+randomUUID();
          const newToken=randomBytes(32).toString('base64url');
          await DB.prepare('INSERT INTO visitor_sessions (token_hash,user_id,expires_at) VALUES (?,?,?)').bind(digest(newToken),user,now+SESSION_SECONDS).run();
          newCookie=COOKIE+'='+newToken+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+SESSION_SECONDS;
        }
        const headers=new Headers(request.headers);
        for(const name of [...headers.keys()])if(name.startsWith('oai-authenticated-user-'))headers.delete(name);
        headers.set('oai-authenticated-user-id',user);
        let response=await worker.fetch(new Request(url,{...(!['GET','HEAD'].includes(request.method)?{body:request.body,duplex:'half'}:{}),method:request.method,headers}),{...env,DB,BUCKET});
        if(url.pathname==='/api/state'&&response.ok){const data=await response.json();data.storageAvailable=true;response=json(data);}
        if(newCookie){const responseHeaders=new Headers(response.headers);responseHeaders.append('Set-Cookie',newCookie);response=new Response(response.body,{status:response.status,headers:responseHeaders});}
        return secure(response);
      }catch{return secure(json({error:'Your journal could not be reached. Please try again.'},503));}
    }
  };
}
