// Permanent cable in the wall. Patch cords are separate, removable objects.
export const betaWall=s=>s.variant==='lab'&&s.kind==='sandbox'
export const standard='01234567'
export const finishedRun=()=>({step:12,ends:[standard,standard],tested:true})
export function initRuns(s){
 if(!betaWall(s)||s.wallRuns)return
 s.wallRuns={}
 // Saves made before this feature already had permanent links behind used ports.
 for(const w of s.cables||[])for(const p of [w.a,w.b]){
  const key=runKey(p)
  if(key)s.wallRuns[key]=finishedRun()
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
// The two terminations must satisfy the specified B colour code as well as continuity.
export function work(run,action){
 const {step,ends}=run
 if(step===12)return false
 if(step===10&&run.fault&&/^redo[01]$/.test(action)){
  const i=+action[4]
  ends[i]='';run.step=8+i;run.fault=false
 }else if(action==='undo'&&step>=8&&step<=10){
  const n=step!==8&&ends[1].length?1:0
  if(!ends[n])return false
  ends[n]=ends[n].slice(0,-1);run.step=8+n;run.fault=false
 }else if(step===8||step===9){
  const i=step-8
  if(!/^[0-7]$/.test(action)||ends[i].includes(action))return false
  ends[i]+=action
  if(ends[i].length===8)run.step=ends[1].length===8?10:9
 }else if(action==='test'&&step===10){
  run.tested=ends.every(end=>end===standard)
  run.fault=!run.tested
  if(run.tested)run.step++
 }else if(action===['mark','drill0','drill1','chase0','chase1','chase2','tube','pull','','','','finish'][step]){
  run.step++
 }else return false
 return true
}
export function newRun(){return {step:0,ends:['','']}}
