Object.assign(paths,{
 library:'<path d="M3 5v15M7 4v16M11 5v15M15 5l5 15M3 8h4m4 8h1"/>',
 users:'<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a4 4 0 0 1 0 7m2 3q4 1 4 6"/>',
 folder:'<path d="M2 6a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/>',
 globe:'<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>',
 photo:'<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 19 5-5 4 3 5-6 5 6"/>',
 lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
 invite:'<path d="M9 15l6-6m-4-2 3-3a5 5 0 0 1 7 7l-4 4m-4 2-3 3a5 5 0 0 1-7-7l4-4"/>',
 dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
})
const starsLogo=`<svg viewBox="0 0 36 36" width="32" height="32" fill="currentColor" aria-hidden="true"><path d="M14 6Q16 17 26 19Q16 21 14 32Q12 21 2 19Q12 17 14 6"/><path d="M26 1Q27 8 34 9Q27 10 26 17Q25 10 18 9Q25 8 26 1M28 23Q29 27 33 28Q29 29 28 34Q27 29 23 28Q27 27 28 23"/></svg>`
const floating=$('floatRoot'),fab=$('askFab'),chatPanel=document.createElement('section')
const smallScreen=matchMedia('(max-width: 760px)')
let expanded=false
chatPanel.id='askPanel';chatPanel.className='panel ask';chatPanel.setAttribute('aria-label','Ask CalcBuddy')
chatPanel.innerHTML=`<div class="between"><div class="line"><span class="sparkBadge">${starsLogo}</span><div><h2>Ask CalcBuddy</h2><small>Local math assistant</small></div></div>${ib('closeAsk','Close chat','close')}</div>
 <div id="examples"><p class="sub">Type or speak a math question.</p>
 ${['Differentiate x^2 * sin(x)','Find LCM of 12 and 18','Explain Taylor’s theorem'].map(s=>`<button class="example" data-ask="${s}">${s}</button>`).join('')}</div>
 <div id="messages" aria-live="polite"></div>
 <form class="chat" id="chat"><input id="question" aria-label="Ask a math question" placeholder="Ask a question…" autocomplete="off">${ib('mic','Voice input','mic')}<button aria-label="Send" class="primary">${icon('send')}</button></form>`
floating.appendChild(chatPanel)
fab.innerHTML=starsLogo
function placeChat(){
 const dock=page==='calc'&&!smallScreen.matches&&$('chatDock')
 const target=dock||floating
 if(chatPanel.parentNode!==target)target.append(chatPanel)
 fab.hidden=!!dock||expanded
 $('closeAsk').hidden=!!dock
 chatPanel.hidden=!dock&&!expanded
 fab.setAttribute('aria-expanded',String(expanded))
 $('messages').scrollTop=$('messages').scrollHeight
}
function toggleAsk(open){
 expanded=open;placeChat()
 if(open)$('question').focus({preventScroll:true})
 else fab.focus({preventScroll:true})
}
fab.onclick=()=>toggleAsk(true)
$('closeAsk').onclick=()=>toggleAsk(false)
bind('[data-ask]',b=>ask(b.dataset.ask))
$('mic').type='button';$('mic').onclick=voice
$('chat').onsubmit=e=>{e.preventDefault();ask($('question').value)}
smallScreen.addEventListener('change',placeChat)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded&&!modal.open)toggleAsk(false)})
function adjustChat(){
 if(!window.visualViewport)return
 const vp=window.visualViewport
 floating.style.setProperty('--keyboard',Math.max(0,innerHeight-vp.height-vp.offsetTop)+'px')
 floating.style.setProperty('--visible',vp.height+'px')
}
window.visualViewport?.addEventListener('resize',adjustChat)
window.visualViewport?.addEventListener('scroll',adjustChat)
adjustChat()

const offline=location.protocol==='file:'
let dbPromise
function localDb(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
  const req=indexedDB.open('calcbuddy-library',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('drive')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(Error('Allow browser storage to use your library.'))
 })
 return dbPromise
}
async function localRequest(action,p,blob){
 if(blob){p.size=blob.size;p.type=Drive.typeOf(new Uint8Array(await blob.slice(0,16).arrayBuffer()))}
 const db=await localDb()
 return new Promise((resolve,reject)=>{
  let value
  const tx=db.transaction('drive','readwrite'),store=tx.objectStore('drive'),req=store.get('data')
  tx.oncomplete=()=>resolve(value)
  tx.onabort=()=>reject(Error('Storage unavailable. Check free space on this device.'))
  req.onsuccess=()=>{
   try{
    const state=req.result||Drive.seed()
    if(!state.me)state.me=Drive.newStudent(state)
    const prev=action==='deleteFolder'?state.folders.find(f=>f.id===p.id)?.files:[]
    value=Drive.run(state,state.me,action,p)
    if(action==='add')store.put(blob,value.files[0].id)
    if(action==='read'){const get=store.get(p.file);get.onsuccess=()=>{value=get.result}}
    if(action==='remove')store.delete(p.file)
    if(action==='deleteFolder')prev.forEach(file=>store.delete(file.id))
    store.put(state,'data')
   }catch(e){reject(e);tx.abort()}
  }
 })
}
async function request(action,p={},blob){
 if(offline)return localRequest(action,p,blob)
 const headers={'X-CalcBuddy':'1'}
 let url='/library?action='+action
 if(blob){headers['X-Filename']=encodeURIComponent(blob.name);url+='&id='+encodeURIComponent(p.id)}
 else headers['Content-Type']='application/json'
 let res
 try{res=await fetch(url,{method:'POST',headers,body:blob||JSON.stringify(p),cache:'no-store'})}
 catch{throw Error('Library server unavailable. Reconnect and try again.')}
 if(res.ok&&action==='read')return res.blob()
 const value=await res.json().catch(()=>({error:'Start the CalcBuddy server to use sharing.'}))
 if(!res.ok||value.error)throw Error(value.error||'Request failed.')
 return value
}
const guarded=fn=>async e=>{
 const b=e?.currentTarget
 if(b?.dataset.busy)return
 if(b)b.dataset.busy='1'
 try{await fn(e)}catch(err){
  if(modal.open){
   let line=$('driveError')
   if(!line){line=document.createElement('p');line.id='driveError';line.setAttribute('role','alert');modal.append(line)}
   line.textContent=err.message
  }else toast(err.message)
 }finally{if(b)delete b.dataset.busy}
}
let directory,currentFolder=null,section='Community',searchTerm='',epoch=0
const accessLabel={private:'Private',invite:'Invite only',public:'Public'}
const accessIcon={private:'lock',invite:'invite',public:'globe'}
const accessText={private:'Only you can open this folder.',invite:'Anyone with the folder ID can join, view and add files.',public:'Anyone on this server can find the folder, join and add files.'}
const builtins=[...topics,...algorithms]
function profile(data){
 directory=data
 const me=data.me
 $('student').textContent=me.name.slice(0,2).toUpperCase()
 $('student').title='@'+me.name+' · '+me.id
}
const ready=request('home').then(profile).catch(()=>{$('student').textContent='?'})
function codeLine(label,value){
 return `<div class="codeLine"><div><small>${label}</small><strong>${esc(value)}</strong></div><button type="button" class="icon" title="Copy ${label}" aria-label="Copy ${label}" data-copy-id="${esc(value)}">${icon('copy')}</button></div>`
}
function wireCopy(){
 bind('[data-copy-id]',b=>guarded(async()=>{
  try{await navigator.clipboard.writeText(b.dataset.copyId)}
  catch{const field=document.createElement('textarea');field.value=b.dataset.copyId;(modal.open?modal:document.body).append(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw Error('Select and copy the ID manually.')}
  b.textContent='✓';setTimeout(()=>b.innerHTML=icon('copy'),1300)
 })())
}
$('student').onclick=guarded(async()=>{
 await ready
 if(!directory)profile(await request('home'))
 const me=directory.me
 popup('Student profile',`<form id="profileForm"><label>Username<input required id="handle" value="${esc(me.name)}" minlength="3" maxlength="24" pattern="[A-Za-z][A-Za-z0-9_]{2,23}" autocomplete="off"></label>
 ${codeLine('Student ID',me.id)}
 <p class="sub help">${offline?'This profile and its files are local to this browser.':'Share your ID or @username to help classmates find your public folders. Your profile is tied to this browser. Clearing cookies loses access.'}</p>
 <button class="primary">Save username</button></form>`)
 wireCopy()
 $('profileForm').onsubmit=guarded(async e=>{
  e.preventDefault()
  profile(await request('rename',{name:$('handle').value}))
  modal.close();toast('Username saved')
  if(page==='library')openLibrary()
 })
})
const folderArt=`<svg viewBox="0 0 430 248" fill="none" class="art" aria-hidden="true">
<defs>
 <linearGradient id="folderFront" x1=".1" x2=".8" y2="1"><stop stop-color="#b9a7ff"/><stop offset="1" stop-color="#8c69ff"/></linearGradient>
 <path id="shine" d="M0-13Q2-2 11 0Q2 2 0 13Q-2 2-11 0Q-2-2 0-13"/>
</defs>
<ellipse cx="224" cy="215" rx="134" ry="12" fill="#a290fc" opacity=".27"/>
<path d="M106 197C7 190 7 98 47 105C82 110 -3 175 6 80M277 186C434 217 425 89 389 124S443 131 422 65" stroke="#ab99fa" stroke-width="2" stroke-dasharray="5 7" stroke-linecap="round"/>
<g fill="#8864f1"><use href="#shine" x="73" y="66"/><use href="#shine" x="342" y="39"/><use href="#shine" x="372" y="196"/></g>
<g fill="#ffac32"><use href="#shine" x="173" y="24"/><use href="#shine" x="71" y="154"/><use href="#shine" x="365" y="87"/></g>
<g stroke="#3c2f73" stroke-linejoin="round" stroke-linecap="round" stroke-width="3" transform="rotate(-5 220 130)">
 <path d="M104 203 90 68Q89 55 101 55h68l22 21h120q12 0 12 11l7 109q1 15-16 15H118q-12 0-14-8Z" fill="#7150df"/>
 <g transform="rotate(-10 170 96)"><rect x="123" y="35" width="120" height="147" rx="8" fill="#fffdf6"/>
 <path d="M139 54h51" stroke="#916ff7" stroke-width="6"/>
 <path d="M139 71h75m-75 11h52m-52 11h75m-75 11h60" stroke="#c2b7f5" stroke-width="4"/></g>
 <g transform="rotate(17 275 96)"><rect x="219" y="39" width="108" height="105" rx="8" fill="white"/>
 <rect x="229" y="49" width="88" height="74" rx="4" fill="#c5eaff" stroke-width="2"/>
 <circle cx="293" cy="66" r="8" fill="#ffbf49" stroke="none"/>
 <path d="m230 99 29-33 35 42 22-21v35h-86Z" fill="#8367eb" stroke="none"/><path d="m246 122 44-39 26 25v14Z" fill="#51c4ac" stroke="none"/></g>
 <path d="M109 202 120 107q1-10 12-10h66l17 17h122q12 0 10 12l-16 77q-2 9-13 9H120q-11 0-11-10Z" fill="url(#folderFront)"/>
 <path d="M122 194l10-84h61" stroke="#d9ccff" stroke-width="5"/>
 <g transform="translate(226 159) rotate(5)"><circle r="32" fill="#fffdf9"/><circle cx="-8" cy="-6" r="6" fill="#9777ed"/><path d="M-21 13q1-12 13-12T5 13Z" fill="#9777ed"/><circle cx="10" cy="-5" r="5" fill="#ffc555"/><path d="M6 3q13-3 15 10H11" fill="#ffc555"/></g>
</g></svg>`
const colors=[['#8256eb','#bba7ff'],['#149b86','#74ddc0'],['#367bd9','#8abaff'],['#ef8d35','#ffd28b'],['#dc5a91','#f9accb']]
function folderIcon(x){
 const [a,b]=colors[x.color%5]
 return `<svg class="folderArt" viewBox="0 0 64 55" aria-hidden="true"><path fill="${a}" d="M3 10q0-6 6-6h14l8 7h22q6 0 6 6v29H4Z"/><rect x="9" y="14" width="44" height="18" rx="3" fill="#fff"/><path fill="${b}" d="M5 19h54q5 0 4 5l-4 22q-1 5-6 5H10q-5 0-6-5L1 24q-1-5 4-5Z"/><path d="M9 24h16" stroke="#fff" opacity=".7" stroke-linecap="round" stroke-width="3"/></svg>`
}
const plural=(n,s)=>n+' '+s+(n===1?'':'s')
function folderCard(x){
 return `<article class="folderCard"><button class="folderOpen" data-folder="${x.id}"><span class="folderHead">${folderIcon(x)}<span class="access">${icon(accessIcon[x.access])}${accessLabel[x.access]}</span></span><strong>${esc(x.title)}</strong><small>${x.own?'Owned by you':'@'+esc(x.owner)}</small></button>
 <div class="between stats"><span>${icon('file')}${plural(x.count,'file')}</span><span>${icon('users')}${plural(x.people,'member')}</span><button class="secondary mini" data-folder="${x.id}">${x.joined?'Open':'Join'}</button></div></article>`
}
function renderFolders(){
 if(!$('folderList'))return
 const entries=directory.folders.filter(x=>section==='Community'?x.access==='public':section==='Joined'?x.joined&&!x.own:x.own)
 const filtered=entries.filter(x=>(x.title+' @'+x.owner).toLowerCase().includes(searchTerm.toLowerCase()))
 $('folderList').innerHTML=filtered.map(folderCard).join('')||`<div class="empty panel">${icon('folder')}<h3>${searchTerm?'No matching folders':section==='Joined'?'No joined folders yet':'Create your first folder'}</h3><p class="sub">${searchTerm?'Try a different folder or username.':section==='Joined'?'Browse Community or enter a folder ID to join.':'Choose New folder to organize photos and PDFs.'}</p></div>`
 bind('[data-folder]',b=>enter(directory.folders.find(x=>x.id===b.dataset.folder)))
}
async function openLibrary(){
 const ticket=++epoch
 main.innerHTML='<p class="sub">Opening Library…</p>'
 try{
  await ready
  const data=await request('home')
  if(page!=='library'||epoch!==ticket)return
  profile(data)
  if(currentFolder){
   try{const row=await request('open',{id:currentFolder.id});if(epoch===ticket&&page==='library')renderFolder(row);return}
   catch{currentFolder=null}
  }
  showHome()
 }catch(e){
  if(page!=='library'||epoch!==ticket)return
  main.innerHTML=`<section class="panel empty"><h2>Library unavailable</h2><p>${esc(e.message)}</p><br><button class="secondary" id="retry">Retry</button></section>`
  $('retry').onclick=openLibrary
 }
}
function showHome(){
 const me=directory.me
 main.innerHTML=`<section class="hero driveHero"><div class="heroCopy"><h1>Library</h1><p>Organize study materials and share with classmates.</p>
 <div class="row"><button class="primary" id="createFolder">${icon('plus')}New folder</button><button class="secondary" id="joinById">${icon('invite')}Join by ID</button></div></div>${folderArt}</section>
 <div class="identity"><button id="profileLink">@${esc(me.name)}</button><span>·</span><button title="Copy student ID" data-copy-id="${me.id}">${me.id} ${icon('copy')}</button></div>
 ${offline?'<p class="sub help">Standalone edition · Files stay in this browser. Use the server edition to share with other students.</p>':''}
 <div class="tools folderTools"><div class="tabs">${[['My folders','folder'],['Joined','users'],['Community','globe']].map(([s,i])=>`<button data-section="${s}" class="${section===s?'active':''}" aria-pressed="${s===section}">${icon(i)}${s}</button>`).join('')}</div>
 <label class="filter">${icon('search')}<input id="findFolder" aria-label="Search folders" placeholder="Search folders" value="${esc(searchTerm)}"></label></div>
 <section id="folderList" aria-live="polite"></section>`
 $('profileLink').onclick=()=>$('student').click()
 $('createFolder').onclick=()=>folderForm()
 $('joinById').onclick=joinDialog
 wireCopy()
 bind('[data-section]',b=>{section=b.dataset.section;searchTerm='';openLibrary()})
 $('findFolder').oninput=e=>{searchTerm=e.target.value;renderFolders()}
 renderFolders()
}


function folderForm(folder){
 const editing=!!folder
 popup(editing?'Manage access':'New folder',`<form id="createDrive">${editing?'':'<label>Folder name<input id="folderTitle" required maxlength="64" placeholder="e.g. Calculus revision" autocomplete="off"></label>'}
 <label>Who can join?<span class="langwrap shareMode"><select id="sharing">${Object.keys(accessLabel).map(m=>`<option value="${m}" ${folder?.access===m?'selected':''}>${accessLabel[m]}</option>`).join('')}</select>${icon('down')}</span></label>
 <p id="accessHelp" class="help sub"></p>
 ${editing&&folder.access!=='private'?'<label class="resetLine"><input type="checkbox" id="resetMembers">Remove current members and replace the folder ID</label>':''}
 <button class="primary">${editing?'Save changes':'Create folder'}</button></form>`)
 const select=$('sharing')
 select.onchange=()=>{
  const warn=editing&&select.value!==folder.access
  $('accessHelp').textContent=accessText[select.value]+(warn?(select.value==='private'?' Current members lose access.':' The folder ID will change. Existing members keep access unless removed.'):'')+(offline?' This copy works only in this browser.':'')
 }
 select.onchange()
 $('createDrive').onsubmit=guarded(async e=>{
  e.preventDefault()
  const f=editing?await request('access',{id:folder.id,access:select.value,reset:!!$('resetMembers')?.checked}):await request('create',{title:$('folderTitle').value,access:select.value})
  modal.close();section='My folders';searchTerm='';renderFolder(f);toast(editing?'Access updated':'Folder created')
 })
 if(!editing)$('folderTitle').focus()
}
function joinDialog(){
 popup('Join by ID',`<form id="lookupForm"><label>Folder ID, student ID or @username<input id="lookup" required autocomplete="off" maxlength="60" placeholder="Paste an ID or enter a username"></label><p class="help sub">Student IDs and usernames show public folders only. For invite-only folders, use the folder ID.</p><button class="primary">Find folders</button></form><div id="found"></div>`)
 $('lookup').focus()
 $('lookup').oninput=()=>{$('found').innerHTML='';$('driveError')?.remove()}
 $('lookupForm').onsubmit=guarded(async e=>{
  e.preventDefault()
  const box=$('found'),q=$('lookup').value.trim()
  box.innerHTML='';$('driveError')?.remove()
  const matches=await request('lookup',{query:q})
  if(!box.isConnected||q!==$('lookup').value.trim())return
  box.innerHTML=matches.map(x=>`<div class="between resultRow"><div><strong>${esc(x.title)}</strong><small>@${esc(x.owner)} · ${accessLabel[x.access]}</small></div><button class="secondary" data-join="${x.id}">${x.joined?'Open':'Join'}</button></div>`).join('')
  bind('[data-join]',b=>enter(matches.find(x=>x.id===b.dataset.join),q))
 })
}
async function enter(x,query=''){
 await guarded(async()=>{
  const ticket=++epoch
  const f=await request(x.joined?'open':'join',{id:x.id,query})
  if(page!=='library'||epoch!==ticket)return
  if(modal.open)modal.close()
  if(!x.joined){section='Joined';toast('Joined '+x.title)}
  searchTerm='';renderFolder(f);window.scrollTo(0,0)
 })()
}
function backToLibrary(){
 currentFolder=null;openLibrary();window.scrollTo(0,0)
}
const fileSize=bytes=>bytes<1024?bytes+' B':bytes<1048576?Math.ceil(bytes/1024)+' KB':(bytes/1048576).toFixed(1)+' MB'
function renderFolder(f){
 if(page!=='library')return
 currentFolder=f
 const refs=f.refs.map(id=>builtins.find(x=>x.id===id)).filter(Boolean)
 main.innerHTML=`<div class="row crumb"><button id="allFolders">${icon('library')}Library</button><span>/</span>${f.own?'My folders':'Joined'}</div>
 <section class="panel folderDetail"><div class="between"><div class="line">${folderIcon(f)}<div><h2>${esc(f.title)}</h2><small>${accessLabel[f.access]} · @${esc(f.owner)} · ${plural(f.people,'member')}</small></div></div>
 <div class="row">${ib('reloadFiles','Refresh folder','hist')}${ib('settings','Folder options','dots')}</div></div>
 ${f.code?codeLine('Folder ID',f.code):'<p class="sub help">Only you have access. Use folder options to invite classmates.</p>'}
 </section>
 <div class="between materialsHead"><h2>Materials <small>${f.count}</small></h2><button class="primary" id="upload">${icon('plus')}Add material</button></div>
 <div class="materials">${f.files.map(file=>`<article class="entry"><button class="open" data-material="${file.id}"><span class="glyph ${file.type==='application/pdf'?'gly3':'gly2'}">${icon(file.type==='application/pdf'?'file':'photo')}</span><span><strong>${esc(file.name)}</strong><small>@${esc(file.author)} · ${fileSize(file.size)}</small></span></button></article>`).join('')}
 ${refs.map(n=>`<article class="entry"><button class="open" data-ref="${n.id}">${glyph(n)}<span><strong>${esc(n.title)}</strong><small>Study sheet · @CalcBuddy</small></span></button></article>`).join('')}
 ${f.count?'':'<div class="panel empty">'+icon('photo')+'<h3>No materials yet</h3><p class="sub">Add a photo from your gallery or choose a PDF.</p></div>'}</div>`
 $('allFolders').onclick=backToLibrary
 $('reloadFiles').onclick=guarded(async()=>{const data=await request('open',{id:f.id});if(currentFolder?.id===f.id){renderFolder(data);toast('Folder refreshed')}})
 $('upload').onclick=()=>addMaterial(f)
 $('settings').onclick=()=>folderOptions(f)
 wireCopy()
 bind('[data-material]',b=>previewFile(f,f.files.find(x=>x.id===b.dataset.material)))
 bind('[data-ref]',b=>{
  const n=refs.find(x=>x.id===b.dataset.ref)
  const text=[n.title,n.body,n.formula||snippet(n.id,'Python'),'Example',n.example].join('\n\n')
  popup(n.title,`<p>${esc(n.body)}</p>${n.formula?'<div class="formula">'+esc(n.formula)+'</div>':'<pre>'+esc(snippet(n.id,'Python'))+'</pre>'}<h3>Example</h3><p>${esc(n.example)}</p><br><button class="secondary" id="download">Save study sheet</button>`)
  $('download').onclick=()=>downloadBlob(new Blob([text],{type:'text/plain;charset=utf-8'}),n.title+'.txt')
 })
}
function folderOptions(f){
 popup('Folder options',`<p class="sub help">${esc(f.title)} · ${accessLabel[f.access]}</p><div class="row">${f.own?'<button id="manage" class="secondary">Manage access</button>':''}<button class="secondary danger" id="exitFolder">${f.own?'Delete folder':'Leave folder'}</button></div>`)
 if(f.own)$('manage').onclick=()=>folderForm(f)
 $('exitFolder').onclick=()=>{
  popup(f.own?'Delete folder?':'Leave folder?',`<p class="help">${f.own?'All files in this folder will be permanently deleted for everyone.':'Your uploads will stay in the shared folder. Remove any files you want to take down before leaving.'}</p><button id="confirmAction" class="primary">${f.own?'Delete permanently':'Leave folder'}</button>`)
  $('confirmAction').onclick=guarded(async()=>{await request(f.own?'deleteFolder':'leave',{id:f.id});modal.close();backToLibrary()})
 }
}
function addMaterial(f){
 popup('Add material',`<p class="sub help">${f.access==='public'?'Anyone on this server can join and view these files.':f.access==='invite'?'Members and anyone with the ID can see these files.':'Only you can view these files.'} Share study materials without personal details.</p>
 <div class="row"><button class="secondary" id="gallery">${icon('photo')}Gallery</button><button class="secondary" id="browse">${icon('file')}Choose files</button></div>
 <input hidden type="file" multiple id="photos" accept="image/jpeg,image/png,image/webp"><input hidden type="file" multiple id="files" accept="image/jpeg,image/png,image/webp,application/pdf">
 <p class="help sub">JPEG, PNG, WebP or PDF · Up to 10 MB each</p><div id="picked"></div><button class="primary" hidden id="sendFiles">Upload</button>`)
 const send=$('sendFiles'),picked=$('picked')
 let selection=[]
 $('gallery').onclick=()=>$('photos').click()
 $('browse').onclick=()=>$('files').click()
 $('photos').onchange=$('files').onchange=e=>{
  $('driveError')?.remove()
  selection=Array.from(e.target.files)
  picked.innerHTML=selection.map(file=>`<div class="picked">${esc(file.name)} · ${fileSize(file.size)}</div>`).join('')
  send.hidden=!selection.length
  send.textContent='Upload '+plural(selection.length,'file')
 }
 send.onclick=guarded(async()=>{
  const dismiss=$('dismiss')
  const prevent=e=>e.preventDefault()
  modal.addEventListener('cancel',prevent)
  const controls=[dismiss,$('gallery'),$('browse'),send]
  controls.forEach(b=>b.disabled=true)
  try{
   const total=selection.length
   while(selection.length){
    const file=selection[0]
    send.textContent='Uploading '+(total-selection.length+1)+' of '+total
    if(!file.size||file.size>Drive.maxBytes)throw Error('Choose nonempty files up to 10 MB each.')
    const fresh=await request('add',{id:f.id},file)
    renderFolder(fresh)
    selection.shift();picked.firstElementChild?.remove()
   }
   modal.close();toast('Added '+plural(total,'file'))
  }finally{
   controls.forEach(b=>b.disabled=false);modal.removeEventListener('cancel',prevent);send.textContent='Upload remaining files'
  }
 })
}
function downloadBlob(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
const previewFile=guarded(async(f,file)=>{
 popup(file.name,`<div id="filePreview" class="sub">Opening file…</div>`)
 const box=$('filePreview')
 const blob=await request('read',{id:f.id,file:file.id})
 if(!box.isConnected)return
 const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/pdf':'pdf'}[file.type]
 box.innerHTML=`<p class="help">@${esc(file.author)} · ${fileSize(file.size)} · ${new Date(file.date).toLocaleDateString()}</p><div id="imageSlot"></div><div class="row"><button class="primary" id="download">Download ${ext.toUpperCase()}</button>${file.canDelete?'<button class="secondary danger" id="removeFile">Remove</button>':''}</div>`
 if(ext!=='pdf'){
  const img=new Image(),url=URL.createObjectURL(blob)
  img.src=url;img.alt=file.name
  img.onload=img.onerror=()=>URL.revokeObjectURL(url)
  $('imageSlot').append(img)
 }
 $('download').onclick=()=>downloadBlob(blob,file.name.replace(/\.[^.]+$/,'').replace(/[\u202a-\u202e\u2066-\u2069]/g,'')+'.'+ext)
 if(file.canDelete)$('removeFile').onclick=()=>{
  popup('Remove file?',`<p class="help">This permanently removes ${esc(file.name)} from the folder for everyone.</p><button class="primary" id="removeNow">Remove file</button>`)
  $('removeNow').onclick=guarded(async()=>{renderFolder(await request('remove',{id:f.id,file:file.id}));modal.close()})
 }
})
go('library')
