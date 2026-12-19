'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {randomBytes}=require('node:crypto')
const {DatabaseSync}=require('node:sqlite')
const Drive=require('./drive-core.js')
const staticFiles={'index.html':'text/html','style.css':'text/css','app.js':'text/javascript','drive-core.js':'text/javascript','library.js':'text/javascript','CalcBuddy.html':'text/html','manifest.webmanifest':'application/manifest+json','assets/favicon.png':'image/png','assets/favicon.ico':'image/x-icon','assets/calcbuddy-logo.png':'image/png','assets/icon-16.png':'image/png','assets/icon-32.png':'image/png','assets/icon-180.png':'image/png','assets/icon-192.png':'image/png','assets/icon-512.png':'image/png'}
const host=process.env.CALCBUDDY_HOST||'127.0.0.1',port=Number(process.env.PORT||4173)
const db=new DatabaseSync(process.env.CALCBUDDY_DB||path.join(__dirname,'.library.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS library (id INTEGER PRIMARY KEY, data TEXT);CREATE TABLE IF NOT EXISTS sessions (key TEXT PRIMARY KEY, student TEXT);CREATE TABLE IF NOT EXISTS uploads (id TEXT PRIMARY KEY, data BLOB)')
db.prepare('INSERT OR IGNORE INTO library VALUES(1,?)').run(JSON.stringify(Drive.seed()))
function send(res,status,body){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
 res.end(JSON.stringify(body))
}
function transact(session,action,params,bytes,res){
 db.exec('BEGIN IMMEDIATE')
 try{
  const state=JSON.parse(db.prepare('SELECT data FROM library WHERE id=1').get().data)
  let id=db.prepare('SELECT student FROM sessions WHERE key=?').get(session)?.student
  const first=!id
  if(!id){
   id=Drive.newStudent(state)
   const token=randomBytes(32).toString('hex')
   db.prepare('INSERT INTO sessions VALUES(?,?)').run(token,id)
   res.setHeader('Set-Cookie','cb_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000'+(process.env.CALCBUDDY_ORIGIN?.startsWith('https:')?'; Secure':''))
  }
  let toDelete=[]
  if(action==='deleteFolder')toDelete=state.folders.find(f=>f.id===params.id)?.files||[]
  if(action==='add'){
   params.type=Drive.typeOf(bytes);params.size=bytes.length
   if(db.prepare('SELECT COALESCE(SUM(length(data)),0) AS total FROM uploads').get().total+bytes.length>1024**3)throw Error('This server is out of upload space.')
  }
  const value=Drive.run(state,id,action,params)
  if(action==='add')db.prepare('INSERT INTO uploads VALUES(?,?)').run(value.files[0].id,bytes)
  if(action==='remove')toDelete=[{id:params.file}]
  for(const file of toDelete)db.prepare('DELETE FROM uploads WHERE id=?').run(file.id)
  if(first||!['home','open','lookup','read'].includes(action))db.prepare('UPDATE library SET data=? WHERE id=1').run(JSON.stringify(state))
  const data=action==='read'?db.prepare('SELECT data FROM uploads WHERE id=?').get(value.id)?.data:null
  if(action==='read'&&!data)throw Error('File missing.')
  db.exec('COMMIT')
  return {value,data}
 }catch(e){db.exec('ROLLBACK');throw e}
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
 const url=new URL(req.url,'http://localhost')
 const local=['127.0.0.1:'+port,'localhost:'+port]
 if(process.env.CALCBUDDY_ORIGIN?req.headers.host!==new URL(process.env.CALCBUDDY_ORIGIN).host:!local.includes(req.headers.host))return send(res,403,{error:'Unknown host.'})
 if(req.method==='GET'){
  const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
  if(!Object.hasOwn(staticFiles,file))return send(res,404,{error:'Not found.'})
  if(file==='CalcBuddy.html'){res.writeHead(302,{Location:'/'});return res.end()}
  res.writeHead(200,{'Content-Type':staticFiles[file]+'; charset=utf-8'})
  return res.end(fs.readFileSync(path.join(__dirname,file)))
 }
 if(req.method!=='POST'||url.pathname!=='/library'||req.headers['x-calcbuddy']!=='1')return send(res,403,{error:'Invalid request.'})
 const origin=process.env.CALCBUDDY_ORIGIN||'http://'+req.headers.host
 if(req.headers.origin&&req.headers.origin!==origin)return send(res,403,{error:'Use the same CalcBuddy server.'})
 const action=url.searchParams.get('action'),limit=action==='add'?Drive.maxBytes:4096
 if(Number(req.headers['content-length'])>limit)return send(res,413,{error:'File or request too large.'})
 try{
  let size=0,chunks=[]
  for await(const chunk of req){size+=chunk.length;if(size>limit)return send(res,413,{error:'File or request too large.'});chunks.push(chunk)}
  const bytes=Buffer.concat(chunks)
  const params=action==='add'?{id:url.searchParams.get('id'),name:decodeURIComponent(req.headers['x-filename']||'')} : JSON.parse(bytes.toString()||'{}')
  const session=req.headers.cookie?.match(/(?:^|; *)cb_session=([a-f0-9]{64})(?:;|$)/)?.[1]||''
  const {value,data}=transact(session,action,params,bytes,res)
  if(action==='read'){
   res.writeHead(200,{'Content-Type':value.type,'Content-Disposition':'attachment','Content-Length':data.length,'Content-Security-Policy':"sandbox; default-src 'none'"})
   return res.end(data)
  }
  send(res,200,value)
 }catch(e){send(res,400,{error:e.code||e instanceof SyntaxError||e instanceof TypeError?'Unable to process that request.':e.message})}
})
server.listen(port,host,()=>console.log('CalcBuddy running at '+(process.env.CALCBUDDY_ORIGIN||'http://'+host+':'+port)))

