export const alphabet='abcdefghijklmnopqrstuvwxyz'
const pools={
 Easy:'an ar be ch de ea ed en er es in is it le li me on or re sh st ta te th ti to un ve wa at al oo ma ly no ra la pi bo ba ca pa',
 Normal:'ran vo re dy eo it ar ai au br ck cl cr dr ei el em fe fi fl fr ge gr im ir ke ld lo mo na nd ng ni nt nu ol om op ou ov ow pe pl pr ro si sk so sp tr ur wi wo ya ra gh ph ss am os ut bl ee rn ad co',
 Hard:'ace act age air ake all ant app art ate ble bra car cat com con dis ear eat end ent est eve for ful gen gra hat ice igh ing ion ish ist ite kin lan lar lea led les lin man mat mon not ore out per pla pro rea red rim ring run set she sp set sta str ted ter tha thi tic tra tri ver war wat wor'
}
export const defaults={lives:2,seconds:12,bots:4,level:'Normal'}
export const maxPlayers=5
export const minimum={Easy:1000,Normal:500,Hard:100}
export const canonical=w=>w.normalize('NFKC').replace(/\u00ad/g,'').trim().toLowerCase().replace(/\s+/g,' ')
export function check(word,s,used){
 if(!word||word.length>1500)return 'Enter a word'
 if(!word.includes(s.prompt))return 'Missing '+s.prompt.toUpperCase()
 if(used.has(word))return 'Already played'
 return ''
}
function prompt(level,last){
 const values=pools[level].split(' ').filter(x=>x!==last)
 return values[Math.floor(Math.random()*values.length)]
}
export function player(id,name,face,bot=false){
 return {id,name,face,bot,alive:true,letters:'',points:0,lives:0,last:''}
}
export function create(players,rules,online=false){
 return {players,watchers:[],rules:{...rules},online,phase:'lobby',idx:0,prompt:'',round:0,serial:0,ms:0,history:[],last:null,typed:'',elapsed:0}
}
export function start(s,now,first=false){
 s.players=s.players.filter(p=>!p.departed)
 if(s.players.length<2)return false
 for(const p of s.players)Object.assign(p,{lives:s.rules.lives,alive:true,points:0,last:'',letters:'',fragment:'',
  losses:0,bonuses:0,long:0,hyphens:0,wpm:0,reaction:0,wordTime:0})
 Object.assign(s,{idx:0,phase:'play',elapsed:0,firstKey:null,prompt:first&&!s.online?({Easy:'an',Normal:'ran',Hard:'ing'})[s.rules.level]:prompt(s.rules.level,s.prompt),
  deadline:s.online?now+s.rules.seconds*1000:0,round:1,serial:s.serial+1,typed:'',history:[],last:null,paused:false})
 return true
}
export const current=s=>s.players[s.idx]
export function remaining(s,now){
 if(s.paused)return s.ms
 return s.deadline?Math.max(0,s.deadline-now):s.rules.seconds*1000
}
export function finishTurn(s,now,word){
 const p=current(s)
 let bonus=false
 if(word){
  const letters=new Set((p.letters+word).replace(/[^a-z]/g,''))
  bonus=letters.size===26
  p.letters=bonus?'':[...letters].join('')
  p.points++
  if(bonus){p.lives++;p.bonuses++}
  if(word.length>=10)p.long++
  if(word.includes('-'))p.hyphens++
  p.wordTime=Math.max(0,s.rules.seconds*1000-remaining(s,now))
  p.reaction=s.firstKey??0
  const typing=p.wordTime-p.reaction
  p.wpm=typing>=90?Math.round(word.length*12000/typing):0
 }else{
  p.lives=Math.max(0,p.lives-1)
  p.alive=p.lives>0
  p.losses++
 }
 p.last=word||s.typed
 p.fragment=s.prompt
 s.last={id:p.id,name:p.name,word,bonus,prompt:s.prompt}
 s.history.unshift(s.last)
 if(s.history.length>80)s.history.pop()
 s.phase='result'
 s.typed=''
 s.deadline=0
}
export function next(s,now){
 if(s.players.filter(p=>p.alive).length<=1){
  s.phase='over'
  s.deadline=0
  return
 }
 do{
  s.idx=(s.idx+1)%s.players.length
  if(!s.idx)s.round++
 }while(!current(s).alive)
 if(s.last?.word)s.prompt=prompt(s.rules.level,s.prompt)
 s.serial++
 s.firstKey=null
 s.deadline=now+s.rules.seconds*1000
 s.phase='play'
 s.typed=''
}
export function leave(s,id,now){
 const index=s.players.findIndex(p=>p.id===id)
 if(index<0)return
 if(s.phase==='lobby'||s.phase==='over'){s.players.splice(index,1);return}
 s.players[index].alive=false
 s.players[index].departed=true
 s.players[index].lives=0
 if(s.players.filter(p=>p.alive).length<=1){s.phase='over';s.deadline=0}
 else if(s.idx===index){s.last=null;next(s,now)}
}
