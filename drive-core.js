// Shared by the SQLite service and the standalone, single-browser edition.
const Drive = (()=>{
 const maxBytes=10*1024*1024
 const seed=()=>({
  users:[{id:'CB-STUDY',name:'CalcBuddy'}],
  folders:[
   ['CALC','Calculus essentials','taylor lagrange parts derivatives',0],
   ['ALG','Linear algebra','eigen rank det',1],
   ['CODE','Algorithm basics','Fibonacci LCM GCD Binary',2]
  ].map(([id,title,refs,color])=>({id:'starter-'+id,owner:'CB-STUDY',title,color,access:'public',code:'DR-'+id+'-STUDY',members:[],refs:refs.split(' '),files:[]}))
 })
 const random=(length=16)=>Array.from(crypto.getRandomValues(new Uint8Array(length)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
 const draw=a=>a[crypto.getRandomValues(new Uint32Array(1))[0]%a.length]
 function verify(test,message='Folder unavailable or access denied.'){
  if(!test)throw new Error(message)
 }
 function newStudent(state){
  let id,name
  do{id='CB-'+random(4)+'-'+random(4)}while(state.users.some(u=>u.id===id))
  do{name=draw(['Nova','Lunar','Pixel','Maple','Indigo','Azure','Solar','Clever','Echo','Ivy','Cosmic','Coral'])+
   draw(['Owl','Panda','Fox','Otter','Finch','Koala','Lynx','Falcon','Orca','Robin','Hare','Gecko'])+random(3)}
  while(state.users.some(u=>u.name===name))
  state.users.push({id,name})
  return id
 }
 const newCode=()=>'DR-'+random(20).match(/.{4}/g).join('-')
 const clean=s=>String(s??'').trim().replace(/[\x00-\x1f\x7f]/g,'')
 const normalize=s=>clean(s).replace(/[\s@-]/g,'').toUpperCase()
 const modes=['private','invite','public']
 const member=(f,id)=>f.owner===id||f.members.includes(id)
 function run(state,id,action,p={}){
  const who=uid=>state.users.find(u=>u.id===uid)
  const me=who(id)
  verify(me&&id!=='CB-STUDY','Please reopen CalcBuddy to start a session.')
  const summary=f=>({id:f.id,title:f.title,color:f.color,access:f.access,owner:who(f.owner).name,own:f.owner===id,
    joined:member(f,id),count:f.files.length+f.refs.length,people:f.members.length+1})
  const home=()=>({me,folders:state.folders.filter(f=>f.access==='public'||member(f,id)).map(summary)})
  const details=f=>({...summary(f),code:f.access==='private'?null:f.code,refs:f.refs,
   files:f.files.map(({owner,...file})=>({...file,author:who(owner).name,canDelete:owner===id||f.owner===id}))})
  if(action==='home')return home()
  if(action==='rename'){
   const name=clean(p.name).replace(/^@/,'')
   verify(/^[a-zA-Z][a-zA-Z0-9_]{2,23}$/.test(name),'Use 3–24 letters, numbers or underscores, starting with a letter.')
   verify(!state.users.some(u=>u.id!==id&&u.name.toLowerCase()===name.toLowerCase()),'That username is taken.')
   me.name=name;return home()
  }
  if(action==='create'){
   const title=clean(p.title)
   verify(title.length>0&&title.length<=64,'Enter a folder name of up to 64 characters.')
   verify(modes.includes(p.access),'Choose a sharing option.')
   verify(state.folders.filter(f=>f.owner===id).length<100,'Folder limit reached.')
   const row={id:random(20),owner:id,title,color:state.folders.length%5,access:p.access,code:newCode(),members:[],refs:[],files:[]}
   state.folders.unshift(row);return details(row)
  }
  if(action==='lookup'){
   const q=normalize(p.query)
   verify(q.length>0,'Enter a folder ID, a student ID or a username.')
   const target=state.folders.find(f=>f.access!=='private'&&normalize(f.code)===q)
   if(target)return [summary(target)]
   const user=state.users.find(u=>normalize(u.id)===q||normalize(u.name)===q)
   const rows=state.folders.filter(f=>user&&f.owner===user.id&&f.access==='public')
   verify(rows.length,'No shared folder found. Check the ID or ask the owner for a current invite code.')
   return rows.map(summary)
  }
  const f=state.folders.find(f=>f.id===p.id)
  verify(f)
  if(action==='join'){
   verify(f.access==='public'||(f.access==='invite'&&normalize(p.query)===normalize(f.code)))
   if(!member(f,id))f.members.push(id)
   return details(f)
  }
  verify(member(f,id))
  if(action==='open')return details(f)
  if(action==='leave'){
   verify(f.owner!==id)
   f.members=f.members.filter(x=>x!==id);return home()
  }
  if(action==='access'){
   verify(f.owner===id&&modes.includes(p.access))
   if(f.access!==p.access||p.reset)f.code=newCode()
   if(p.access==='private'||p.reset)f.members=[]
   f.access=p.access
   return details(f)
  }
  if(action==='deleteFolder'){
   verify(f.owner===id)
   state.folders=state.folders.filter(x=>x.id!==f.id)
   return home()
  }
  if(action==='add'){
   verify(p.size>0&&p.size<=maxBytes,'Each file must be under 10 MB.')
   verify(['image/jpeg','image/png','image/webp','application/pdf'].includes(p.type),'Choose a JPEG, PNG, WebP or PDF file.')
   const total=state.folders.flatMap(x=>x.files).filter(x=>x.owner===id).reduce((s,x)=>s+x.size,0)
   verify(total+p.size<=100*1024*1024,'Your 100 MB upload limit has been reached.')
   const file={id:random(22),name:clean(p.name).replace(/[\\/<>]/g,'_').slice(0,120)||'Study material',type:p.type,size:p.size,owner:id,date:Date.now()}
   f.files.unshift(file);return details(f)
  }
  const file=f.files.find(x=>x.id===p.file)
  verify(file,'Material unavailable.')
  if(action==='read')return file
  if(action==='remove'){
   verify(file.owner===id||f.owner===id)
   f.files=f.files.filter(x=>x.id!==file.id);return details(f)
  }
  throw Error('Unknown request.')
 }
 function typeOf(bytes){
  const at=(pos,...sig)=>sig.every((n,i)=>bytes[pos+i]===n)
  if(at(0,255,216,255))return 'image/jpeg'
  if(at(0,137,80,78,71,13,10,26,10))return 'image/png'
  if(at(0,82,73,70,70)&&at(8,87,69,66,80))return 'image/webp'
  if(at(0,37,80,68,70,45))return 'application/pdf'
  throw Error('Unsupported file. Choose a JPEG, PNG, WebP or PDF.')
 }
 return {seed,newStudent,run,typeOf,maxBytes}
})()
if(typeof module!=='undefined')module.exports=Drive
