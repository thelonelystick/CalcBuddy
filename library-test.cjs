// Run against an isolated server and in-memory database.
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const path=require('node:path')
const port=15271,origin='http://127.0.0.1:'+port
const child=spawn(process.execPath,[path.join(__dirname,'server.cjs')],{windowsHide:true,env:{...process.env,PORT:String(port),CALCBUDDY_HOST:'127.0.0.1',CALCBUDDY_ORIGIN:origin,CALCBUDDY_DB:':memory:'}})
child.stderr.pipe(process.stderr)
const timeout=setTimeout(()=>{child.kill();process.exitCode=1},18000)
function student(){
 let cookie=''
 return async(action,params={},bytes)=>{
  const headers={'X-CalcBuddy':'1',cookie,origin}
  if(bytes)headers['X-Filename']='lesson.png'
  const result=await fetch(origin+'/library?action='+action+(bytes?'&id='+params.id:''),{method:'POST',headers,body:bytes||JSON.stringify(params)})
  if(result.headers.has('set-cookie'))cookie=result.headers.get('set-cookie').split(';')[0]
  if(!result.ok)throw Error((await result.json()).error)
  return action==='read'?Buffer.from(await result.arrayBuffer()):result.json()
 }
}
child.stdout.once('data',async()=>{
 try{
  const a=student(),b=student(),c=student()
  const {me}=await a('home'),peer=(await b('home')).me
  assert.notEqual(me.id,peer.id);assert.notEqual(me.name,peer.name)
  assert.equal((await a('home')).me.id,me.id)
  await assert.rejects(b('rename',{name:me.name}))
  const f=await a('create',{title:'Sample folder',access:'private'}),id=f.id
  assert.equal(f.code,null)
  await assert.rejects(b('open',{id}))
  await assert.rejects(b('join',{id}))
  await assert.rejects(b('lookup',{query:me.id}))
  const invite=await a('access',{id,access:'invite'})
  const query=invite.code
  assert.equal((await b('lookup',{query}))[0].id,id)
  await assert.rejects(b('join',{id,query:'wrong'}))
  await b('join',{id,query})
  await assert.rejects(b('access',{id,access:'public'}))
  await assert.rejects(b('add',{id},Buffer.from('not a photo')))
  const img=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aXcAAAAASUVORK5CYII=','base64')
  let result=await b('add',{id},img)
  const file=result.files[0].id
  assert.equal((await a('open',{id})).files[0].author,peer.name)
  assert.deepEqual(await a('read',{id,file}),img)
  await assert.rejects(c('read',{id,file}))
  await a('access',{id,access:'public'})
  assert.equal((await c('lookup',{query:me.id}))[0].id,id)
  assert.equal((await c('lookup',{query:'@'+me.name}))[0].id,id)
  await c('join',{id})
  await assert.rejects(c('remove',{id,file}))
  await c('leave',{id})
  await assert.rejects(c('read',{id,file}))
  await a('access',{id,access:'private'})
  await assert.rejects(b('read',{id,file}))
  await assert.rejects(b('lookup',{query}))
  await a('remove',{id,file})
  await a('deleteFolder',{id})
  await assert.rejects(a('open',{id}))
  console.log('Passed three-student sharing, isolation, identity, upload, lookup, revocation and removal tests.')
 }catch(e){console.error(e);process.exitCode=1}finally{clearTimeout(timeout);child.kill()}
})
