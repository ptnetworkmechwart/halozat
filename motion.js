// Play a short history of the peer at display refresh rate. Use sender time
// differences so that network jitter does not turn into sudden speed changes.
export const sampleMs=40
export const peerTrack=()=>poseTrack(44,{adaptive:true,minDelay:40,maxDelay:135,maxExtrap:95})
export function poseTrack(delayMs=75,opts={}){
 const adaptive=!!opts.adaptive,minDelay=opts.minDelay??30,maxDelay=opts.maxDelay??95,maxExtrap=opts.maxExtrap??0
 let frames=[],offset=0,lastTime=-Infinity,lastRead=-Infinity,curDelay=delayMs,jitter=0,lastArr=0,lastSent=0
 let vel={x:0,y:0,z:0,yaw:0,pitch:0},extrapolating=false
 function push(p,arrival){
  let t=p.t??arrival,prev=frames.at(-1)
  if(prev&&t<=prev.t)return // duplicates or an older HTTP response
  let next={...p,t,pitch:p.pitch||0}
  if(!prev||Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)>3){
   frames=[next];offset=arrival-t;lastTime=-Infinity;lastRead=arrival;lastArr=arrival;lastSent=t
   vel={x:0,y:0,z:0,yaw:0,pitch:0};extrapolating=false
   return
  }
  let dtSent=t-prev.t
  if(dtSent>250){
   let span=adaptive?30:sampleMs
   frames=[{...prev,t:t-span}];offset=arrival-t
   if(adaptive){lastTime=t-span;lastRead=arrival}
   vel={x:0,y:0,z:0,yaw:0,pitch:0}
  }else{
   if(adaptive){
    let d=Math.abs((arrival-lastArr)-(t-lastSent))
    jitter+=(Math.min(120,d)-jitter)*(d>jitter?.28:.06)
    let want=Math.max(minDelay,Math.min(maxDelay,delayMs+jitter*1.6))
    curDelay+=(want-curDelay)*.15
    let raw=arrival-t
    offset=raw<offset?offset+(raw-offset)*.35:offset+Math.min(.6,(raw-offset)*.04)
   }else{
    offset=Math.min(arrival-t,offset+.25)
   }
   if(dtSent>=8){
    let inv=1/dtSent,dy=next.yaw-prev.yaw
    vel={x:(next.x-prev.x)*inv,y:(next.y-prev.y)*inv,z:(next.z-prev.z)*inv,yaw:Math.atan2(Math.sin(dy),Math.cos(dy))*inv,pitch:(next.pitch-prev.pitch)*inv}
   }
  }
  lastArr=arrival;lastSent=t
  frames.push(next)
  if(frames.length>14)frames.shift()
 }
 function read(now){
  if(!frames.length)return null
  let effDelay=adaptive?curDelay:delayMs
  let t=now-offset-effDelay
  // Slew the playback clock instead of freezing or jumping whenever the
  // estimated delay changes. Start afresh after a tab has been suspended.
  let dt=now-lastRead
  if(adaptive&&Number.isFinite(lastTime)&&dt>=0&&dt<250){
   t=Math.max(lastTime+dt*.88,Math.min(lastTime+dt*1.12,t))
  }
  lastRead=now
  t=Math.max(lastTime,t)
  lastTime=t
  while(frames.length>1&&frames[1].t<=t)frames.shift()
  let [a,b]=frames
  if(!b){
   if(adaptive&&maxExtrap>0){
    let over=t-a.t
    if(over>0&&over<maxExtrap*2){
     // Coast briefly through a late packet. If the stop sample was lost,
     // ease back instead of snapping backwards at the prediction limit.
     let u=Math.min(1,over/maxExtrap),rest=Math.max(0,over/maxExtrap-1)
     let eff=maxExtrap*(u-u*u/2)*(1-rest*rest*(3-2*rest))
     let dx=vel.x*eff,dy=vel.y*eff,dz=vel.z*eff,dist=Math.hypot(dx,dy,dz)
     if(dist>.55){let s=.55/dist;dx*=s;dy*=s;dz*=s}
     extrapolating=dist>.001||Math.abs(vel.yaw*eff)+Math.abs(vel.pitch*eff)>.001
     return {x:a.x+dx,y:a.y+dy,z:a.z+dz,pitch:a.pitch+vel.pitch*eff,yaw:a.yaw+vel.yaw*eff}
    }
   }
   extrapolating=false
   return a
  }
  extrapolating=false
  let f=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)))
  let mix=k=>a[k]+(b[k]-a[k])*f
  let d=b.yaw-a.yaw
  return {x:mix('x'),y:mix('y'),z:mix('z'),pitch:mix('pitch'),yaw:a.yaw+Math.atan2(Math.sin(d),Math.cos(d))*f}
 }
 return {push,read,moving:()=>frames.length>1||extrapolating}
}

// HTTP fallback motion transport (used only if WebSocket is unavailable)
export function liveMotion(token,position,receive){
 let stopped=false,streaming=false,posting=false,prev,confirmStop=false,reader,controller
 async function send(){
  if(posting||stopped||document.hidden)return
  let pose=position()
  if(!pose)return
  const still=prev&&['x','y','z','yaw','pitch'].every(k=>pose[k]===prev[k])
  if(still&&!confirmStop)return
  posting=true
  try{
   let r=await fetch('/motion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,pos:{...pose,t:performance.timeOrigin+performance.now()}}),signal:AbortSignal.timeout(1800)})
   if(r.ok){confirmStop=!!prev&&!still;prev=pose}
  }catch{}finally{posting=false}
 }
 async function follow(){
  if(stopped)return
  controller=new AbortController()
  try{
   let r=await fetch('/follow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),signal:controller.signal})
   if(!r.ok)return
   reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
   let pending=''
   while(!stopped){
    let {done,value}=await reader.read()
    if(done)break
    pending+=value
    let lines=pending.split('\n');pending=lines.pop()
    for(let line of lines)if(line&&!stopped){streaming=true;receive(JSON.parse(line))}
   }
  }catch{}finally{
   streaming=false
   if(!stopped)setTimeout(follow,1500)
  }
 }
 let timer=setInterval(send,65)
 follow();send()
 function stop(){stopped=true;clearInterval(timer);controller?.abort()}
 return {stop,streaming:()=>streaming}
}
