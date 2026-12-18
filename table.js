import {heart,skull,portrait} from './art.js'
import {current,alphabet} from './engine.js'
const $=id=>document.getElementById(id)
const label=(tag,text,cls='')=>{
 const node=document.createElement(tag)
 node.className=cls
 node.textContent=text
 return node
}
let angle=0
function point(s){
 const count=s.players.length
 const offset=count===2?180:count===3?90:count===4?45:count===5?72:90
 const step=360/count
 const target=offset+s.idx*step
 if(s.phase!=='play'||!s.last){
  angle=target
  $('arrow').style.transition='none'
 }else{
  angle+=((target-angle)%360+360)%360
  $('arrow').style.transition=''
 }
 $('arrow').style.transform='rotate('+angle+'deg)'
 return i=>(offset+i*step)*Math.PI/180
}
function word(node,text,fragment){
 const start=fragment?text.indexOf(fragment):-1
 node.hidden=!text
 if(start<0){node.textContent=text;return}
 const end=start+fragment.length
 node.replaceChildren(text.slice(0,start),label('span',text.slice(start,end),'hit'),text.slice(end))
}
// Measure the real glyphs, keeping very long entries readable by scrolling
// instead of squeezing the letters horizontally.
function fitAnswers(answers){
 for(const node of answers)node.style.fontSize=''
 const sizes=answers.map(node=>{
  if(node.scrollWidth<=node.clientWidth)return
  const normal=parseFloat(getComputedStyle(node).fontSize)
  return Math.min(normal,Math.max(11,normal*(node.clientWidth-1)/node.scrollWidth))
 })
 answers.forEach((node,i)=>{
  if(sizes[i])node.style.fontSize=sizes[i]+'px'
 })
 const live=answers.find(node=>node.parentElement.classList.contains('active'))
 if(live)live.scrollLeft=live.scrollWidth
}
const fitTable=()=>fitAnswers([...$('players').querySelectorAll('.played:not([hidden])')])
new ResizeObserver(fitTable).observe($('field'))
document.fonts.addEventListener('loadingdone',fitTable)
export function typing(s){
 if(s.phase!=='play')return
 const node=$('players').children[s.idx]?.querySelector('.played')
 if(node){
  word(node,s.typed,s.prompt)
  if(s.typed)fitAnswers([node])
 }
}
function row(p){
 const tr=document.createElement('tr')
 if(!p.alive)tr.className='out'
 const cells=[p.name,p.points,'A\n('+(p.bonuses||0)+')',p.hyphens||0,p.long||0,
  '+'+(p.bonuses||0)+'\n/\n-'+(p.losses||0),p.wordTime?(p.wordTime/1000).toFixed(1)+'s':'-',
  p.wpm?p.wpm+'\nwpm':'-',p.reaction?(p.reaction/1000).toFixed(2)+'s':'-']
 for(const cell of cells){
  const td=label('td',cell)
  td.title=String(cell).replaceAll('\n',' ')
  tr.append(td)
 }
 return tr
}
export function draw(s,me){
 const radians=point(s)
 const seats=s.players.map((p,i)=>{
  const here=s.phase==='play'&&i===s.idx
  const node=label('div','','seat'+(here?' active':'')+(p.alive?'':' out'))
  const x=Math.cos(radians(i)),y=Math.sin(radians(i))
  node.style.setProperty('--x',x)
  node.style.setProperty('--y',y)
  if(Math.abs(x)>.65)node.classList.add(y<.1?'beside':'lower')
  if(y<-.9)node.classList.add('above')
  const name=label('div',p.name,'username')
  name.title=p.name
  const face=label('div','','face')
  face.innerHTML=portrait(p.face)
  const lives=label('div','','lifeBar')
  lives.innerHTML=p.alive?heart.repeat(Math.min(5,p.lives))+(p.lives>5?'+'+(p.lives-5):''):skull
  face.append(lives)
  const answer=label('button','','played')
  answer.type='button'
  answer.popoverTargetElement=$('fullAnswer')
  answer.onclick=()=>{
   $('fullAnswer').replaceChildren(...Array.from(answer.childNodes,n=>n.cloneNode(true)))
  }
  word(answer,here?s.typed:p.last,here?s.prompt:p.fragment)
  node.append(name,face,answer)
  return node
 })
 $('players').replaceChildren(...seats)
 fitTable()
 $('stats').replaceChildren(...s.players.map(row))
 $('members').replaceChildren(...[...s.players,...s.watchers].map(p=>{
  const name=label('div',p.name+(p.id===me?' (you)':'')+(p.bot?' · Bot':'')+(s.watchers.includes(p)?' · Watching':''),'member')
  return name
 }))
 const letters=s.players.find(p=>p.id===me)?.letters||''
 $('alphabet').replaceChildren(...[...alphabet].map(ch=>label('span',ch,letters.includes(ch)?'used':'')))
 $('population').textContent=s.players.length+s.watchers.length
 $('total').textContent='('+s.players.reduce((a,p)=>a+p.points,0)+' words)'
 $('prompt').textContent=s.phase==='over'?'!':s.prompt.toUpperCase()||'?'
 $('arrow').hidden=s.phase!=='play'
 $('device').classList.toggle('stopped',s.paused||s.phase!=='play')
}
function flash(node,cls,time){
 if(!node)return
 const fx=label('div','',cls)
 if(cls==='smoke')fx.innerHTML=skull
 node.append(fx)
 setTimeout(()=>fx.remove(),time)
}
export function rejectFX(s){
 flash($('players').children[s.idx],'invalid',360)
}
export function effect(s){
 if(!s.last)return
 const node=$('players').children[s.players.findIndex(p=>p.id===s.last.id)]
 if(!node)return
 const face=node.querySelector('.face')
 if(s.last.word){
  flash(node,'success',460)
  face.animate([{transform:'rotate(0)'},{transform:'rotate(12deg)',offset:.22},{transform:'rotate(-6deg)',offset:.57},{transform:'rotate(0)'}],{duration:340})
 }else{
  flash(node,'smoke',500)
  flash($('blast'),'burst',440)
 }
}
