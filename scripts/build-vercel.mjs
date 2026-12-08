import {readFile,readdir} from 'node:fs/promises';
import {connectNeon} from '../server/neon-storage.mjs';

const connectionString=process.env.DATABASE_URL||process.env.POSTGRES_URL;
if(!connectionString){
  console.log('Website prepared. Connect Neon Postgres and set JOURNAL_PASSWORD in Vercel, then redeploy to enable the private journal.');
}else{
  const {DB}=await connectNeon(connectionString);
  await DB.prepare('CREATE TABLE IF NOT EXISTS journal_migrations (name TEXT PRIMARY KEY)').run();
  for(const name of (await readdir(new URL('../drizzle/',import.meta.url))).filter(n=>n.endsWith('.sql')).sort()){
    if(await DB.prepare('SELECT name FROM journal_migrations WHERE name = ?').bind(name).first())continue;
    const statement=(await readFile(new URL('../drizzle/'+name,import.meta.url),'utf8')).trim();
    await DB.batch([
      DB.prepare(statement),
      DB.prepare('INSERT INTO journal_migrations (name) VALUES (?)').bind(name)
    ]);
    console.log('Applied database migration: '+name);
  }
  console.log('Vercel website and persistent journal are ready.');
}
