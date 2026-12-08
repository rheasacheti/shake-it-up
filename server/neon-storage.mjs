// Translate the app's small prepared-query interface to Neon PostgreSQL.
// The driver is injected for tests; production loads the official Neon SDK.
export function createNeonDatabase(sql) {
  function prepare(query) {
    let index=0;
    const text=query.replace(/\?/g,()=>'$'+(++index));
    let params=[];
    const statement={
      bind(...values){params=values;return statement;},
      async first(){const rows=await sql.query(text,params);return rows[0]||null;},
      async all(){return {results:await sql.query(text,params),success:true};},
      async run(){await sql.query(text,params);return {success:true};},
      operation(){return sql.query(text,params);}
    };return statement;
  }
  return {prepare,async batch(statements){const results=await sql.transaction(statements.map(s=>s.operation()));return results.map(results=>({results,success:true}));}};
}
export function createPostgresBucket(DB) {
  return {
    async put(key,bytes){
      await DB.prepare('INSERT INTO uploaded_objects (object_key,object_data) VALUES (?,?) ON CONFLICT(object_key) DO UPDATE SET object_data=excluded.object_data').bind(key,Buffer.from(bytes).toString('base64')).run();
    },
    async get(key){const row=await DB.prepare('SELECT object_data FROM uploaded_objects WHERE object_key = ?').bind(key).first();return row?{body:Buffer.from(row.object_data,'base64')}:null;},
    async delete(keys){const list=Array.isArray(keys)?keys:[keys];if(list.length)await DB.batch(list.map(key=>DB.prepare('DELETE FROM uploaded_objects WHERE object_key = ?').bind(key)));}
  };
}
export async function connectNeon(connectionString) {
  const {neon}=await import('@neondatabase/serverless');
  const sql=neon(connectionString);
  const DB=createNeonDatabase(sql);
  return {DB,BUCKET:createPostgresBucket(DB)};
}
