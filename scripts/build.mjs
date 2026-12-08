import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname,'..');
const assets = {};
for (const [name,type] of [['index.html','text/html; charset=utf-8'],['app.js','application/javascript; charset=utf-8'],['style.css','text/css; charset=utf-8'],['favicon.svg','image/svg+xml']]) {
  assets['/'+name] = {body:await readFile(resolve(root,'public',name),'utf8'), type};
}
const catalog = (await readFile(resolve(root,'worker/catalog.js'),'utf8')).replaceAll('export const ','const ');
const worker = (await readFile(resolve(root,'worker/index.js'),'utf8')).replace("import { BOOK, CATALOG } from './catalog.js';",catalog).replace('const ASSETS = {};','const ASSETS = '+JSON.stringify(assets)+';');
await rm(resolve(root,'dist'),{recursive:true,force:true});
await mkdir(resolve(root,'dist/server'),{recursive:true});
await mkdir(resolve(root,'dist/.openai'),{recursive:true});
await writeFile(resolve(root,'dist/server/index.js'),worker);
await cp(resolve(root,'.openai/hosting.json'),resolve(root,'dist/.openai/hosting.json'));
await cp(resolve(root,'drizzle'),resolve(root,'dist/drizzle'),{recursive:true});
console.log('Built Worker, embedded web assets, and database migrations.');
