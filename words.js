// UWG's public reader resolves asset names against the calling document. Keep
// its URL and visibility adapters inside this worker, away from the game page.
const base=new URL('https://fleroxatin.github.io/untitledwordgame/')
const request=self.fetch.bind(self)
self.fetch=(path,opts)=>request(typeof path==='string'?new URL(path,base):path,opts)
self.document=new EventTarget()
const loadScript=file=>import(/* @vite-ignore */ new URL(file,base).href)
const post=(type,data={})=>self.postMessage({type,...data})
const [dict,admin]=await Promise.all([loadScript('dictionary.js'),loadScript('admin.js')])
const report=()=>post('count',{count:dict.wordCount(),version:admin.wordVersion()})
const avoid=new Set()
const pools=new Map()
let shortWords
function candidate(fragment,level){
 if(!pools.has(fragment)){
  // Use the shorter, defined headwords for bots. Players can use every UWG entry.
  shortWords??=Object.keys(dict.lex.defs).filter(w=>w.length>=4&&w.length<=14&&/^[a-z]+$/.test(w))
  pools.set(fragment,shortWords.filter(w=>w.includes(fragment)))
 }
 const pool=pools.get(fragment)
 const max={Easy:6,Normal:9,Hard:14}[level]
 for(let i=0;i<100;i++){
  const w=pool[Math.floor(Math.random()*pool.length)]
  if(w&&w.length<=max&&!avoid.has(w)&&dict.has(w))return w
 }
 return pool.find(w=>dict.has(w)&&!avoid.has(w))||''
}
self.onmessage=async({data:m})=>{
 if(m.type==='visibility'){
  self.document.hidden=m.hidden
  self.document.dispatchEvent(new Event('visibilitychange'))
  return
 }
 if(m.type==='played')avoid.add(m.word)
 if(m.type==='reset')avoid.clear()
 if(m.type==='bot')post('bot',{serial:m.serial,word:candidate(m.fragment,m.level)})
 if(m.type==='check')post('checked',{word:m.word,serial:m.serial,id:m.id,ok:dict.has(m.word)})
 if(m.type==='lookup'){
  if(!dict.has(m.word)){post('found',{word:m.word,found:false});return}
  let partial=false
  try{await dict.expandWord(m.word)}catch{partial=true}
  post('found',{...dict.dictionaryEntry(m.word),found:true,partial})
 }
}
try{
 await dict.load(message=>post('progress',{message}))
 if(!dict.lex.ready||dict.lex.chemistryUnavailable||dict.wordCount()<14614283)throw Error('Incomplete UWG dictionary')
 await admin.startWords(report)
 report()
 post('ready')
}catch(e){post('error',{message:e.message})}
