import './build.mjs';
import { createServer } from 'node:http';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createDatabase,createFileBucket } from './local-storage.mjs';
import worker from '../dist/server/index.js';

try{process.loadEnvFile();}catch(error){if(error.code!=='ENOENT')throw error;}
const root=resolve(import.meta.dirname,'..','.local-data');await mkdir(root,{recursive:true});
const env={...process.env,DB:createDatabase(resolve(root,'journal.sqlite')),BUCKET:createFileBucket(resolve(root,'photos'))};
const port=Number(process.env.SHAKE_PORT||3000);
const origin='http://127.0.0.1:'+port;
createServer(async(req,res)=>{
  try{
    const headers=new Headers();
    for(const [name,value] of Object.entries(req.headers))if(value)headers.set(name,Array.isArray(value)?value.join(','):value);
    // Loopback-only identity. This helper is never included in the hosted Worker.
    headers.set('oai-authenticated-user-id','local-developer');
    if(req.method!=='GET'&&req.method!=='HEAD'){
      if(headers.get('origin')&&headers.get('origin')!==origin){res.writeHead(403);res.end('Invalid origin');return;}
      headers.set('origin',origin);
    }
    const request=new Request(new URL(req.url,origin),{method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:req,duplex:'half'}:{})});
    const response=await worker.fetch(request,env);
    res.writeHead(response.status,Object.fromEntries(response.headers));
    if(response.body)for await(const chunk of response.body)res.write(chunk);
    res.end();
  }catch{res.writeHead(500);res.end('Local server error');}
}).listen(port,'127.0.0.1',()=>console.log('Shake It Up is running at '+origin));
