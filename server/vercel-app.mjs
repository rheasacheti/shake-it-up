import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import worker,{SECURITY} from '../worker/index.js';
import {connectNeon} from './neon-storage.mjs';

const COOKIE='__Host-shake-session';
const SESSION_SECONDS=30*24*60*60;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
function secure(response){const headers=new Headers(response.headers);for(const [key,value] of Object.entries(SECURITY))headers.set(key,value);return new Response(response.body,{status:response.status,headers});}
function equal(a,b){return timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());}
function secret(env){return env.SESSION_SECRET||env.JOURNAL_PASSWORD;}
function signature(value,env){return createHmac('sha256',secret(env)).update(value).digest('base64url');}
function sessionCookie(env,now){const payload=Buffer.from(JSON.stringify({owner:'journal-owner',exp:now+SESSION_SECONDS})).toString('base64url');return payload+'.'+signature(payload,env);}
function authorized(request,env,now){
  const cookies=request.headers.get('cookie')||'';
  const token=cookies.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if(!token||token.length>1000)return false;
  const parts=token.split('.');if(parts.length!==2||!equal(parts[1],signature(parts[0],env)))return false;
  try{const data=JSON.parse(Buffer.from(parts[0],'base64url'));return data.owner==='journal-owner'&&Number.isInteger(data.exp)&&data.exp>now&&data.exp<=now+SESSION_SECONDS;}catch{return false;}
}
function loginPage(message='',status=200,{setup=false,steps=[]}={}){
  // Only fixed application messages enter this HTML; no request input is echoed.
  const heading=setup?'One setup step left.':'Your cocktail era.<br>Your little journal.';
  const introduction=setup?'Finish setting up your journal to save your cocktails, photos, and memories.':'Unlock your recipes, photos, and memories.';
  const controls=setup
    ? `<ol class="setup-steps">${steps.map(step=>`<li>${step}</li>`).join('')}</ol><a class="button button-blue" href="https://vercel.com/dashboard" target="_blank" rel="noopener noreferrer">Open Vercel dashboard</a><a class="setup-recheck" href="/login">Check setup again</a>`
    : '<form method="post" action="/login"><label class="field"><span>Journal passphrase</span><input type="password" name="password" required maxlength="256" autocomplete="current-password" autofocus></label><button class="button button-blue" type="submit">Open my journal</button></form><p class="login-note">Your passphrase is set in this project’s Vercel environment variables.</p>';
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${setup?'Finish setup':'Open your journal'} · Shake It Up</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/style.css"></head><body class="login-page"><main class="login-card"><p class="eyebrow">SHAKE IT UP ✦</p><h1>${heading}</h1><p>${introduction}</p>${message?`<div class="info-banner" role="status">${message}</div>`:''}${controls}</main></body></html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

export function createVercelHandler({env=process.env,storageFactory=connectNeon,clock=()=>Math.floor(Date.now()/1000)}={}){
  let storagePromise;
  const connectionString=()=>env.DATABASE_URL||env.POSTGRES_URL;
  async function storage(){if(!storagePromise)storagePromise=storageFactory(connectionString()).catch(error=>{storagePromise=null;throw error;});return storagePromise;}
  return {
    async fetch(original){
      try{
        const url=new URL(original.url);
        // Vercel may expose either the original route or the rewrite destination.
        const route=url.searchParams.get('route');
        if(url.pathname==='/api/index'&&route){url.pathname='/api/'+route;url.searchParams.delete('route');}
        if(url.pathname==='/login')url.pathname='/api/auth/login';
        const request=new Request(url,original);
        const now=clock();
        const configured=typeof env.JOURNAL_PASSWORD==='string'&&env.JOURNAL_PASSWORD.length>=12&&env.JOURNAL_PASSWORD.length<=256;
        if(url.pathname==='/api/auth/login'){
          if(!configured)return secure(loginPage('Set JOURNAL_PASSWORD to a private passphrase of at least 12 characters in Vercel, then redeploy.',503,{setup:true,steps:[
            'Open this project in Vercel and select Settings, then Environment Variables.',
            'Set JOURNAL_PASSWORD to your private passphrase and select Production.',
            'Redeploy the project, then return here to sign in.'
          ]}));
          if(!connectionString())return secure(loginPage('This deployment has no database connection yet. Your passphrase has not been checked.',503,{setup:true,steps:[
            'Open this project in Vercel, select Storage, then Create Database.',
            'Choose Neon Postgres and connect it to this project with Production selected. Keep the default environment-variable names.',
            'If Neon is already connected, check that DATABASE_URL or POSTGRES_URL is available in this project’s Production environment.',
            'Redeploy the project so it receives the connection, then return here to sign in.'
          ]}));
          if(request.method==='GET')return secure(loginPage());
          if(request.method!=='POST')return secure(json({error:'Method not allowed.'},405));
          if(request.headers.get('origin')!==url.origin)return secure(json({error:'Open your journal to sign in.'},403));
          if(Number(request.headers.get('content-length'))>2048)return secure(loginPage('Check your passphrase and try again.',400));
          const reader=request.body?.getReader();let bytes=0;const chunks=[];
          if(reader)while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>2048){await reader.cancel();return secure(loginPage('Check your passphrase and try again.',400));}chunks.push(value);}
          const form=new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
          const password=form.get('password')||'';
          const {DB}=await storage();
          const ip=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-forwarded-for')||'unknown';
          const key=createHmac('sha256',secret(env)).update(ip.split(',')[0].trim()).digest('hex');
          const attempt=await DB.prepare('INSERT INTO login_attempts (key_hash,window_start,failures) VALUES (?,?,1) ON CONFLICT(key_hash) DO UPDATE SET window_start=CASE WHEN login_attempts.window_start < ? THEN excluded.window_start ELSE login_attempts.window_start END, failures=CASE WHEN login_attempts.window_start < ? THEN 1 ELSE login_attempts.failures+1 END RETURNING failures').bind(key,now,now-900,now-900).first();
          if(attempt.failures>10)return secure(loginPage('Too many attempts. Try again in 15 minutes.',429));
          if(!password||password.length>256||!equal(password,env.JOURNAL_PASSWORD))return secure(loginPage('That passphrase did not match. Try again.',401));
          await DB.prepare('DELETE FROM login_attempts WHERE key_hash = ?').bind(key).run();
          return secure(new Response(null,{status:303,headers:{Location:'/', 'Set-Cookie':COOKIE+'='+sessionCookie(env,now)+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+SESSION_SECONDS,'Cache-Control':'no-store'}}));
        }
        if(!configured||!authorized(request,env,now))return secure(json({error:'Unlock your personal cocktail journal.',signIn:'/login'},401));
        if(url.pathname==='/api/auth/logout'){
          if(request.method!=='POST'||request.headers.get('origin')!==url.origin)return secure(json({error:'Open your journal to sign out.'},403));
          return secure(new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json','Set-Cookie':COOKIE+'=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0','Cache-Control':'no-store'}}));
        }
        if(!connectionString())return secure(json({error:'Connect Neon Postgres in Vercel Storage and redeploy to finish setting up your journal.'},503));
        const headers=new Headers(request.headers);
        // External callers can never supply the trusted hosted identity header.
        for(const name of [...headers.keys()])if(name.startsWith('oai-authenticated-user-'))headers.delete(name);
        headers.set('oai-authenticated-user-id','journal-owner');
        const storageEnv=await storage();
        const response=await worker.fetch(new Request(url,{...(!['GET','HEAD'].includes(request.method)?{body:request.body,duplex:'half'}:{}),method:request.method,headers}),{...env,...storageEnv});
        if(url.pathname==='/api/state'&&response.ok){
          const data=await response.json();data.signOut='/api/auth/logout';
          return secure(json(data));
        }
        return response;
      }catch{return secure(json({error:'Your journal could not be reached. Check the database connection and try again.'},503));}
    }
  };
}
