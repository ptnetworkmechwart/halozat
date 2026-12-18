// Synchronize simulation deadlines without changing browser or animation clocks.
let skew=0
export const labNow=()=>Date.now()+skew
export function alignClock(server,delay=0){
 if(Number.isFinite(server))skew=Math.round(server+delay/2-Date.now())
}
