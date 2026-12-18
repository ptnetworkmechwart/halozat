// The buried run is independent of the two patch cords.
export const betaWall=s=>s.variant==='lab'&&s.kind==='sandbox'
export const standard='01234567'
export const newRun=()=>({layout:3,step:0,ends:['',''],offset:.6,level:1.82,progress:0})
export const finishedRun=()=>({...newRun(),step:12,ends:[standard,standard],tested:true})
export function initRuns(s){
 if(!betaWall(s))return
 if(!s.wallRuns){
  s.wallRuns={}
  for(const w of s.cables||[])for(const p of [w.a,w.b]){
   const key=runKey(p)
   if(key)s.wallRuns[key]=finishedRun()
  }
 }
 for(const [key,r] of Object.entries(s.wallRuns)){
  if(r.layout===3)continue
  // Translate the old diagram's stages without losing punched conductors.
  const step=[0,0,1,1,1,1,2,3,5,9,10,11,12][r.step]??0
  s.wallRuns[key]={...newRun(),...r,layout:3,step,progress:r.step===4?.3:r.step===5?.7:0}
 }
}
export function runKey(p){
 const [dev,code]=p.split(':')
 if(dev==='WA'){
  const n=Number(code.slice(1))
  return n>8?'E'+(n-8):'F'+n
 }
 return dev==='WO'||dev==='WP'?code:''
}
export function installed(s,key){
 if(!key||!betaWall(s))return true
 const run=s.wallRuns?.[key]
 return run?.step===12&&run.tested===true&&run.ends?.[0]===standard&&run.ends?.[1]===standard
}
export function wireMap(run){
 return Array.from(standard,(_,i)=>run.ends[1].indexOf(run.ends[0][i])+1)
}
export const tracing=step=>[1,2,3,4,6,7,8,11].includes(step)
export const backwards=step=>[2,4,7,8,11].includes(step)
export const punching=step=>step===5||step===9
export function punch(r,wire){
 if(!punching(r.step)||!Number.isInteger(wire)||wire<0||wire>7)return false
 const i=r.step===5?0:1
 if(r.ends[i].includes(wire))return false
 r.ends[i]+=wire
 if(r.ends[i].length===8)r.step=r.ends[1].length===8?10:6
 return true
}
export function repair(r){
 if(r.step===10&&r.fault){
  const i=r.ends[0]!==standard?0:1
  r.step=i?9:5;r.ends[i]='';r.fault=false
 }else if(punching(r.step)){
  const i=r.step===5?0:1
  r.ends[i]=r.ends[i].slice(0,-1)
 }else return false
 return true
}
// Metric progress is only earned near the current cutting edge. Jumping straight
// to the endpoint, waiting in place or looking through a wall cannot finish a run.
export function stroke(r,dt,path,hit){
 const n=r.step
 if(!hit||punching(n)||n>=12||r.fault||!(dt>0))return false
 const trace=tracing(n),len=trace?path.length:1
 const at=r.progress*len
 const dist=backwards(n)?len-at:at
 const target=trace?path.point(dist):path.jack
 if(Math.hypot(hit.x-target.x,hit.y-target.y)>(trace?.265:.155))return false
 const speed=[1.05,1.05,1.6,1.35,1.8,0,.94,1.45,.8,0,.75,1.1][n]
 let delta=Math.min(.12,dt)*speed
 if(trace){
  // A small radius lets the player round bends without pixel-perfect aiming.
  const ahead=path.point(Math.min(len,Math.max(0,dist+(backwards(n)?-.05:.05))))
  const dx=ahead.x-target.x,dy=ahead.y-target.y
  const forward=((hit.x-target.x)*dx+(hit.y-target.y)*dy)/(Math.hypot(dx,dy)||1)
  delta=Math.min(delta,.078+forward)
 }
 if(delta<=.00001)return false
 r.progress=Math.min(1,(at+delta)/len)
 if(r.progress>=.9999){
  r.progress=0
  if(n===10){
   r.tested=r.ends.every(side=>side===standard)
   if(!r.tested){r.fault=true;return true}
  }
  r.step++
 }
 return true
}
