import assert from 'node:assert/strict'
import {qualityController,detailBudget} from './film.js'
import {peerTrack,sampleMs} from './motion.js'

// Explicit quality, deliberate idle and an isolated hitch must not trigger a downgrade.
const q=qualityController()
q.reset('auto')
for(let i=0;i<100;i++)q.sample(i===4?180:1000/60)
assert.equal(q.level,0)
for(let i=0;i<50;i++){q.sample(0);q.sample(45)}
assert.equal(q.level,0)
for(let i=0;i<24;i++)q.sample(1000/24)
assert.equal(q.level,1)
for(let i=0;i<50;i++)q.sample(100)
assert.equal(q.level,3)
q.reset('detail')
for(let i=0;i<50;i++)q.sample(100,false)
assert.equal(q.level,0)
q.reset('fast')
assert.equal(q.level,1)
const detail=detailBudget()
for(let i=0;i<100;i++)detail.sample(i===4?180:1000/60)
assert.equal(detail.scale,1)
for(let i=0;i<50;i++){detail.sample(0);detail.sample(65)}
assert.equal(detail.scale,1)
for(let i=0;i<110;i++)detail.sample(38)
assert.equal(detail.scale,.78)
for(let i=0;i<200;i++)detail.sample(16)
assert.equal(detail.scale,.78)
for(let i=0;i<900;i++)detail.sample(16)
assert.equal(detail.scale,1)
console.log('PASS detailed resolution hysteresis, interruptions and recovery')
const software=qualityController(true)
software.reset('auto')
assert.equal(software.level,2)
console.log('PASS graphics presets, software rendering and sustained slow frames')

// Simulate ordered WebSocket delivery in bursts. A sender's clock can have
// an arbitrary offset. Read the result at the display rate, not the send rate.
let track=peerTrack(),sent=0,lastX
const pose=(t,x)=>({t:1700000000000+t,x,y:0,z:0,pitch:0,yaw:0})
const delay=[58,69,67,61,72,109,91,67,55,55,80,61,142,59,103,88,68,67,62,70,69,64]
for(let now=0;now<8000;now+=1000/60){
 while(sent+delay[(sent/sampleMs)%delay.length]<=now){
  track.push(pose(sent,sent*.00255),now)
  sent+=sampleMs
 }
 const x=track.read(now)?.x
 if(now>1000){
  assert(x>lastX&&x-lastX<.065,'unexpected step at '+now)
  assert(now-x/.00255<225,'playback fell behind')
 }
 lastX=x
}
track.push(pose(sent,20.4),8080)
track.push(pose(sent+40,20.4),8120)
track.push(pose(sent-80,-50),8150)
assert.equal(track.read(8600).x,20.4)
assert(!track.moving())
track.push(pose(10000,-10),10060)
assert.equal(track.read(10060).x,-10)
console.log('PASS jitter, bursts, stale position, stop and teleport')
