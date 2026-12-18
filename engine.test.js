import assert from 'node:assert/strict'
import test from 'node:test'
import {create,player,start,canonical,check,finishTurn,next,leave,remaining,defaults,alphabet} from './engine.js'

const game=(count=3)=>create(Array.from({length:count},(_,i)=>player(i,'Player'+i,i)),defaults,true)
test('only a contiguous, unused prompt qualifies for a dictionary lookup',()=>{
 const s=game()
 start(s,0)
 s.prompt='ar'
 const words=new Set(['carpet'])
 assert.equal(canonical('   Dark   mAtTeR   '),'dark matter')
 assert.equal(check('dark matter',s,words),'')
 assert.equal(check('carpet',s,words),'Already played')
 assert.equal(check('acre',s,words),'Missing AR')
})
test('live timers and timeout passes the same letters to the next player',()=>{
 const s=game()
 start(s,10)
 assert.equal(remaining(s,10010),2000)
 const fragment=s.prompt
 finishTurn(s,12010,'')
 assert.equal(s.players[0].lives,defaults.lives-1)
 next(s,13200)
 assert.equal(s.idx,1)
 assert.equal(s.prompt,fragment)
 finishTurn(s,13300,'yes')
 next(s,14100)
 assert.notEqual(s.prompt,fragment)
})
test('the alphabet bonus is earned once per cycle and ignores punctuation',()=>{
 const s=game()
 start(s,0)
 s.players[0].letters=alphabet.slice(0,-1)
 finishTurn(s,100,'zebra z')
 assert.equal(s.last.bonus,true)
 assert.equal(s.players[0].letters,'')
 assert.equal(s.players[0].lives,defaults.lives+1)
})
test('eliminated players are skipped, and rematches do not revive disconnected peers',()=>{
 const s=game()
 s.rules={...defaults,lives:1}
 start(s,0)
 finishTurn(s,1,'')
 next(s,2)
 assert.equal(s.idx,1)
 leave(s,1,3)
 assert.equal(s.phase,'over')
 assert.equal(s.players.find(p=>p.alive).id,2)
 assert(start(s,4))
 assert.deepEqual(s.players.map(p=>p.id),[0,2])
 assert(s.players.every(p=>p.alive))
 leave(s,2,5)
 assert.equal(start(s,6),false)
})
test('practice waits on the opening turn only',()=>{
 const s=game(2)
 s.online=false
 start(s,0,true)
 assert.equal(s.prompt,'ran')
 assert.equal(remaining(s,50000),12000)
 finishTurn(s,50001,'orange')
 next(s,51000)
 assert.equal(remaining(s,59000),4000)
})
test('passing updates the visible word, matching fragment and stats on the same frame',()=>{
 const s=game(5)
 start(s,0)
 s.prompt='ran'
 s.firstKey=200
 finishTurn(s,1200,'orange')
 next(s,1200)
 assert.equal(s.idx,1)
 assert.equal(remaining(s,1200),12000)
 assert.equal(s.players[0].last,'orange')
 assert.equal(s.players[0].fragment,'ran')
 assert.equal(s.players[0].reaction,200)
 assert.equal(s.players[0].wpm,72)
 assert.equal(s.firstKey,null)
})
