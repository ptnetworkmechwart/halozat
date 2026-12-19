// The buried run is independent of the two patch cords.
export const betaWall=s=>s.kind==='sandbox'&&(s.drilling??(s.variant==='lab'))
export const standard='01234567'
export const newRun=()=>({layout:4,step:0,ends:['',''],progress:0})
export const finishedRun=()=>({...newRun(),step:12,ends:[standard,standard],tested:true})
export const isRiser=key=>key==='G1'||key==='G2'
export function initRuns(s){
 if(!betaWall(s))return
 // Earlier saves had working risers even if the classroom runs were already manual.
 const legacy=!s.wallRuns
 s.wallRuns??={}
 if(legacy||!s.riserVersion){
  for(const w of s.cables||[])for(const p of [w.a,w.b]){
   const key=runKey(p)
   if(key&&(legacy||isRiser(key)))s.wallRuns[key]??=finishedRun()
  }
 }
 s.riserVersion=1
 for(const [key,r] of Object.entries(s.wallRuns)){
  if(r.layout===4)continue
  // Completed links stay live. Older partial drops need a new continuous
  // channel, but retain any conductors already punched at either end.
  const done=r.step===12&&r.tested&&r.ends?.every(e=>e===standard)
  const drilled=r.layout===3?r.step>0:r.step>=2
  s.wallRuns[key]=done?finishedRun():{...newRun(),step:drilled?1:0,ends:r.ends||['','']}
 }
}
export function runKey(p){
 const [dev,code]=p.split(':')
 if(dev==='RISER'&&/^(DN|UP)[12]$/.test(code))return 'G'+code[2]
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
export function runStatus(s,key){
 if(!betaWall(s))return 'Kiépítve'
 const run=s.wallRuns?.[key]
 if(!run)return 'Nincs kiépítve'
 if(run.fault)return 'Érhiba'
 if(installed(s,key))return Number.isFinite(run.metres)?run.metres.toFixed(1)+' m · T568B ✓':'Kiépítve'
 return 'Szerelés alatt'
}
export function wireMap(run){
 return Array.from(standard,(_,i)=>run.ends[1].indexOf(run.ends[0][i])+1)
}
export const tracing=step=>step>=1&&step<=4
export const backwards=step=>step===2||step===4
export const punching=step=>step===5||step===9
export function punch(r,wire){
 if(!punching(r.step)||!Number.isInteger(wire)||wire<0||wire>7)return false
 const i=r.step===5?0:1
 if(r.ends[i].includes(wire))return false
 r.ends[i]+=wire
 if(r.ends[i].length===8)r.step=r.ends[1].length===8?10:9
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
export const aimRadius=(step,path)=>tracing(step)?.31:path.riser?.079:.155
export function stroke(r,dt,path,hit){
 const n=r.step
 if(!hit||punching(n)||n>=12||r.fault||!(dt>0))return false
 const trace=tracing(n),len=trace?path.length:1
 const at=r.progress*len,rev=backwards(n)
 const dist=rev?len-at:at
 const target=path.goal(r)
 if(hit.distanceTo(target.point)>aimRadius(n,path))return false
 let delta=Math.min(.11,dt)*([1,1.48,2.1,2.25,2.25,0,1,0,0,0,.75,1.1][n])
 if(trace){
  const remaining=rev?dist-target.start:target.start+target.len-dist
  if(target.bore)delta*=.36
  else{
   const advance=hit.clone().sub(target.point).dot(target.tangent)*(rev?-1:1)
   delta=Math.min(delta,.105+advance)
  }
  // Stop exactly at the turn. Carrying momentum cannot skip a penetration.
  delta=Math.min(delta,remaining)
 }
 if(!(delta>1e-9))return false
 r.progress=Math.min(1,(at+delta)/len)
 if(r.progress>=1-1e-8){
  r.progress=0
  if(n===10){
   r.tested=r.ends.every(side=>side===standard)
   if(!r.tested){r.fault=true;return true}
  }
  // The second back box is drilled after chasing, before laying conduit.
  if(path.riser&&n===3)r.metres=Math.round(path.length*10)/10
  r.step=path.riser&&n===1?6:n===6?2:n+1
  if(r.step===5&&r.ends[0].length===8)r.step=r.ends[1].length===8?10:9
 }
 return true
}
