import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import {createIcons,Gamepad2,UsersRound,Volume2,VolumeX,CircleHelp,Settings,History,BookOpen,RotateCcw,Pause,Play,Timer,ArrowRight,ArrowUp,MessagesSquare,ChevronDown,Bot,Crown,Check,X,Copy,LogOut,Search,Plus,Minus,Pencil,TriangleAlert,HeartPlus,Send,Medal} from 'lucide'
import {portrait,heart,faceCount} from './art.js'
import {unlock,silent,sound,toggle} from './audio.js'
import {alphabet,defaults,canonical,check,player,create,current,start,finishTurn,next,remaining,leave} from './engine.js'
import {Room} from './rooms.js'

const icons={Gamepad2,UsersRound,Volume2,VolumeX,CircleHelp,Settings,History,BookOpen,RotateCcw,Pause,Play,Timer,ArrowRight,ArrowUp,MessagesSquare,ChevronDown,Bot,Crown,Check,X,Copy,LogOut,Search,Plus,Minus,Pencil,TriangleAlert,HeartPlus,Send,Medal}
const icon=name=>'<i data-lucide="'+name+'"></i>'
const refresh=()=>createIcons({icons,attrs:{'stroke-width':2.55}})
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const now=()=>performance.now()
const word=$('word'),modal=$('modal')
const profile=JSON.parse(localStorage.wbpProfile||'null')||{name:'You',face:0}
const rules={...defaults,...JSON.parse(localStorage.wbpRules||'{}')}
let s,me='me',room=null,worker,ready=false,count=0,serial=0,pending=false
let botWord='',botAt=0,typingAt=0,lastTick=0,unpause=false
let query='',panel='',bannerTimer,networkStatus='',chats=[],pausedForDialog=false,queue=''
const used=new Set()
let firstPractice=true
const isHost=()=>!room||room.host
const active=()=>s.players.find(p=>p.id===me)
const isMyTurn=()=>s.phase==='play'&&current(s)?.id===me
const button=(id,text,cls='')=>'<button type="button" id="'+id+'" class="btn '+cls+'">'+text+'</button>'
const name=p=>p.name==='You'&&p.id!==me?'Player':p.name
function setSound(){
 $('sound').innerHTML=icon(silent()?'volume-x':'volume-2')
 $('sound').title=silent()?'Enable sound':'Mute sounds'
 $('sound').setAttribute('aria-label',$('sound').title)
 refresh()
}
document.addEventListener('pointerdown',e=>{
 unlock()
 if(e.target.closest('button')&&!e.target.closest('#sound'))sound('tap')
})
document.addEventListener('keydown',unlock)
$('sound').onclick=()=>{toggle();setSound()}
function status(text,error=false){
 $('connection').className=error?'problem':ready?'ready':''
 $('connection').querySelector('small').textContent=text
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
    if(queue&&isMyTurn()){const saved=queue;queue='';submit(me,saved)}
    if(panel==='dictionary'&&query)lookup(query)
    renderActions()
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
function invalid(message){
 sound('error')
 say(message,true)
 $('answer').animate([{transform:'translateX(-7px)'},{transform:'translateX(7px)'},{transform:'none'}],{duration:135,iterations:2})
 word.select()
}
function reject(id,msg){
 if(id===me)invalid(msg)
 else room?.links.get(id)?.send({type:'invalid',message:msg})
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
 s.typed=value
 if(room?.host)room.broadcast({type:'typing',value,serial:s.serial})
 if(!isMyTurn())word.value=value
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
 render(true)
 notify()
}
function newTurn(){
 next(s,now())
 serial=s.serial
 planBot()
 render(true)
 notify()
}
function animate(){
 if(!s.paused&&s.phase==='play'){
  const time=remaining(s,now())
  const ratio=time/(1000*s.rules.seconds)
  $('clock').textContent=(Math.ceil(time/100)/10).toFixed(1)
  $('gauge').style.strokeDashoffset=100-ratio*100
  $('device').classList.toggle('urgent',ratio<.26)
  if(s.deadline&&time>0&&now()>lastTick){
   lastTick=now()+Math.max(130,Math.min(740,time/7))
   sound(ratio<.26?'danger':'tick')
  }
  if(isHost()&&s.deadline&&!pending){
   if(time<=0)resolve('')
   else if(current(s).bot&&botWord&&now()>=typingAt){
    const preview=botWord.slice(0,Math.floor(botWord.length*(now()-typingAt)/(botAt-typingAt)))
    if(preview!==s.typed)setTyping(preview)
    if(now()>=botAt){submit(current(s).id,botWord);botWord=''}
   }
  }
 }else if(!s.paused&&s.phase==='result'&&isHost()&&now()>=s.deadline)newTurn()
}
setInterval(animate,32)
function pause(paused){
 if(!isHost()||s.paused===paused||!['play','result'].includes(s.phase))return
 if(paused){s.ms=remaining(s,now());unpause=!!s.deadline}
 else {
  if(unpause)s.deadline=now()+s.ms
 }
 s.paused=paused
 if(!paused&&current(s)?.bot)planBot()
 render()
 notify()
}
function addBot(){
 const bots=['Nova','Mochi','Pip','Byte','Scout','Sunny']
 const face=Array.from({length:faceCount},(_,i)=>(i+1)%faceCount).find(f=>!s.players.some(p=>p.face===f))??1
 s.players.push(player('bot-'+face,bots[(face+5)%6],face,true))
}
function begin(){
 s.serial=serial
 if(!start(s,now(),firstPractice))return
 if(!s.online)firstPractice=false
 serial=s.serial
 used.clear()
 worker?.postMessage({type:'reset'})
 pending=false
 queue=''
 say('')
 planBot()
 render(true)
 notify()
}
function practice(){
 room?.close()
 room=null
 me='me'
 chats=[]
 history.replaceState(null,'',location.pathname)
 s=create([player(me,profile.name,profile.face)],rules)
 for(let i=0;i<rules.bots;i++)addBot()
 begin()
}
function renderPlayers(){
 const n=s.players.length
 $('players').dataset.count=n
 $('players').innerHTML=s.players.map((p,i)=>{
  const active=i===s.idx&&s.phase==='play'
  const hp=s.phase==='lobby'?'':Array.from({length:Math.max(Math.min(5,p.lives),s.rules.lives)},(_,j)=>heart(j>=p.lives)).join('')+(p.lives>5?'+'+(p.lives-5):'')
  return '<div class="seat p'+i+(active?' active':'')+(!p.alive?' out':'')+'" title="'+esc(p.name)+' · '+Number(p.points)+' words" aria-label="'+esc(p.name)+', '+Number(p.lives)+' lives">'+
   '<div class="face">'+portrait(p.face)+'</div><div class="seatname">'+(p.bot?icon('bot'):s.online&&i===0?icon('crown'):'')+'<span>'+esc(p.id===me?profile.name:name(p))+'</span></div>'+
   '<div class="lives">'+hp+'</div>'+(active?'<span class="pointer">'+icon('chevron-down')+'</span>':'')+'</div>'
 }).join('')
}
function renderActions(){
 const lobby=s.phase==='lobby',over=s.phase==='over'
 const visible=lobby||over||s.paused
 $('answer').hidden=visible
 $('actionbar').hidden=!visible
 if(!visible)return
 const controls=$('actionbar')
 if(!isHost())controls.textContent=s.paused?'Paused by host':'Waiting for host'
 else if(s.paused)controls.innerHTML=button('resume',icon('play')+' Resume','green')
 else controls.innerHTML=(room&&lobby&&s.players.some(p=>p.bot)?button('removebot',icon('minus')+' Bot'):'')+
  (room&&lobby&&s.players.length<4?button('addbot',icon('plus')+' Bot'):'')+button('begin',over?'Play again':ready?'Start game':'Loading...','green')
 if(room?.host&&over){
  controls.insertAdjacentHTML('afterbegin',button('lobby','Back to room'))
  $('lobby').onclick=()=>{
   s=create(s.players.filter(p=>!p.departed).map(p=>player(p.id,p.name,p.face,p.bot)),rules,true)
   render();notify()
  }
 }
 if($('begin')){
  $('begin').disabled=s.players.filter(p=>!p.departed).length<2||!ready
  $('begin').onclick=begin
 }
 if($('resume'))$('resume').onclick=()=>pause(false)
 if($('addbot'))$('addbot').onclick=()=>{addBot();render();notify()}
 if($('removebot'))$('removebot').onclick=()=>{s.players.splice(s.players.findLastIndex(p=>p.bot),1);render();notify()}
 refresh()
}
function render(event=false){
 const playing=s.phase==='play',result=s.phase==='result',lobby=s.phase==='lobby',over=s.phase==='over'
 const win=s.players.find(p=>p.alive)
 const text=s.prompt.toUpperCase()
 $('practice').setAttribute('aria-pressed',!room)
 $('online').setAttribute('aria-pressed',!!room)
 $('invite').hidden=!room
 $('chat').hidden=!room
 if(room)$('invite').innerHTML=icon('users-round')+' '+room.code+' '+icon('copy')
 $('restart').hidden=!isHost()||lobby||over
 $('pause').hidden=!isHost()||lobby||over
 $('pause').innerHTML=icon(s.paused?'play':'pause')
 $('pause').title=s.paused?'Resume':'Pause'
 $('pause').setAttribute('aria-label',$('pause').title)
 $('profile').innerHTML=portrait(profile.face)+esc(profile.name)+icon('pencil')
 $('prompt').textContent=lobby?'?':over?'#1':text
 $('device').className=result?(!s.last?.word?'explode':'passed'):playing?'':'inactive'
 $('turn').className=result?(s.last?.word?'correct':'wrong'):isMyTurn()?'mine':''
 $('turn').textContent=s.paused?'Paused':lobby?'Room lobby':over?(win?.id===me?'You win!':(win?name(win)+' wins!':'Draw')):result?(s.last.word?s.last.bonus?'Extra life!':'+1 word':'Time up!'):isMyTurn()?'Your turn!':name(current(s))+"'s turn"
 $('turn').title=$('turn').textContent
 if(!playing){
  $('clock').textContent=lobby?s.players.length+'/4':over?'GG':result&&s.last?.word?'YES':'0.0'
  $('gauge').style.strokeDashoffset=0
 }
 if(event){
  lastTick=now()+600
  if(playing){say('');if(s.round>1||s.online||current(s).bot)sound('turn')}
  if(result){
   sound(!s.last.word?'boom':s.last.bonus?'bonus':'pass')
   if(!s.last.word)$('arena').animate([{transform:'translate(6px,4px)'},{transform:'translate(-6px,-6px)'},{transform:'none'}],{duration:140,iterations:3})
  }
  if(over)sound(win?.id===me?'win':'error')
 }
 word.readOnly=!isMyTurn()||s.paused
 word.value=result?s.last?.word||'':s.typed
 word.placeholder=isMyTurn()?'Word containing '+text+'...':playing?name(current(s))+' is thinking...':''
 $('answer').classList.toggle('disabled',word.readOnly)
 $('answer').querySelector('button').disabled=word.readOnly
 if(isMyTurn()&&!s.paused&&!modal.open&&matchMedia('(pointer:fine)').matches)word.focus({preventScroll:true})
 $('alphabet').innerHTML=[...alphabet].map(ch=>'<span class="'+(active()?.letters.includes(ch)?'used':'')+'">'+ch+'</span>').join('')
 renderPlayers()
 renderActions()
 refresh()
 animate()
}
$('answer').onsubmit=e=>{
 e.preventDefault()
 unlock()
 if(!isMyTurn()||s.paused)return
 if(isHost())submit(me,word.value)
 else room.send({type:'guess',value:word.value,serial:s.serial})
}
word.oninput=()=>{
 if(!isMyTurn())return
 sound('type')
 queue=''
 if(!s.deadline&&!s.online&&ready)s.deadline=now()+s.rules.seconds*1000
 if(isHost())setTyping(word.value)
 else room.send({type:'type',value:word.value,serial:s.serial})
}
function dialog(kind,title,html){
 if(!modal.open&&!room&&!s.paused&&['play','result'].includes(s.phase)){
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
 if(isMyTurn()&&matchMedia('(pointer:fine)').matches)word.focus({preventScroll:true})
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
  setting('hp','Lives',[1,2,3,4,5],rules.lives)+(!room?setting('bots','Opponents',[1,2,3],rules.bots):'')+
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
  const before=profile.face
  profile.name=$('nickname').value.trim()||'You'
  profile.face=face
  localStorage.wbpProfile=JSON.stringify(profile)
  const conflict=s.players.find(p=>p.bot&&p.face===face)
  if(conflict)conflict.face=before
  Object.assign(active(),profile)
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
$('invite').onclick=invite
function chat(m){
 chats.push(m)
 if(chats.length>80)chats.shift()
 if(panel==='chat'){
  $('messages').innerHTML=chats.map(c=>'<p><b>'+esc(c.name)+'</b> '+esc(c.text)+'</p>').join('')
  $('messages').scrollTop=$('messages').scrollHeight
 }else $('chat').classList.add('new')
}
$('chat').onclick=()=>{
 dialog('chat','Room chat','<div id="messages"></div><form class="inline" id="speak"><input aria-label="Chat" maxlength="200" id="chatText" placeholder="Message"><button aria-label="Send" class="btn green">'+icon('send')+'</button></form>')
 $('chat').classList.remove('new')
 $('messages').innerHTML=chats.map(c=>'<p><b>'+esc(c.name)+'</b> '+esc(c.text)+'</p>').join('')
 $('messages').scrollTop=$('messages').scrollHeight
 $('speak').onsubmit=e=>{
  e.preventDefault()
  const text=$('chatText').value.trim()
  if(!text)return
  if(room.host)receive(me,{type:'chat',text})
  else room.send({type:'chat',text})
  $('chatText').value=''
 }
 $('chatText').focus()
}
function openRoom(pin){
 dismiss()
 networkStatus=pin?'Connecting...':'Connecting to room service...'
 chats=[]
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
   leave(s,id,now())
   pending=false
   planBot()
   render();notify()
  }
 })
 history.replaceState(null,'','#'+room.code)
 render()
 if(pin)dialog('joining','Joining '+pin,'<p>Connecting to host...</p>')
 else invite()
}
function receive(id,m){
 if(!room)return
 if(!room.host){
  if(m.type==='welcome'){
   me=m.id
   networkStatus='Connected'
   if(panel==='joining')dismiss()
  }
  if(m.type==='state'){
   const data=m.s
   if(!data?.players?.length||data.players.length>4||!data.players.some(p=>p.id===me))return
   const event=s.phase!==data.phase||data.serial!==s.serial
   s=data
   s.deadline=now()+Math.max(0,s.ms)
   render(event)
  }
  if(m.type==='typing'&&m.serial===s.serial&&!isMyTurn())setTyping(m.value)
  if(m.type==='invalid')invalid(m.message)
  if(m.type==='chat')chat(m)
  return
 }
 const p=s.players.find(item=>item.id===id)
 if(m.type==='join'&&!p){
  const link=room.links.get(id)
  if(!link)return
  if(s.phase!=='lobby'||s.players.length>=4){link.send({type:'close',message:s.phase==='lobby'?'Room full.':'Game already started.'});return}
  let face=Number.isInteger(m.face)&&m.face>=0&&m.face<faceCount?m.face:1
  if(s.players.some(q=>q.face===face))face=Array.from({length:faceCount},(_,i)=>i).find(i=>!s.players.some(q=>q.face===i))
  const name=String(m.name||'Guest').trim().slice(0,14)
  s.players.push(player(id,name||'Guest',face))
  link.send({type:'welcome',id})
  render();notify();return
 }
 if(!p)return
 if(m.type==='chat'&&typeof m.text==='string'){
  const entry={type:'chat',name:p.name,text:m.text.slice(0,200)}
  room.broadcast(entry)
  chat(entry)
 }
 if(s.phase!=='play'||current(s).id!==id||m.serial!==s.serial||typeof m.value!=='string'||m.value.length>1500)return
 if(m.type==='guess')submit(id,m.value)
 if(m.type==='type')setTyping(m.value)
}
window.addEventListener('pagehide',()=>room?.close())
const pin=location.hash.slice(1).toUpperCase()
practice()
setSound()
connectDictionary()
if(/^[A-Z2-9]{5}$/.test(pin))openRoom(pin)
