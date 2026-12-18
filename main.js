import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-500.css'
import '@fontsource/montserrat/latin-700.css'
import './style.css'
import {createIcons,Earth,Timer,Volume2,VolumeX,Play,ArrowRight,MessageCircle,UsersRound,House,Settings,X,Plus,Minus,LogOut,Copy,Search,UserRound} from 'lucide'
import {portrait,faceCount} from './art.js'
import {unlock,volume,setVolume,sound,toggle} from './audio.js'
import {draw,typing,effect,rejectFX} from './table.js'
import {maxPlayers,minimum,defaults,canonical,check,player,create,current,start,finishTurn,next,remaining,leave} from './engine.js'
import {Room} from './rooms.js'
const icons={Earth,Timer,Volume2,VolumeX,Play,ArrowRight,MessageCircle,UsersRound,House,Settings,X,Plus,Minus,LogOut,Copy,Search,UserRound}
const icon=name=>'<i data-lucide="'+name+'"></i>'
const refresh=()=>createIcons({icons,attrs:{'stroke-width':2.55}})
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const now=()=>performance.now()
const word=$('word'),modal=$('modal')
const profile=JSON.parse(localStorage.wbpProfile||'null')||{name:'You',face:0}
const rules={...defaults,...JSON.parse(localStorage.wbpRules||'{}')}
let s,me='me',room=null,worker,ready=false,count=0,serial=0,pending=false
let botWord='',botAt=0,typingAt=0,lastFrame=0,unpause=false
let query='',panel='',bannerTimer,networkStatus='',pausedForDialog=false,queue=''
const used=new Set()
let firstPractice=true
const isHost=()=>!room||room.host
const active=()=>s.players.find(p=>p.id===me)
const isMyTurn=()=>s.phase==='play'&&current(s)?.id===me
const button=(id,text,cls='')=>'<button type="button" id="'+id+'" class="btn '+cls+'">'+text+'</button>'
let watching=false,autoJoin=false
function setSound(){
 $('volume').value=volume()
 $('sound').innerHTML=icon(volume()?'volume-2':'volume-x')
 $('sound').ariaLabel=volume()?'Mute':'Unmute'
 refresh()
}
document.addEventListener('pointerdown',unlock)
document.addEventListener('keydown',unlock)
$('volume').oninput=e=>{setVolume(Number(e.target.value));setSound()}
$('sound').onclick=()=>{toggle();setSound()}
function status(text,error=false){
 $('connection').className=error?'problem':ready?'ready':''
 $('connection').textContent=text
 if(error)say('UWG failed to load. Retry under Preferences.',true,6000)
}
function connectDictionary(){
 ready=false
 worker?.terminate()
 worker=new Worker(new URL('./words.js',import.meta.url),{type:'module'})
 status('Loading UWG...')
 worker.onerror=()=>status('Dictionary unavailable · Retry',true)
 worker.onmessage=({data:m})=>{
  if(m.type==='progress')status(m.message)
  if(m.type==='count'||m.type==='ready'){
   if(m.count)count=m.count
   if(m.type==='ready')ready=true
   if(ready)status('UWG · '+count.toLocaleString('en-US')+' words')
   if(m.type==='ready'){
    if(!s.paused)startPracticeClock()
    if(panel==='dictionary'&&query)lookup(query)
    renderActions()
    if(!room)logInfo('UWG dictionary ready.')
    if(isHost())planBot()
   }
  }
  if(m.type==='error')status('Dictionary unavailable · Retry',true)
  if(m.type==='found'&&m.word===query&&panel==='dictionary')showDefinitions(m)
  if(!isHost()||s.phase!=='play'||s.serial!==m.serial)return
  if(m.type==='bot'&&current(s).bot)botWord=m.word
  if(m.type==='checked'&&m.id===current(s).id){
   pending=false
   if(m.ok)resolve(m.word)
   else reject(m.id,'Not in UWG')
  }
 }
}
document.addEventListener('visibilitychange',()=>worker?.postMessage({type:'visibility',hidden:document.hidden}))
function say(text,bad=false,ms=1300){
 clearTimeout(bannerTimer)
 $('notice').textContent=text
 $('notice').className=bad?'bad':''
 if(ms)bannerTimer=setTimeout(()=>$('notice').textContent='',ms)
}
function invalid(id,message){
 sound('error')
 rejectFX(s)
 if(id===me&&!watching){
  say(message,true)
  word.select()
 }
}
function reject(id,message){
 invalid(id,message)
 room?.broadcast({type:'invalid',id,message,serial:s.serial})
}
function planBot(){
 botWord=''
 if(!ready||!isHost()||s.phase!=='play'||!current(s).bot)return
 const skill=s.rules.level,delay={Easy:3500,Normal:2400,Hard:1300}[skill]
 botAt=now()+delay*(.72+Math.random()*.65)
 typingAt=botAt-700
 if(Math.random()<{Easy:.32,Normal:.20,Hard:.10}[skill])return
 worker.postMessage({type:'bot',serial:s.serial,fragment:s.prompt,level:skill})
}
function notify(){
 if(room?.host)room.broadcast({type:'state',s:{...s,ms:remaining(s,now())}})
}
function setTyping(value){
 s.typed=canonical(value)
 if(s.firstKey==null&&s.typed)s.firstKey=s.rules.seconds*1000-remaining(s,now())
 if(room?.host)room.broadcast({type:'typing',value:s.typed,serial:s.serial})
 typing(s)
}
function startPracticeClock(){
 if(s.online||s.phase!=='play'||!ready)return
 if(!s.deadline&&(watching||word.value))s.deadline=now()+s.rules.seconds*1000
 if(queue&&isMyTurn()&&!watching){
  const saved=queue
  queue=''
  say('')
  submit(me,saved)
 }
}
function submit(id,value){
 if(s.phase!=='play'||s.paused||current(s).id!==id||pending)return
 if(!ready){queue=value;say('Checking when UWG is ready...',false,0);return}
 if(remaining(s,now())<=0)return
 const text=canonical(value)
 const reason=check(text,s,used)
 if(reason){reject(id,reason);return}
 pending=true
 worker.postMessage({type:'check',id,serial:s.serial,word:text})
}
function resolve(text){
 if(text){used.add(text);worker.postMessage({type:'played',word:text})}
 finishTurn(s,now(),text)
 next(s,now())
 serial=s.serial
 pending=false
 queue=''
 say('')
 planBot()
 render(true)
 notify()
}
function clock(ms){
 const seconds=Math.floor(ms/1000)
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
}
function animate(){
 const t=now(),delta=t-lastFrame
 lastFrame=t
 if(s.paused||s.phase!=='play')return
 if(s.deadline)s.elapsed+=delta
 const display=clock(s.elapsed)
 if($('elapsed').textContent!==display)$('elapsed').textContent=display
 const time=remaining(s,t),ratio=time/(1000*s.rules.seconds)
 $('gauge').style.transform='scaleX('+ratio+')'
 $('device').classList.toggle('urgent',ratio<.26)
 if(isHost()&&s.deadline&&!pending){
  if(time<=0)resolve('')
  else if(current(s).bot&&botWord&&t>=typingAt){
   const preview=botWord.slice(0,Math.floor(botWord.length*(t-typingAt)/(botAt-typingAt)))
   if(preview!==s.typed)setTyping(preview)
   if(t>=botAt){submit(current(s).id,botWord);botWord=''}
  }
 }
}
setInterval(animate,32)
function pause(paused){
 if(!isHost()||s.paused===paused||s.phase!=='play')return
 if(paused){s.ms=remaining(s,now());unpause=!!s.deadline}
 else {
  if(unpause)s.deadline=now()+s.ms
 }
 s.paused=paused
 if(!paused)startPracticeClock()
 if(!paused&&current(s)?.bot)planBot()
 render()
 notify()
}
function addBot(){
 if(s.players.length>=maxPlayers)return
 const names=['Nova','Mochi','Pip','Byte','Scout']
 const i=names.findIndex((_,i)=>!s.players.some(p=>p.id==='bot-'+i))
 s.players.push(player('bot-'+i,names[i],0,true))
}
function begin(){
 if(!isHost())return
 if(room)fillSeats()
 else{
  if(autoJoin)watching=autoJoin=false
  active().bot=watching
  if(!watching)Object.assign(active(),profile)
 }
 s.serial=Math.max(serial,s.serial)
 if(!start(s,now(),firstPractice))return
 lastFrame=now()
 if(watching&&ready)s.deadline=now()+s.rules.seconds*1000
 if(!s.online)firstPractice=false
 serial=s.serial
 used.clear()
 worker?.postMessage({type:'reset'})
 pending=false
 queue=''
 word.value=''
 say('')
 planBot()
 render()
 notify()
}
function practice(){
 room?.close()
 room=null
 me='me'
 $('messages').replaceChildren()
 watching=autoJoin=false
 logInfo('Practice room opened.')
 history.replaceState(null,'',location.pathname)
 s=create([player(me,profile.name,profile.face)],rules)
 for(let i=0;i<rules.bots;i++)addBot()
 begin()
}
function fillSeats(){
 s.players=s.players.filter(p=>!p.departed)
 s.watchers=s.watchers.filter(p=>{
  if(!p.queued||s.players.length>=maxPlayers)return true
  p.queued=false
  s.players.push(p)
  return false
 })
}
function renderActions(){
 const playing=s.phase==='play'&&!s.paused
 const seat=$('seatAction')
 const mine=isMyTurn()&&!watching
 const watcher=s.watchers.find(p=>p.id===me)
 seat.hidden=!playing&&!watcher
 seat.textContent=room?(watcher?(watcher.queued?'Queued':'Auto-join'):'Leave'):(watching?(autoJoin?'Queued':'Auto-join'):'Spectate')
 $('turn').hidden=playing?mine:s.phase!=='over'
 const winner=s.players.find(p=>p.alive)
 const outcome=winner?.id===me&&!watching?'You win!':(winner?.name||'Nobody')+' wins!'
 $('turn').textContent=playing?current(s).name+' is up.':s.phase==='over'?outcome:''
 $('answer').hidden=!playing||!mine
 $('actionbar').hidden=playing
 if(playing)return
 const lobby=s.phase==='lobby',over=s.phase==='over'
 const controls=$('actionbar')
 if(!isHost())controls.textContent=s.paused?'Paused by host':'Waiting for host'
 else if(s.paused)controls.innerHTML=button('resume',icon('play')+' Resume','green')
 else controls.innerHTML=(room&&lobby&&s.players.some(p=>p.bot)?button('removebot',icon('minus')+' Bot'):'')+
  (room&&lobby&&s.players.length<maxPlayers?button('addbot',icon('plus')+' Bot'):'')+button('begin',over?'Play again':ready?'Start game':'Loading...','green')
 if(room?.host&&over){
  controls.insertAdjacentHTML('afterbegin',button('lobby','Back to room'))
  $('lobby').onclick=()=>{
   fillSeats()
   const watchers=s.watchers
   s=create(s.players.filter(p=>!p.departed).map(p=>player(p.id,p.name,p.face,p.bot)),rules,true)
   s.watchers=watchers
   render();notify()
  }
 }
 if($('begin')){
  $('begin').disabled=s.players.filter(p=>!p.departed).length+s.watchers.filter(p=>p.queued).length<2||!ready
  $('begin').onclick=begin
 }
 if($('resume'))$('resume').onclick=()=>pause(false)
 if($('addbot'))$('addbot').onclick=()=>{addBot();render();notify()}
 if($('removebot'))$('removebot').onclick=()=>{s.players.splice(s.players.findLastIndex(p=>p.bot),1);render();notify()}
 refresh()
}
$('seatAction').onclick=()=>{
 if(room){
  if(active())quit()
  else room.send({type:'autoJoin'})
 }else if(watching){
  autoJoin=!autoJoin
  renderActions()
  say(autoJoin?'Joining the next match':'Auto-join off')
 }else{
  watching=true
  Object.assign(active(),{bot:true,name:'Scout',face:0})
  queue=''
  say('')
  startPracticeClock()
  if(isMyTurn())planBot()
  render()
 }
}
function render(event=false){
 draw(s,me)
 $('code').textContent=room?.code||'PLAY'
 $('title').textContent=room?s.players[0].name+"'s room":'Practice room'
 $('book').textContent='English (min. '+minimum[s.rules.level]+' wpp)'
 $('elapsed').textContent=clock(s.elapsed)
 $('invite').textContent=room?'Invite players':'Create or join a room'
 $('practice').hidden=!room
 $('pause').hidden=!isHost()||s.phase!=='play'
 $('restart').hidden=!isHost()||s.phase==='lobby'
 $('pause').textContent=s.paused?'Resume':'Pause'
 renderActions()
 if(event){
  word.value=''
  if(s.last){
   effect(s)
   sound(s.last.word?'pass':'boom')
   if(s.last.bonus)logInfo(s.last.name+' earned an extra life.')
  }
 }
 if(!$('answer').hidden&&!modal.open&&document.activeElement!==$('chatText')&&matchMedia('(pointer:fine)').matches)word.focus({preventScroll:true})
}
$('answer').onsubmit=e=>{
 e.preventDefault()
 unlock()
 if(watching||!isMyTurn()||s.paused)return
 if(isHost())submit(me,word.value)
 else room.send({type:'guess',value:word.value,serial:s.serial})
}
word.oninput=()=>{
 if(watching||!isMyTurn())return
 queue=''
 startPracticeClock()
 if(isHost())setTyping(word.value)
 else room.send({type:'type',value:word.value,serial:s.serial})
}
function dialog(kind,title,html){
 if(!modal.open&&!room&&!s.paused&&s.phase==='play'){
  pausedForDialog=true
  pause(true)
 }
 panel=kind
 modal.innerHTML='<div class="dialogTop"><h2 id="heading">'+title+'</h2><button id="close" aria-label="Close">'+icon('x')+'</button></div><div class="body">'+html+'</div>'
 $('close').onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
 refresh()
}
function dismiss(){
 pausedForDialog=false
 modal.close()
}
modal.addEventListener('close',()=>{
 if(modal.open)return
 if(panel==='joining'&&room&&!room.connected)practice()
 panel=''
 if(pausedForDialog)pause(false)
 pausedForDialog=false
 if(!watching&&isMyTurn()&&matchMedia('(pointer:fine)').matches)word.focus({preventScroll:true})
})
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
$('pause').onclick=()=>pause(!s.paused)
$('restart').onclick=()=>{
 dialog('restart','Restart match?','<p>All scores, lives and used letters will reset.</p>'+button('reset','Restart','coral wide'))
 $('reset').onclick=()=>{dismiss();begin()}
}
$('help').onclick=()=>dialog('help','How to play',
 '<div class="example">C<b>AR</b>PET</div><ol><li>Use the letters on the bomb, together and in order, anywhere in your answer.</li><li>Each UWG word can only be played once per match. Spaces are allowed in dictionary phrases.</li><li>Running out of time costs one life. Use all 26 letters across your words to earn an extra life.</li><li>The last player standing wins.</li></ol><p class="muted">Practice starts on your first keystroke. In multiplayer, the fuse starts immediately.</p>')
function setting(id,title,values,value){
 return '<label class="row">'+title+'<select id="'+id+'">'+values.map(v=>'<option '+(v===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
}
$('settings').onclick=()=>{
 if(!isHost()){dialog('rules','Match settings','<p>'+s.rules.level+' · '+s.rules.lives+' lives · '+s.rules.seconds+' seconds</p>');return}
 dialog('rules','Match settings',
  setting('skill','Difficulty',['Easy','Normal','Hard'],rules.level)+setting('seconds','Turn time (s)',[5,8,10,12,15,20,30],rules.seconds)+
  setting('hp','Lives',[1,2,3,4,5],rules.lives)+(!room?setting('bots','Opponents',[1,2,3,4],rules.bots):'')+
  button('saveRules',!room||s.phase!=='lobby'?'Save & restart':'Save settings','green wide'))
 $('saveRules').onclick=()=>{
  Object.assign(rules,{level:$('skill').value,seconds:Number($('seconds').value),lives:Number($('hp').value),bots:Number($('bots')?.value||rules.bots)})
  localStorage.wbpRules=JSON.stringify(rules)
  dismiss()
  if(!room)practice()
  else {s.rules={...rules};if(s.phase==='lobby'){render();notify()}else begin()}
 }
}
$('profile').onclick=()=>{
 if(room){say('Edit your profile in practice');return}
 let face=profile.face
 dialog('profile','Player profile','<form id="profileForm"><label>Nickname<input maxlength="14" id="nickname" placeholder="You" value="'+esc(profile.name)+'"></label><div class="faces">'+Array.from({length:faceCount},(_,i)=>'<button type="button" aria-pressed="'+(i===face)+'" aria-label="Avatar '+(i+1)+'" data-face="'+i+'">'+portrait(i)+'</button>').join('')+'</div><button class="btn green wide">Save profile</button></form>')
 modal.querySelectorAll('[data-face]').forEach(b=>b.onclick=()=>{
  face=Number(b.dataset.face)
  modal.querySelectorAll('[data-face]').forEach(el=>el.setAttribute('aria-pressed',el===b))
 })
 $('profileForm').onsubmit=e=>{
  e.preventDefault()
  profile.name=$('nickname').value.trim()||'You'
  profile.face=face
  localStorage.wbpProfile=JSON.stringify(profile)
  if(!watching)Object.assign(active(),profile)
  render()
  modal.close()
 }
}
function lookup(value){
 query=canonical(value)
 if(!query)return
 $('details').textContent=ready?'Looking up...':'Loading UWG...'
 if(ready)worker.postMessage({type:'lookup',word:query})
}
function showDefinitions(m){
 const area=$('details')
 area.innerHTML='<h3>'+esc(m.word)+'</h3>'
 if(!m.found){area.insertAdjacentHTML('beforeend','<p>Not in the UWG dictionary.</p>');return}
 area.insertAdjacentHTML('beforeend','<div class="tags">'+m.topics.map(t=>'\u3008'+esc(t)+'\u3009').join(' ')+'</div>'+
  (m.definitions.length?'<ol>'+m.definitions.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>':'<p>Valid word. No definition available.</p>'))
 if(m.partial)area.insertAdjacentHTML('beforeend','<small>Additional meanings unavailable.</small>')
 area.scrollTop=0
}
function dictionary(value=''){
 query=''
 dialog('dictionary','UWG dictionary','<form class="inline" id="search"><input id="term" placeholder="Search words" value="'+esc(value)+'" maxlength="1500" aria-label="Search words"><button class="btn green" aria-label="Search">'+icon('search')+'</button></form><div id="details"></div><p class="muted">'+count.toLocaleString('en-US')+' words · <a target="_blank" rel="noopener" href="https://fleroxatin.github.io/untitledwordgame/credits.txt">Sources and licenses</a></p>')
 $('search').onsubmit=e=>{e.preventDefault();lookup($('term').value)}
 if(value)lookup(value)
 else $('term').focus()
}
$('book').onclick=()=>dictionary()
$('connection').onclick=()=>{$('connection').classList.contains('problem')?connectDictionary():dictionary()}
$('history').onclick=()=>{
 const totals=s.players.map(p=>esc(p.name)+': '+Number(p.points)).join(' · ')
 dialog('history','Word history','<p class="muted">'+totals+'</p>'+(s.history.length?s.history.map((h,i)=>'<button class="record" data-turn="'+i+'" '+(h.word?'':'disabled')+'><b>'+esc(h.name)+'</b><span>'+esc(h.word||'Time up')+'</span><strong>'+esc(h.prompt)+'</strong></button>').join(''):'<p>No words played yet.</p>'))
 const entries=s.history.slice()
 modal.querySelectorAll('.record').forEach(b=>b.onclick=()=>dictionary(entries[b.dataset.turn].word))
}
function quit(){
 if(!room)return
 dialog('leave','Leave room?',(room.host?'<p>Leaving will close the room for everyone.</p>':'')+button('exit',icon('log-out')+' Leave room','coral wide'))
 $('exit').onclick=()=>{dismiss();practice()}
}
$('practice').onclick=quit
$('online').onclick=()=>{
 if(room){invite();return}
 dialog('online','Multiplayer',button('host',icon('users-round')+' Create room','green wide')+'<form id="joining"><label>Room code<input id="pin" maxlength="5" placeholder="ABCDE" required pattern="[a-zA-Z2-9]{5}" autocomplete="off"></label><button class="btn wide">Join room</button></form>')
 $('host').onclick=()=>openRoom()
 $('joining').onsubmit=e=>{e.preventDefault();openRoom($('pin').value.trim().toUpperCase())}
}
function invite(){
 if(!room)return
 const url=location.href.split('#')[0]+'#'+room.code
 dialog('room','Room code','<div class="pin">'+room.code+'</div><p id="netInfo" class="muted">'+esc(networkStatus)+'</p>'+button('copy',icon('copy')+' Copy invite link','green wide')+button('exitRoom',icon('log-out')+' Leave room','wide'))
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(url);$('copy').textContent='Link copied!'}
  catch{$('netInfo').textContent=url}
 }
 $('exitRoom').onclick=quit
}
$('invite').onclick=$('online').onclick
$('roomInfo').onclick=()=>room?invite():$('profile').click()
$('lookup').onclick=()=>dictionary()
$('configRules').onclick=$('settings').onclick
$('drawer').onclick=()=>document.body.classList.toggle('drawerOpen')
for(const tab of document.querySelectorAll('[data-pane]'))tab.onclick=()=>{
 for(const el of document.querySelectorAll('[data-pane]')){
  $(el.dataset.pane).hidden=tab!==el
  el.setAttribute('aria-pressed',String(tab===el))
 }
 if(tab.id==='chat'){
  tab.classList.remove('new')
  $('messages').scrollTop=$('messages').scrollHeight
  $('chatText').focus()
 }
}
function logInfo(text){chat({text,name:''})}
function chat(m){
 const time=new Date().toTimeString().slice(0,5)
 const messages=$('messages')
 const row=document.createElement('p')
 row.innerHTML='<time>'+time+'</time><span>'+(m.name?icon('user-round')+'<b>'+esc(m.name)+':</b> ':'')+esc(m.text)+'</span>'
 if(!m.name)row.className='info'
 messages.append(row)
 if(messages.children.length>80)messages.firstChild.remove()
 if(m.name)refresh()
 messages.scrollTop=messages.scrollHeight
 if($('chatPane').hidden)$('chat').classList.add('new')
}
$('speak').onsubmit=e=>{
 e.preventDefault()
 const text=$('chatText').value.trim()
 if(!text)return
 if(!room)chat({name:profile.name,text})
 else if(room.host)receive(me,{type:'chat',text})
 else room.send({type:'chat',text})
 $('chatText').value=''
}
function openRoom(pin){
 dismiss()
 networkStatus=pin?'Connecting...':'Connecting to room service...'
 $('messages').replaceChildren()
 watching=autoJoin=false
 say('')
 me='me'
 queue=''
 const name=profile.name==='You'?(pin?'Guest':'Host'):profile.name
 s=create([player(me,name,profile.face)],rules,true)
 room=new Room(pin,{name,face:profile.face},{
  status(text){networkStatus=text;if(panel==='room')$('netInfo').textContent=text},
  error(text){dismiss();practice();say(text,true,3300)},
  message:receive,
  left(id){
   if(!room?.host)return
   const onTurn=current(s)?.id===id
   s.watchers=s.watchers.filter(p=>p.id!==id)
   leave(s,id,now())
   if(onTurn){pending=false;planBot()}
   if(s.phase==='lobby')fillSeats()
   render();notify()
  }
 })
 history.replaceState(null,'','#'+room.code)
 render()
 if(pin)dialog('joining','Joining '+pin,'<p>Connecting to host...</p>')
 else invite()
}
function receive(id,m){
 if(!room||!m)return
 if(!room.host){
  if(m.type==='welcome'){
   me=m.id
   networkStatus='Connected'
   if(panel==='joining')dismiss()
  }
  if(m.type==='state'){
   const data=m.s
   if(!data?.players?.length||data.players.length>maxPlayers||!Array.isArray(data.watchers))return
   if(![...data.players,...data.watchers].some(p=>p.id===me))return
   const event=s.phase==='play'&&data.last&&(
    data.serial!==s.serial||data.phase==='over'&&data.history.length>s.history.length
   )
   s=data
   lastFrame=now()
   s.deadline=now()+Math.max(0,s.ms)
   render(event)
  }
  if(m.type==='typing'&&m.serial===s.serial&&!isMyTurn())setTyping(m.value)
  if(m.type==='invalid'&&m.serial===s.serial)invalid(m.id,m.message)
  if(m.type==='chat')chat(m)
  return
 }
 const p=[...s.players,...s.watchers].find(item=>item.id===id)
 if(m.type==='join'&&!p){
  const link=room.links.get(id)
  if(!link)return
  const face=Number.isInteger(m.face)&&m.face>=0&&m.face<faceCount?m.face:0
  const name=String(m.name||'Guest').trim().slice(0,14)
  const target=s.phase==='lobby'&&s.players.length<maxPlayers?s.players:s.watchers
  target.push(player(id,name||'Guest',face))
  link.send({type:'welcome',id})
  render();notify();return
 }
 if(!p)return
 if(m.type==='autoJoin'&&s.watchers.includes(p)){
  p.queued=!p.queued
  if(s.phase==='lobby')fillSeats()
  render();notify();return
 }
 if(m.type==='chat'&&typeof m.text==='string'){
  const entry={type:'chat',name:p.name,text:m.text.slice(0,200)}
  room.broadcast(entry)
  chat(entry)
 }
 if(s.phase!=='play'||s.paused||current(s).id!==id||m.serial!==s.serial||typeof m.value!=='string'||m.value.length>1500)return
 if(m.type==='guess')submit(id,m.value)
 if(m.type==='type')setTyping(m.value)
}
window.addEventListener('pagehide',()=>room?.close())
const pin=location.hash.slice(1).toUpperCase()
practice()
setSound()
connectDictionary()
if(/^[A-Z2-9]{5}$/.test(pin))openRoom(pin)
