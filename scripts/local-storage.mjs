// Local development/test adapter only. Production uses Cloudflare D1 and R2.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

export function createDatabase(filename = ':memory:') {
  const db = new DatabaseSync(filename);
  db.exec('CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)');
  for (const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort()) {
    if(db.prepare('SELECT name FROM local_migrations WHERE name = ?').get(file))continue;
    db.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
    db.prepare('INSERT INTO local_migrations (name) VALUES (?)').run(file);
  }
  function prepare(sql) {
    let values=[];
    const stmt={
      bind(...args){values=args;return stmt;},
      async first(){return db.prepare(sql).get(...values) || null;},
      async all(){return {results:db.prepare(sql).all(...values),success:true};},
      async run(){return {success:true,meta:db.prepare(sql).run(...values)};},
      execute(){const prepared=db.prepare(sql);return sql.trim().toUpperCase().startsWith('SELECT') ? {results:prepared.all(...values),success:true}:{success:true,results:[],meta:prepared.run(...values)};}
    };return stmt;
  }
  return { prepare, async batch(statements){db.exec('BEGIN');try{const results=statements.map(s=>s.execute());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}},close(){db.close();} };
}
export function createFileBucket(directory) {
  function path(key){if(!/^[a-f0-9]{64}\/[a-z0-9-]{1,90}$/i.test(key))throw new Error('Invalid local photo key');return resolve(directory,key);}
  return {
    async put(key,bytes){const target=path(key);await mkdir(resolve(target,'..'),{recursive:true});await writeFile(target,new Uint8Array(bytes));},
    async get(key){try{return {body:await readFile(path(key))};}catch(error){if(error.code==='ENOENT')return null;throw error;}},
    async delete(keys){for(const key of Array.isArray(keys)?keys:[keys])await rm(path(key),{force:true});}
  };
}
