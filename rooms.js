import {Peer} from 'peerjs'
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
const prefix='wbp-room-v2-'
export class Room{
 constructor(code,profile,events){
  this.host=!code
  this.code=code||makeCode()
  this.profile=profile
  this.events=events
  this.links=new Map()
  this.live=true
  this.id=crypto.randomUUID()
  this.lastSeen=Date.now()
  this.local=new BroadcastChannel(prefix+this.code)
  this.local.onmessage=({data})=>{
   if(!this.live||data.from===this.id)return
   if(this.host&&data.hello&&this.links.size<15){
    const send=msg=>this.local.postMessage({from:this.id,to:data.from,msg})
    this.links.set(data.from,{send,time:Date.now()})
    send({type:'accept'})
   }
   if(!this.host&&data.to===this.id){
    if(data.msg?.type==='accept'&&!this.connected){
     this.connected=true
     this.hostID=data.from
     this.send=msg=>this.local.postMessage({from:this.id,to:this.hostID,msg})
     this.send({type:'join',...profile})
    }
    if(data.from===this.hostID)this.receive('host',data.msg)
   }else if(this.host&&data.to===this.id&&this.links.has(data.from))this.receive(data.from,data.msg)
  }
  if(this.host)this.listen()
  else{
   this.local.postMessage({from:this.id,hello:true})
   setTimeout(()=>{if(this.live&&!this.connected)this.listen()},320)
  }
  this.heartbeat=setInterval(()=>{
   if(this.host){
    for(const [id,link] of this.links)if(Date.now()-link.time>25000)this.drop(id)
    this.broadcast({type:'ping'})
   }else if(Date.now()-this.lastSeen>(this.connected?26000:13000))this.fail('Room unavailable. Check the code or try another network.')
  },3000)
 }
 listen(){
  const peer=this.peer=new Peer(this.host?prefix+this.code:undefined,{debug:0})
  peer.on('open',()=>{
   if(!this.live)return
   if(this.host){this.events.status('Online');return}
   const conn=peer.connect(prefix+this.code,{reliable:true})
   conn.on('open',()=>{
    this.connected=true
    this.send=data=>conn.send(data)
    this.send({type:'join',...this.profile})
   })
   conn.on('data',m=>this.receive('host',m))
   conn.on('close',()=>this.fail('Host disconnected.'))
   conn.on('error',()=>this.fail('Unable to reach the host.'))
  })
  peer.on('connection',conn=>{
   if(!this.host||this.links.size>=15){conn.close();return}
   const id=crypto.randomUUID()
   conn.on('open',()=>{
    if(this.links.size>=15){conn.close();return}
    this.links.set(id,{time:Date.now(),send:data=>conn.send(data),close:()=>conn.close()})
   })
   conn.on('data',m=>{if(this.links.has(id))this.receive(id,m)})
   conn.on('close',()=>this.drop(id))
   conn.on('error',()=>this.drop(id))
  })
  peer.on('error',e=>{
   if(!this.live)return
   if(this.host)this.events.status(e.type==='unavailable-id'?'Code taken. Recreate room.':'Local tabs only')
   else if(!this.connected)this.fail('Room not found or unreachable.')
  })
  peer.on('disconnected',()=>{
   if(!this.live||!this.host)return
   this.events.status('Reconnecting')
   setTimeout(()=>{if(this.live&&!peer.destroyed&&peer.disconnected)peer.reconnect()},2500)
  })
 }
 receive(id,m){
  if(!m||typeof m.type!=='string'||!this.live)return
  if(this.host){
   const link=this.links.get(id)
   if(!link)return
   link.time=Date.now()
   if(m.type==='leave'){this.drop(id);return}
  }else{
   this.lastSeen=Date.now()
   if(m.type==='ping'){this.send({type:'pong'});return}
   if(m.type==='close'){this.fail(m.message||'Room closed.');return}
  }
  if(m.type!=='pong')this.events.message(id,m)
 }
 broadcast(m){for(const link of this.links.values())link.send(m)}
 drop(id){
  const link=this.links.get(id)
  if(!link)return
  this.links.delete(id)
  link.close?.()
  if(this.live)this.events.left(id)
 }
 fail(text){if(this.live){this.close();this.events.error(text)}}
 close(){
  if(!this.live)return
  this.live=false
  clearInterval(this.heartbeat)
  if(this.host)this.broadcast({type:'close'})
  else this.send?.({type:'leave'})
  this.local.close()
  this.peer?.destroy()
 }
}
