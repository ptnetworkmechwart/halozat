// Play a short history of the peer at display refresh rate. Use sender time
// differences so that network jitter does not turn into sudden speed changes.
export const sampleMs=20
export function poseTrack(delayMs=75,opts={}){
 const adaptive=!!opts.adaptive,minDelay=opts.minDelay??30,maxDelay=opts.maxDelay??95,maxExtrap=opts.maxExtrap??0
 let frames=[],offset=0,lastTime=-Infinity,curDelay=delayMs,jitter=0,lastArr=0,lastSent=0
 let vel={x:0,y:0,z:0,yaw:0,pitch:0},extrapolating=false
 function push(p,arrival){
  let t=p.t??arrival,prev=frames.at(-1)
  if(prev&&t===prev.t)return
  let next={...p,t,pitch:p.pitch||0}
  if(!prev||t<prev.t||Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)>3){
   frames=[next];offset=arrival-t;lastTime=-Infinity;lastArr=arrival;lastSent=t
   vel={x:0,y:0,z:0,yaw:0,pitch:0};extrapolating=false
   return
  }
  let dtSent=t-prev.t
  if(dtSent>250){
   let span=adaptive?30:sampleMs
   frames=[{...prev,t:t-span}];offset=arrival-t
   if(adaptive)lastTime=t-span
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
  let t=Math.max(lastTime,now-offset-effDelay)
  lastTime=t
  while(frames.length>1&&frames[1].t<=t)frames.shift()
  let [a,b]=frames
  if(!b){
   if(adaptive&&maxExtrap>0){
    let over=t-a.t
    if(over>0&&over<maxExtrap){
     let eff=over*(1-.35*(over/maxExtrap))
     let dx=vel.x*eff,dy=vel.y*eff,dz=vel.z*eff,dist=Math.hypot(dx,dy,dz)
     if(dist>.55){let s=.55/dist;dx*=s;dy*=s;dz*=s}
     extrapolating=dist>.001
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
 let stopped=false,streaming=false,posting=false,prev,reader,controller
 async function send(){
  if(posting||stopped||document.hidden)return
  let pose=position()
  if(!pose||prev&&['x','y','z','yaw','pitch'].every(k=>pose[k]===prev[k]))return
  posting=true
  try{
   let r=await fetch('/motion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,pos:{...pose,t:performance.timeOrigin+performance.now()}}),signal:AbortSignal.timeout(1800)})
   if(r.ok)prev=pose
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
    for(let line of lines)if(line){streaming=true;receive(JSON.parse(line))}
   }
  }catch{}finally{
   streaming=false
   if(!stopped)setTimeout(follow,1500)
  }
 }
 let timer=setInterval(send,sampleMs)
 follow();send()
 function stop(){stopped=true;clearInterval(timer);controller?.abort()}
 window.addEventListener('pagehide',stop,{once:true})
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 return {stop,streaming:()=>streaming}
}
