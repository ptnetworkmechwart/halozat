// Play a short history of the peer at display refresh rate. Use sender time
// differences so that network jitter does not turn into sudden speed changes.
export const sampleMs=20
export function poseTrack(delayMs=75){
 let frames=[],offset=0,lastTime=-Infinity
 function push(p,arrival){
  let t=p.t??arrival,prev=frames.at(-1)
  if(prev&&t===prev.t)return
  let next={...p,t,pitch:p.pitch||0}
  if(!prev||t<prev.t||Math.hypot(p.x-prev.x,p.y-prev.y,p.z-prev.z)>3){
   frames=[next];offset=arrival-t;lastTime=-Infinity
   return
  }
  if(t-prev.t>250){
   frames=[{...prev,t:t-sampleMs}];offset=arrival-t
  }else offset=Math.min(arrival-t,offset+.25)
  frames.push(next)
  if(frames.length>12)frames.shift()
 }
 function read(now){
  if(!frames.length)return null
  let t=Math.max(lastTime,now-offset-delayMs)
  lastTime=t
  while(frames.length>1&&frames[1].t<=t)frames.shift()
  let [a,b]=frames
  if(!b)return a
  let f=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)))
  let mix=k=>a[k]+(b[k]-a[k])*f
  let d=b.yaw-a.yaw
  return {x:mix('x'),y:mix('y'),z:mix('z'),pitch:mix('pitch'),yaw:a.yaw+Math.atan2(Math.sin(d),Math.cos(d))*f}
 }
 return {push,read,moving:()=>frames.length>1}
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
